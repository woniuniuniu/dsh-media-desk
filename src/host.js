import { accountError, normalizedAccountId, requireAccount, requireMembership, resolveChatScope, scopeState, scopedActions, validateImportTarget } from './accounts.js'
// dsh-media-desk host 半片：/media-desk/* 接口、文件服务和模型调用。
import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream'
import { execFile } from 'node:child_process'
import { stat, writeFile, unlink } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assistantModelOverride, callModel, chatPrompts, defaultSelection, extractJson, modelLabel, modelInfo, modelStatus, setAssistantModel } from './ai.js'
import { boundedExportEvidence } from './export-evidence.js'
import { sealExport, readSealedExport, verifyExportTarget, recordExport } from './export-state.js'
import { defaultExportDir, resolveExportDir, saveProduction } from './export.js'
import { harvest, harvestText } from './harvest.js'
import { generateImage, imageBuffer } from './images.js'
import { generateToolImage, imageTool } from './image-tool.js'
import { localIntent } from './intents.js'
import { computeInsights, exportSkill, proposeRules } from './learn.js'
import { createMonidRunner, fetchAccount, importPosts, monidStatus, postsToMaterial, resolveAccount, saveCovers } from './monid.js'
import { applyOps, newId } from './ops.js'
import { applyRevision, Producer, setOriginal } from './produce.js'
import { publicSettings, Settings, imageReady } from './settings.js'
import { normalizeStyle, referenceExcerpt, stylePrompts } from './style.js'
import { dshHome, Store } from './store.js'
import { listMentions, normalizeMentions, resolveMentions } from './mentions.js'
import { currentLang, platformName, tr, withLang } from './i18n.js'
import { localizeSamples, samplesNeedLocale } from './seed.js'
import { creatorSync } from './creator-sync.js'
import { createVersionCheck } from './version.js'
import { ArticleWorkflow } from './article-workflow.js'
import { articleWorkspace, creationFormat, productionFor } from './workflow.js'
import { createAutomationService } from './automation/service.js'
import { startAutomationServer } from './automation/server.js'
import { hostProfile } from './automation/paths.js'

const ASSETS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets')
const MAX_JSON = 4_000_000
const MAX_UPLOAD = 250_000_000
// 浏览器合成的视频封面：正常只有几百 KB，超过这个数就是别的东西
const MAX_COVER = 12_000_000
// 一次批量操作最多这么多条（清空示例、导入 CSV 都在一条之内）
const MAX_OPS = 500
// 一句话说清的改稿请求，正常不会超过这个长度
const MAX_CHAT_CHARS = 20_000
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime' }
const UPLOAD_EXT = Object.fromEntries(Object.entries(MIME).filter(([ext]) => ext !== '.jpeg').map(([ext, type]) => [type, ext]))

function json(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

async function readBuffer(req, limit) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(new Error(tr('内容太大')), { status: 413 })
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function readJson(req) {
  const raw = await readBuffer(req, MAX_JSON)
  if (!raw.length) return {}
  try {
    return JSON.parse(raw.toString('utf8'))
  } catch {
    throw Object.assign(new Error(tr('请求不是有效的 JSON')), { status: 400 })
  }
}

/** 支持 Range，视频才能正常拖动和循环。 */
export async function sendFile(req, res, file) {
  const type = MIME[extname(file).toLowerCase()]
  if (!type) return json(res, 404, { error: tr('不支持的文件类型') })
  let info
  try {
    info = await stat(file)
  } catch {
    return json(res, 404, { error: tr('文件不存在') })
  }
  res.setHeader('content-type', type)
  res.setHeader('accept-ranges', 'bytes')
  res.setHeader('cache-control', 'private, max-age=3600')
  res.setHeader('x-content-type-options', 'nosniff')
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]))
    const end = range[1] && range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1
    if (start >= info.size || start > end) {
      res.statusCode = 416
      res.setHeader('content-range', `bytes */${info.size}`)
      return res.end()
    }
    res.statusCode = 206
    res.setHeader('content-range', `bytes ${start}-${end}/${info.size}`)
    res.setHeader('content-length', end - start + 1)
    if (req.method === 'HEAD') return res.end()
    return pipeline(createReadStream(file, { start, end }), res, () => {})
  }
  res.statusCode = 200
  res.setHeader('content-length', info.size)
  if (req.method === 'HEAD') return res.end()
  return pipeline(createReadStream(file), res, () => {})
}

function engineLabel(ctx) {
  const info = modelInfo(ctx)
  return info ? info.label : null
}

/** 同一次故障只提醒一次，用人话说。原始错误放在模型状态的提示里。 */
function outageNotice(ctx, wasDown, fallback) {
  if (wasDown) return null
  return modelInfo(ctx) ? tr('模型暂时用不了，{fallback}。可以到设置里检查账号或密钥。', { fallback }) : tr('当前没有连接模型，{fallback}。', { fallback })
}

/** 助手消息里带的链接：最多读三条，读到的正文当素材，读不到就算了。 */
const CHAT_LINK_LIMIT = 3
const CHAT_LINK_CHARS = 8000
// 贴进来的内容本身够长时，链接正文只是补充，不值得让助手等十几秒
const LONG_PASTE_CHARS = 400

function linksIn(message) {
  const found = String(message).match(/https?:\/\/[^\s<>"'）)】]+/gi) ?? []
  return [...new Set(found)].slice(0, CHAT_LINK_LIMIT)
}

/**
 * 用户把链接丢给助手时，先把正文读回来。
 * 没有这一步，模型只看得见一个网址，只能说「我读不到」。
 * 几条链接并发读，慢的站点不会一条条拖时间。
 * @param {string[]} links - 消息里的链接。
 * @returns {Promise<{url: string, title: string|null, text: string, error?: string}[]>} 每条链接的读取结果。
 */
async function readLinks(links) {
  return Promise.all(links.map(async (url) => {
    try {
      const page = await harvestText(url)
      if (page.text.length < 40) return { url, title: page.title, text: '', error: tr('页面上没有可读的正文，可能需要登录') }
      return { url, title: page.title, text: page.text.slice(0, CHAT_LINK_CHARS) }
    } catch (err) {
      return { url, title: null, text: '', error: err.message }
    }
  }))
}

function articleAssetsReady(item) {
  const workflow = articleWorkspace(item)
  const body = item.production?.article || ''
  return Boolean(body.trim()) && workflow.imagesPlanned && !workflow.imagesStale
    && workflow.imagePlanTextHash === createHash('sha256').update(body).digest('hex')
}

function articleAssetsBusy(desk, item) {
  return desk.producer.isRunning(item.id) || desk.producer.anyAssetActive(item.id)
    || [item.production?.cover, ...item.production?.images || []].some(asset => asset?.status === 'running')
}

function assertContentIdle(desk, id, message = '这条内容正在生成，请完成或取消后再切换流程') {
  if (desk.articles.isBusy(id) || desk.producer.isRunning(id) || desk.producer.anyAssetActive(id)) {
    throw Object.assign(new Error(tr(message)), { status: 409 })
  }
}

export async function chatTurn(ctx, store, desk, body) {
  const message = String(body.message || '').trim()
  if (!message) throw Object.assign(new Error(tr('消息为空')), { status: 400 })
  if (message.length > MAX_CHAT_CHARS) throw Object.assign(new Error(tr('这条消息太长了，分几次说会更好', {})), { status: 400 })
  const focusId = typeof body.focusId === 'string' ? body.focusId : undefined
  const state = await store.read()
  const accountId = resolveChatScope(state,body)
  const snapshot = JSON.parse(JSON.stringify(scopeState(state,accountId)))
  // 显式要求读链接才联网，不访问普通消息或引用材料里的网址。
  const links = /^(?:读链接|read links?)[:：\s]/i.test(message) ? linksIn(message) : []
  // 粘贴一整篇文章时里面常带链接：那不是「帮我读这篇」，读了只会白等十几秒
  const pasted = body.pasted === true || message.length > LONG_PASTE_CHARS
  const pages = links.length && !pasted ? await readLinks(links) : []
  const history = snapshot.chat.filter(row => (row.itemId ?? null) === (focusId ?? null))
  const selected = normalizeMentions(body.mentions)
  // 指令只对本轮有效；资料与 Skill 在同一对话的追问中继续可用。
  // 每轮从 ID 重新读取，避免复制整段私有资料进聊天记录。
  const lastUser = history.findLast(row => row.role === 'user')
  const production = snapshot.items.find(row => row.id === focusId)?.production
  const previous = production && (!lastUser || Date.parse(production.startedAt) > (Date.parse(lastUser.at) || 0))
    ? production.mentions : lastUser?.mentions
  const references = selected.filter(row => !row.id.startsWith('cmd:'))
  const mentions = normalizeMentions([
    ...selected.filter(row => row.id.startsWith('cmd:')),
    ...(references.length ? references : normalizeMentions(previous).filter(row => !row.id.startsWith('cmd:'))),
  ])
  const context = await resolveMentions(snapshot, mentions, dshHome())
  let plan
  let engine = 'local'
  let notice = null
  const wasDown = modelStatus.ok === false
  try {
    const { system, user } = chatPrompts(snapshot, message, { focusId, history, context, pages })
    const editing = snapshot.items.find(row => row.id === focusId)?.production?.status === 'done'
    const { text, model } = await callModel(ctx, { system, user, maxTokens: editing ? 8000 : 2000, light: true, signal: AbortSignal.timeout(editing ? 240_000 : 90_000) })
    engine = model
    try {
      plan = extractJson(text)
      if (typeof plan.reply !== 'string') plan.reply = tr('处理好了。')
    } catch {
      // 模型只回了一段话时，当成普通回答，不算失败
      plan = { reply: text.trim().slice(0, 1200) || tr('我没有听懂，可以换个说法吗？'), ops: [] }
    }
  } catch {
    notice = outageNotice(ctx, wasDown, mentions.length ? tr('已保留这次引用') : tr('先用本地规则处理'))
    // 本地规则不理解上下文/Skill，不能把带引用的操作悄悄降级成另一件事。
    plan = mentions.length
      ? { reply: tr('这次引用需要文字模型，恢复模型后请重试；内容尚未修改。'), ops: [], actions: [] }
      : localIntent(snapshot, message, { focusId })
  }
  const settings = await desk.settings.read()
  const canDraw = desk.producer.ready(settings)
  // 只把真正改了数据的那一步放进撤销；问一句话不占撤销位
  const changed = await store.mutate(tr('对话：{text}', { text: message.slice(0, 18) }), (draft) => {
    const target = focusId ? requireMembership(draft,focusId,accountId) : null
    const production = target?.production?.status === 'done' ? target.production : null
    const original = snapshot.items.find(row => row.id === focusId)
    if (target && original && (creationFormat(target, scopeState(draft, accountId).draftFormat) !== creationFormat(original, snapshot.draftFormat)
      || (creationFormat(original, snapshot.draftFormat) === 'article' && articleWorkspace(target).revision !== articleWorkspace(original).revision))) {
      plan.reply = tr('内容已在另一处修改，本轮建议未覆盖现稿，请重新发送')
      plan.actions = []
      return { receipts: [], errors: [plan.reply], targets: [], done: Boolean(production) }
    }
    // 本地规则只会改灵感标题；有成稿时要改的是成稿标题
    const article = target && creationFormat(target, snapshot.draftFormat) === 'article'
    let blockedArticleWrite = false
    let blockedDeletion = false
    const ops = (Array.isArray(plan.ops) ? plan.ops : []).filter(op => {
      // Article edits are reviewable candidates in the editor; chat cannot overwrite them.
      if (op?.op === 'set_creation_format') return false
      const item = draft.items.find(row => row.id === op?.id)
      if (op?.op === 'delete_item' && item) {
        const p = item.production
        const active = desk.articles.isBusy(item.id) || desk.producer.isRunning(item.id) || desk.producer.anyAssetActive(item.id)
          || p?.status === 'running' || [p?.cover, ...(p?.images || []), ...(p?.shots || [])].some(asset => asset?.status === 'running')
        if (active) { blockedDeletion = true; return false }
      }
      if (item && op?.op === 'save_draft' && op.format !== 'script') {
        blockedArticleWrite = true
        return false
      }
      if (item && creationFormat(item, draft.draftFormat) === 'article' && ['update_production', 'save_draft'].includes(op?.op)) {
        blockedArticleWrite = true
        return false
      }
      return true
    }).map((op) => {
      if (production && !article && op?.op === 'update_item' && op.id === focusId && typeof op.title === 'string') return { op: 'update_production', id: focusId, title: op.title }
      return op
    })
    const allowed = accountId === undefined ? ops : ops.filter(op=>['add_item','update_item','delete_item','schedule_item','set_status','save_draft','update_production','set_style','set_format','add_skill','update_skill','delete_skill','add_metric'].includes(op?.op))
    const { receipts, errors } = applyOps(draft, allowed,{accountId, isBusy: id => desk.producer.isRunning(id) || desk.producer.anyAssetActive(id)})
    if(allowed.length!==ops.length) errors.push('An operation outside this account scope was blocked.')
    let targets = []
    if (production && plan.revise && !article) {
      // 没接生图时，图不会重画，回执要说实话
      const revision = applyRevision(production, plan.revise, { canDraw })
      receipts.push(...revision.receipts.map(text => ({ text })))
      errors.push(...revision.errors)
      targets = canDraw ? revision.targets : []
    }
    if (article && plan.revise) blockedArticleWrite = true
    if (blockedArticleWrite) {
      plan.reply = article && articleAssetsBusy(desk, target)
        ? tr('正在生成内容或图片，请等待完成后再修改')
        : tr('请在文章编辑器输入要求，或选中文字后修改；建议由你选择是否采用。')
      errors.push(plan.reply)
      if (target) plan.actions = [...(Array.isArray(plan.actions) ? plan.actions : []), { type: 'open', id: target.id, workflow: 'article' }]
    }
    if (blockedDeletion) {
      plan.reply = tr('这条内容正在生成，请完成后再删除')
      errors.push(plan.reply)
    }
    return { receipts, errors, targets, done: Boolean(production) }
  })
  const result = await store.mutate('对话记录', (draft) => {
    const { receipts, errors, targets, done } = changed
    const at = new Date().toISOString()
    const itemId = focusId ?? undefined
    // 已经做好的成稿不会因为一句话被整篇重做，要重做请点「重新成稿」
    const actions = scopedActions(draft,plan.actions,accountId)
      .filter(a => a && ['produce', 'open', 'nav'].includes(a.type))
      .map(a => a.type === 'produce' && creationFormat(draft.items.find(row => row.id === a.id), snapshot.draftFormat) === 'article' ? { type: 'open', id: a.id, workflow: 'article' } : a)
      .filter(a => !(a.type === 'produce' && (done && a.id === focusId || draft.items.find(row => row.id === a.id)?.production?.status === 'done')))
      .map(a => a.type === 'produce' && mentions.length ? { ...a, mentions: mentions.filter(row => !row.id.startsWith('cmd:')) } : a)
    // A global @ + article command opens the document instead of producing it.
    // Keep those explicitly selected references with that document across reloads.
    if (!focusId && references.length) {
      for (const action of actions) {
        const item = draft.items.find(row => row.id === action.id)
        if (action.type === 'open' && item && creationFormat(item, draft.draftFormat) === 'article') item.articleReferences = references
      }
    }
    draft.chat.push({ id: newId('c'), at, role: 'user', text: message, itemId, accountId: accountId ?? null, ...(mentions.length ? { mentions } : {}) })
    const answer = { id: newId('c'), at, role: 'assistant', text: plan.reply, receipts, errors, engine, notice, undoable: receipts.length > 0, itemId, accountId: accountId ?? null }
    draft.chat.push(answer)
    draft.chat = draft.chat.slice(-300)
    return { answer, actions, targets, state: draft, modelOk: modelStatus.ok, modelError: modelStatus.error }
  }, { undoable: false })
  if (canDraw) {
    await Promise.all(result.targets.map(target => desk.producer.regenerate(focusId, target,accountId).catch(() => {})))
    return { ...result, state: await store.read() }
  }
  return result
}

async function extractStyle(ctx, store, body) {
  requireAccount(await store.read(), body.accountId)
  const urls = (Array.isArray(body.urls) ? body.urls : []).map(row => String(row).trim()).filter(Boolean).slice(0, 5)
  const parts = [String(body.text ?? '').trim()].filter(Boolean)
  const failures = []
  for (const url of urls) {
    try {
      const page = await harvestText(url)
      if (page.text.length >= 80) parts.push(`${page.title ?? ''}\n${page.text}`)
      else failures.push(tr('{url}：页面上几乎没有文字，可能需要登录', { url }))
    } catch (err) {
      failures.push(tr('{url}：{error}', { url, error: err.message }))
    }
  }
  const material = parts.join('\n\n---\n\n')
  if (material.length < 80) {
    throw Object.assign(new Error(failures.length ? tr('抓不到内容。{reason}。可以把内容直接贴进来。', { reason: failures[0] }) : tr('内容太少了，至少贴一段完整的文字')), { status: 400 })
  }
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 20) : ''
  const source = urls.length && parts.length === urls.length ? tr('链接') : urls.length ? tr('内容和链接') : tr('内容')
  return styleFromMaterial(ctx, store, { material, name, source, sourceUrls: urls, failures, accountId:body.accountId })
}

/** 提炼一张风格卡并设为当前风格。同一个账号再抓一次时更新原来那张。 */
async function styleFromMaterial(ctx, store, { material, name, source, sourceUrls = [], failures = [], accountKey = null, accountId }) {
  requireAccount(await store.read(), accountId)
  let style
  try {
    const { system, user } = stylePrompts(material, name)
    const { text } = await callModel(ctx, { system, user, maxTokens: 1500, light: true, signal: AbortSignal.timeout(120_000) })
    style = normalizeStyle(extractJson(text), name)
  } catch (err) {
    throw Object.assign(new Error(tr('提炼风格需要文字模型：{error}', { error: err.message })), { status: 502 })
  }
  return store.mutate(tr('提炼风格「{name}」', { name: style.name }), (draft) => {
    const existing = accountKey ? (draft.styles ?? []).find(row => row.accountKey === accountKey) : null
    const id = existing?.id ?? newId('st')
    const row = { id, ...style, reference: referenceExcerpt(material), ...(accountId!==undefined?{accountId}:{}), source, sourceUrls, ...(accountKey ? { accountKey } : {}), createdAt: existing?.createdAt ?? new Date().toISOString() }
    draft.styles = existing ? draft.styles.map(entry => (entry.id === id ? row : entry)) : [row, ...(draft.styles ?? [])]
    if(accountId!==undefined && accountId!==null) requireAccount(draft,accountId).defaultStyleId=id
    else draft.activeStyleId = id
    return { id, failures, state: draft }
  })
}

/** 导入用户自己的账号。钱花在 Monid 上，所以先把内容存好，提炼失败也不会白花。 */
export async function importAccountRoute(ctx, store, desk, body) {
  if (desk.importing) throw Object.assign(new Error(tr('上一个账号还在导入，等它结束再试')), { status: 409 })
  desk.importing = true
  try {
    const account = await resolveAccount(body.text)
    validateImportTarget(await store.read(),account,body.accountId)
    const { posts, profile, cost, collectedAt } = await fetchAccount(account, desk.monid)
    const covers = await saveCovers(posts, account.platform, await store.read(), store.filesDir)
    const imported = await store.mutate(tr('导入{platform}账号', { platform: platformName(account.platform) }), draft => importPosts(draft, { account, profile, posts, covers, collectedAt, accountId:body.accountId }))
    const nickname = profile.nickname || platformName(account.platform)
    let styleError = null
    const material = postsToMaterial(posts)
    if (material.length >= 80) {
      try {
        await styleFromMaterial(ctx, store, { material, name: nickname, source: tr('{platform}账号', { platform: platformName(account.platform) }), sourceUrls: [account.url], accountKey: `${account.platform}:${account.id}`, accountId:imported.accountId })
      } catch (err) {
        styleError = err.message
      }
    } else {
      styleError = tr('这个账号的文字太少，提炼不出风格')
    }
    return { platform: account.platform, nickname, count: posts.length, added:imported.added, accountId:imported.accountId, cost, styleName: styleError ? null : nickname, styleError, state: await store.read() }
  } finally {
    desk.importing = false
  }
}

async function addFromUrl(ctx, store, body) {
  const url = String(body.url || '').trim()
  const info = await harvest(url, fetch, { article: true })
  const article = info.text.length >= 80 ? info.text : ''
  const note = String(body.note || '').trim()
  const summary = note || info.description || ''
  const op = {
    op: 'add_item', accountId: body.accountId, kind: 'web', title: body.title || info.title || url,
    body: article ? [summary, article].filter(Boolean).join('\n\n') : summary,
    url: info.url, source: info.siteName, tags: Array.isArray(body.tags) ? body.tags : [],
    media: info.image ? { src: info.image } : null,
  }
  return store.mutate(tr('收藏《{title}》', { title: op.title.slice(0, 12) }), (draft) => {
    const { receipts, errors } = applyOps(draft, [op])
    return { receipts, errors, id: receipts[0]?.target, state: draft }
  })
}

async function refreshAccount(store, body) {
  const url = String(body.url || '').trim()
  const now = new Date().toISOString()
  let patch
  try {
    const info = await harvest(url)
    patch = { url: info.url, title: info.title ?? undefined, description: info.description ?? undefined, avatar: info.image ?? undefined, fetchedAt: now, fetchError: '', ...(info.followers ? { followers: info.followers } : {}) }
  } catch (err) {
    patch = { url, fetchedAt: now, fetchError: err.message }
  }
  return store.mutate(tr('更新账号档案'), (draft) => {
    const op = body.id ? { op: 'update_account', id: body.id, ...patch } : { op: 'add_account', platform: body.platform ?? '', handle: body.handle ?? '', ...patch }
    const { errors } = applyOps(draft, [op])
    return { state: draft, errors, fetchError: patch.fetchError || null }
  })
}

async function handleUpload(req, store, res) {
  const type = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
  const ext = UPLOAD_EXT[type]
  if (!ext) return json(res, 415, { error: tr('不支持这种文件：{type}', { type: type || tr('未知') }) })
  const buffer = await readBuffer(req, MAX_UPLOAD)
  await store.read()
  const name = `${newId('f')}${ext}`
  await writeFile(join(store.filesDir, name), buffer)
  return json(res, 200, { src: `media-desk/files/${name}`, kind: type.startsWith('video/') ? 'video' : 'image' })
}

async function route(ctx, store, desk, req, res) {
  const url = new URL(req.url || '/', 'http://local')
  const path = url.pathname.replace(/^\/media-desk\/?/, '')
  const method = req.method || 'GET'

  if ((method === 'GET' || method === 'HEAD') && path.startsWith('assets/')) {
    const name = path.slice('assets/'.length)
    if (!/^[\w.-]+$/.test(name) || name.includes('..')) return json(res, 400, { error: tr('路径无效') })
    return sendFile(req, res, join(ASSETS_DIR, name))
  }
  if ((method === 'GET' || method === 'HEAD') && path.startsWith('files/')) {
    const name = path.slice('files/'.length)
    if (!/^[\w.-]+$/.test(name) || name.includes('..')) return json(res, 400, { error: tr('路径无效') })
    await store.read()
    return sendFile(req, res, join(store.filesDir, name))
  }
  if (method === 'GET') {
    if (path === 'state') {
      if (!desk.settled) { desk.settled = true; await desk.producer.settleAll().catch(() => {}) }
      let state = await store.read()
      // 示例数据跟着界面语言走；用户自己的内容不动
      if (samplesNeedLocale(state, currentLang())) state = await store.mutate('', draft => (localizeSamples(draft, currentLang()), draft), { undoable: false })
      return json(res, 200, { state, model: engineLabel(ctx), modelOk: modelStatus.ok, modelError: modelStatus.error, canUndo: store.undo.length > 0 })
    }
    if (path === 'production') {
      const id = url.searchParams.get('id') ?? ''
      await desk.producer.settle(id)
      const state = await store.read()
      const item = state.items.find(row => row.id === id)
      return json(res, 200, { production: item?.production ?? null, status: item?.status, live: desk.producer.status(id) })
    }
    if (path === 'settings') return json(res, 200, { ...publicSettings(await desk.settings.read(), Boolean(imageTool(ctx))), defaultExportDir: defaultExportDir() })
    if (path === 'models') {
      // 列出 Harness 里已接的提供方和它们公布的模型，给工作台的助手模型选择器用
      const llm = ctx.get('llm')
      const providers = llm ? await llm.listProviders() : []
      const settled = await Promise.allSettled(providers.map(async p => ({
        provider: p.id, name: p.name,
        models: (await llm.listModels(p.id)).map(m => ({ id: m.id, name: modelLabel(p.id, m.id, m.name) })),
      })))
      return json(res, 200, {
        providers: settled.filter(r => r.status === 'fulfilled').map(r => r.value).filter(p => p.models.length),
        default: defaultSelection(ctx),
        current: assistantModelOverride(),
      })
    }
    if (path === 'insights') return json(res, 200, computeInsights(scopeState(await store.read(),url.searchParams.has('accountId') ? JSON.parse(url.searchParams.get('accountId')) : undefined), { platform: url.searchParams.has('platform') ? url.searchParams.get('platform') : undefined }))
    if (path === 'mentions') return json(res, 200, await listMentions(scopeState(await store.read(), url.searchParams.has('accountId') ? JSON.parse(url.searchParams.get('accountId')) : undefined), dshHome()))
    if (path === 'article-workflow') {
      const id = url.searchParams.get('id') ?? ''
      const item = (await store.read()).items.find(row => row.id === id)
      if (!item) return json(res, 404, { error: tr('找不到这条灵感') })
      return json(res, 200, { workflow: articleWorkspace(item), busy: desk.articles.isBusy(id) || desk.producer.anyAssetActive(id) })
    }
    if (path === 'monid/status') return json(res, 200, await monidStatus(desk.monid))
    if (path === 'version') return json(res, 200, await desk.versionCheck.read())
    return json(res, 404, { error: tr('接口不存在') })
  }
  if (method !== 'POST') return json(res, 405, { error: tr('不支持的方法') })

  // 所有写操作都拒绝跨站请求
  const site = req.headers['sec-fetch-site']
  if (site && site !== 'same-origin' && site !== 'none') return json(res, 403, { error: tr('拒绝跨站请求') })

  if (path === 'upload') return handleUpload(req, store, res)
  if (path === 'produce/image') {
    const id = url.searchParams.get('id')
    const target = url.searchParams.get('target') ?? ''
    const remove = url.searchParams.get('remove') === '1'
    let file, src
    if (!remove) {
      const buffer = await readBuffer(req, 40_000_000)
      let ext
      try { ext = imageBuffer(buffer).ext } catch (error) { throw Object.assign(error, { status: 415 }) }
      const name = `${newId('u')}${ext}`
      await store.read()
      file = join(store.filesDir, name)
      await writeFile(file, buffer, { flag: 'wx' })
      src = `media-desk/files/${name}`
    }
    try {
      await store.mutate(tr('自带图片'), draft => {
        if (desk.producer.isRunning(id) || desk.producer.anyAssetActive(id)) throw Object.assign(new Error(tr('请先等待当前图片任务结束')), { status: 409 })
        setOriginal(draft.items.find(row => row.id === id), target, src)
        return draft
      })
    } catch (error) {
      if (file) await unlink(file).catch(() => {})
      throw error
    }
    return json(res, 200, { state: await store.read(), canUndo: store.undo.length > 0 })
  }
  const body = await readJson(req)
  switch (path) {
    case 'creator': return json(res, 200, await desk.creator.run(body))
    case 'ops': {
      if (!Array.isArray(body.ops) || body.ops.length > MAX_OPS) return json(res, 400, { error: tr('一次最多 {n} 个操作', { n: MAX_OPS }) })
      const assertIdle = () => {
        for (const op of Array.isArray(body.ops) ? body.ops : []) {
          if (op?.op === 'set_creation_format') assertContentIdle(desk, op.id)
          if (op?.op === 'delete_item') assertContentIdle(desk, op.id, '这条内容正在生成，请完成后再删除')
        }
      }
      assertIdle()
      const label = typeof body.label === 'string' ? body.label : tr('操作')
      const result = await store.mutate(label, (draft) => {
        assertIdle()
        const applied = applyOps(draft, body.ops,{accountId:body.accountId, isBusy: id => desk.producer.isRunning(id) || desk.producer.anyAssetActive(id)})
        return { ...applied, state: draft }
      }, { undoable: body.undoable !== false })
      return json(res, 200, { ...result, canUndo: store.undo.length > 0 })
    }
    case 'undo': {
      const label = await store.undoLast()
      return json(res, 200, { label, state: await store.read(), canUndo: store.undo.length > 0 })
    }
    case 'chat': return json(res, 200, await chatTurn(ctx, store, desk, body))
    case 'chat/clear': {
      const state = await store.mutate('清空对话', (draft) => {
        draft.chat = body.accountId === undefined ? [] : draft.chat.filter(c => normalizedAccountId(c) !== body.accountId)
        for (const item of draft.items) {
          if (body.accountId !== undefined && normalizedAccountId(item) !== body.accountId) continue
          delete item.articleReferences
          if (item.production) delete item.production.mentions
        }
        return draft
      }, { undoable: false })
      return json(res, 200, { state })
    }
    case 'produce': {
      const state = await store.read()
      const item = state.items.find(row => row.id === body.id)
      if (!item) return json(res, 404, { error: tr('找不到这条灵感') })
      requireMembership(state, String(body.id), body.accountId)
      const scoped = scopeState(state, item.accountId ?? null)
      if (creationFormat(item, scoped.draftFormat) === 'article') {
        return json(res, 200, { started: false, workflow: 'article', state })
      }
      const mentions = normalizeMentions(body.mentions).filter(row => !row.id.startsWith('cmd:'))
      const context = await resolveMentions(scoped, mentions, dshHome())
      const started = await desk.producer.start(String(body.id), { accountId: body.accountId, withImages: body.withImages, context, mentions })
      return json(res, 200, { started, state: await store.read() })
    }
    case 'produce/cancel':
      requireMembership(await store.read(), String(body.id), body.accountId)
      await desk.producer.cancel(String(body.id))
      return json(res, 200, { ok: true })
    case 'article-workflow': {
      const id = String(body.id ?? '')
      const state = await store.read()
      requireMembership(state, String(body.id), body.accountId)
      const item = state.items.find(row => row.id === id)
      if (!item) return json(res, 404, { error: tr('找不到这条灵感') })
      if (desk.producer.isRunning(id) || desk.producer.anyAssetActive(id)) {
        return json(res, 409, { error: tr('这条内容正在生成图片，请完成后再修改正文') })
      }
      const lastUser = state.chat.findLast(row => row.role === 'user' && row.itemId === id && normalizedAccountId(row) === normalizedAccountId(item))
      const selected = normalizeMentions(body.mentions).filter(row => !row.id.startsWith('cmd:'))
      const mentions = selected.length ? selected : normalizeMentions(lastUser?.mentions ?? item.production?.mentions ?? item.articleReferences).filter(row => !row.id.startsWith('cmd:'))
      const context = await resolveMentions(scopeState(state, item.accountId ?? null), mentions, dshHome())
      const result = await desk.articles.act(id, body.action, { data: body.data ?? {}, expectedRevision: body.revision, context, mentions })
      return json(res, 200, result)
    }
    case 'produce/regen': {
      const state = await store.read()
      requireMembership(state, String(body.id), body.accountId)
      const item = state.items.find(row => row.id === body.id)
      if (!item) return json(res, 404, { error: tr('找不到这条灵感') })
      if (creationFormat(item, state.draftFormat) === 'article' && (!articleAssetsReady(item) || !/^(cover|image:\d+)$/.test(String(body.target)))) {
        return json(res, 409, { error: tr('请先保存正文并规划文章配图') })
      }
      if (desk.articles.isBusy(String(body.id))) return json(res, 409, { error: tr('这条内容正在处理，请完成后再重画') })
      await desk.producer.regenerate(String(body.id), body.target, body.accountId)
      return json(res, 200, { state: await store.read() })
    }
    case 'produce/seal': {
      const sealed = await sealExport(store, desk.producer, body.id, body.accountId)
      return json(res, 200, { versionId: sealed.version.id, production: sealed.production })
    }
    case 'produce/save': {
      const sealed = body.versionId
        ? await readSealedExport(store, desk.producer, body.id, body.accountId, body.versionId)
        : await sealExport(store, desk.producer, body.id, body.accountId)
      const settings = await desk.settings.read()
      // The browser composes this exact sealed production using the existing painter.
      const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(body.videoCover ?? '')
      const videoCover = match ? Buffer.from(match[1], 'base64') : null
      if (videoCover && !(videoCover[0] === 0xff && videoCover[1] === 0xd8)) return json(res, 400, { error: tr('封面不是有效的图片') })
      if (videoCover && videoCover.length > MAX_COVER) return json(res, 400, { error: tr('封面太大了') })
      await verifyExportTarget(store, desk.producer, sealed)
      const saved = await saveProduction(sealed.production, { filesDir: store.filesDir, exportDir: resolveExportDir(settings.exportDir), videoCover, accountId: sealed.accountId, itemId: sealed.itemId, version: sealed.version })
      const outcome = await recordExport(store, sealed, saved)
      return json(res, 200, { ...saved, ...outcome, state: await store.read() })
    }
    case 'produce/reveal': {
      // 路径只取自保存记录，不接受请求里传来的路径
      const state = await store.read()
      const path = state.items.find(row => row.id === body.id)?.production?.savedPath
      if (!path) return json(res, 400, { error: tr('还没有保存过') })
      const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open'
      execFile(command, [path], () => {})
      return json(res, 200, { path })
    }
    case 'style/extract': return json(res, 200, await extractStyle(ctx, store, body))
    case 'monid/import': return json(res, 200, await importAccountRoute(ctx, store, desk, body))
    case 'settings': {
      const before = modelInfo(ctx)
      const updated = await desk.settings.update(body)
      setAssistantModel(updated.assistant)
      const after = modelInfo(ctx)
      // 换了模型，上一个模型的失败状态不再算数
      if (before?.provider !== after?.provider || before?.model !== after?.model) Object.assign(modelStatus, { ok: null, error: null })
      return json(res, 200, { ...publicSettings(updated, Boolean(imageTool(ctx))), defaultExportDir: defaultExportDir(), assistantEffective: modelInfo(ctx)?.label ?? null })
    }
    case 'settings/test': {
      const settings = await desk.settings.read()
      if (!desk.producer.ready(settings)) return json(res, 400, { error: tr(settings.image.source === 'tool' ? '未找到订阅生图工具，或默认执行器不支持直接调用；请检查插件和执行器后刷新工作台' : '先填好接口地址、模型和密钥') })
      await store.read()
      const { buffer, ext } = await desk.producer.generate(settings.image, 'A single paper boat on calm water, black and white pencil line art sketch, plain white paper background, no text.')
      const name = `${newId('t')}${ext}`
      await writeFile(join(store.filesDir, name), buffer)
      return json(res, 200, { src: `media-desk/files/${name}` })
    }
    case 'capture-url': return json(res, 200, await addFromUrl(ctx, store, body))
    case 'account/refresh': return json(res, 200, await refreshAccount(store, body))
    case 'skills/learn': {
      const current=await store.read()
      const scopes=body.accountId!==undefined?[body.accountId]:[null,...new Set(current.items.map(i=>i.accountId).filter(id=>id&&current.accounts.some(a=>a.id===id)))]
      const proposals=scopes.flatMap(accountId=>proposeRules(scopeState(current,accountId)).map(row=>({...row,accountId})))
      if (!proposals.length) return json(res, 200, { added: 0, state: await store.read() })
      const state = await store.mutate(tr('从数据中学习'), (draft) => {
        // 只用示例数据算出来的建议也算示例，清空示例时一起清掉，也不会被导出
        const fromSamples = !draft.metrics.some(metric => !metric.sample)
        const { receipts } = applyOps(draft, proposals.map(row => ({ op: 'add_skill', ...row, status: 'proposed' })),{accountId:body.accountId})
        if (fromSamples) for (const receipt of receipts) { const skill = draft.skills.find(row => row.id === receipt?.target); if (skill) skill.sample = true }
        return draft
      })
      return json(res, 200, { added: proposals.length, state })
    }
    case 'skills/export': {
      const state = await store.read()
      const result = await exportSkill(scopeState(state,body.accountId), dshHome())
      const next = await store.mutate('导出 Skill', (draft) => {
        applyOps(draft, scopeState(draft,body.accountId).skills.filter(s => !s.sample && s.status === 'active').map(s => ({ op: 'update_skill', id: s.id, status: 'exported' })))
        return draft
      }, { undoable: false })
      return json(res, 200, { ...result, state: next })
    }
    default: return json(res, 404, { error: tr('接口不存在') })
  }
}

// 旧版自行检查请求头。新版由 required 路由先检查来源和凭据，再传入已认证的 peer。
// 不重复调用 admit，避免二次消费凭据或依赖宿主内部的 authentication 服务。
export function requestRejection(ctx, req, peer) {
  const connection = ctx.get('connection')
  if (!connection) return 403
  if (typeof connection.requestRejection === 'function') {
    return connection.requestRejection({ headers: req.headers })
  }
  if (!peer) return 403
  if (peer.signal?.aborted) return 401
}

export const name = 'dsh-media-desk'

export default {
  inject: ['webServer', 'connection'],
  apply(ctx) {
    const store = new Store()
    const settings = new Settings(store.root)
    const producer = new Producer({
      store, settings, callText: options => callModel(ctx, options),
      ready: saved => imageReady(saved, Boolean(imageTool(ctx))),
      generate: (image, prompt, options) => image.source === 'tool' ? generateToolImage(ctx, image, prompt, options) : generateImage(image, prompt, options),
    })
    const articles = new ArticleWorkflow({
      store, settings, callText: options => callModel(ctx, options),
      renderAsset: (id, target) => producer.regenerate(id, target),
      ready: saved => producer.ready(saved),
    })
    const monid = createMonidRunner()
    const desk = { settings, producer, articles, monid, creator: creatorSync(store), versionCheck: createVersionCheck() }
    // 启动时恢复用户在工作台里选过的助手模型
    const initialized = settings.read().then(saved => setAssistantModel(saved.assistant)).catch(() => setAssistantModel(null))
    // The local bridge shares these exact objects with the authenticated UI routes.
    // Its startup/disposal cannot take down the normal workbench.
    ctx.effect(() => {
      if (!['darwin', 'linux'].includes(process.platform)) return () => {}
      const home = dshHome(); const profile = hostProfile()
      const started = initialized.then(async () => {
        const mode = (await settings.read()).automation ?? 'off'
        if (!['read', 'write'].includes(mode)) return null
        const service = createAutomationService({ store, settings, producer, profile, readOnly: mode === 'read', assist: body => chatTurn(ctx, store, desk, body), models: async () => {
          const llm = ctx.get('llm')
          const providers = llm ? (await llm.listProviders()).slice(0, 20) : []
          const settled = await Promise.allSettled(providers.map(async p => ({
            provider: String(p.id).slice(0, 200), name: String(p.name || p.id).slice(0, 200),
            models: (await llm.listModels(p.id)).slice(0, 100).map(m => ({ id: String(m.id).slice(0, 200), name: String(m.name || m.id).slice(0, 200) })),
          })))
          return { providers: settled.filter(r => r.status === 'fulfilled').map(r => r.value), default: defaultSelection(ctx), current: assistantModelOverride() }
        } })
        return startAutomationServer({ home, profile, service })
      }).catch(error => {
        console.warn(`[media-desk] Local automation unavailable: ${String(error.message).slice(0, 300)} Desktop workbench remains available.`)
        return null
      })
      return async () => { const bridge = await started; await bridge?.dispose() }
    }, 'dsh-media-desk: local automation')
    ctx.effect(() => {
      const off = ctx.webServer.register({
        kind: 'prefix',
        path: '/media-desk',
        // 新版宿主按这个声明在进 handler 前做来源和登录检查；旧宿主不认这个字段
        auth: 'required',
        handler: async (req, res, peer) => {
          try {
            const rejection = requestRejection(ctx, req, peer)
            if (rejection) {
              json(res, rejection, { error: tr('未授权') })
              return
            }
            await initialized
            await withLang(req.headers['x-media-desk-lang'], () => route(ctx, store, desk, req, res))
          } catch (err) {
            if (res.headersSent) {
              res.end()
              return
            }
            if (err.code === 'ASSET_ERROR') return json(res, err.status || 400, { error: err.message, code: 'ASSET_ERROR' })
            const evidence = err.code === 'OUTCOME_UNKNOWN' ? boundedExportEvidence(err.exportEvidence) : null
            if (evidence) return json(res, 500, { error: tr('导出文件已保留，但保存记录未能确认。请检查文件和当前内容后再操作。'), code: 'OUTCOME_UNKNOWN', details: { export: evidence } })
            if (!err.status || err.status >= 500) console.warn('[dsh-media-desk]', req.method, req.url, err)
            // 500 是工作台自己出问题，别把磁盘路径这类内部细节甩给界面
            json(res, err.status || 500, { error: err.status ? err.message : tr('工作台出错了，稍后再试；细节在日志里') })
          }
        },
      })
      const timer = setInterval(() => desk.creator.tick().catch(() => {}), 5 * 60_000)
      timer.unref?.()
      return () => { clearInterval(timer); if (typeof off === 'function') return off() }
    }, 'dsh-media-desk: /media-desk routes')
  },
}
