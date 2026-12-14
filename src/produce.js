import { normalizedAccountId, requireMembership, requireAccount } from './accounts.js'
// 一键成稿流水线：文章 → 标题与画面规划 → 封面、配图、分镜。
// 任务在 Host 里跑，关掉页面也不会中断；每生成一张图就落盘一次。
import { writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { articlePrompts, extractJson, fallbackArticle, fallbackPlan, planPrompts, shortCoverText } from './ai.js'
import { tr } from './i18n.js'
import { coverPrompt, figurePrompt, shotPrompt } from './images.js'
import { backupMeaningful } from './versions.js'
import { newId } from './ops.js'
import { imageReady } from './settings.js'
import { creationFormat } from './workflow.js'

const CONCURRENCY = 3
// 模型卡住不出字时，到点改用草稿，不让进度条一直转
const TEXT_TIMEOUT_MS = 240_000
const RETRY_WAIT_MS = [6000, 14000]

function splitTitle(markdown, fallback) {
  const match = /^\s*#\s+(.+)\n?/.exec(markdown)
  if (!match) return { title: fallback, article: markdown.trim() }
  return { title: match[1].trim(), article: markdown.slice(match[0].length).trim() }
}

/** 模型给的规划不可信：只取需要的字段，数量按设置截断。 */
export function normalizePlan(plan, settings, title) {
  const text = (value, max = 400) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
  const images = (Array.isArray(plan?.images) ? plan.images : []).slice(0, settings.imageCount).map(row => ({ caption: text(row?.caption, 60), anchor: text(row?.anchor, 60), prompt: text(row?.prompt, 1200) })).filter(row => row.prompt)
  const shots = (Array.isArray(plan?.shots) ? plan.shots : []).slice(0, settings.shotCount).map((row, index) => ({
    no: index + 1, shot: text(row?.shot, 12) || tr('中景'), visual: text(row?.visual, 200), voice: text(row?.voice, 200),
    seconds: Number.isFinite(row?.seconds) ? Math.max(1, Math.min(60, Math.round(row.seconds))) : 5, prompt: text(row?.prompt, 1200),
  })).filter(row => row.prompt || row.visual)
  return {
    title: text(plan?.title, 60) || title,
    coverText: text(plan?.coverText, 24) || shortCoverText(title),
    facts: (Array.isArray(plan?.facts) ? plan.facts : []).map(row => text(row, 120)).filter(Boolean).slice(0, 8),
    outline: (Array.isArray(plan?.outline) ? plan.outline : []).map(row => text(row, 40)).filter(Boolean).slice(0, 6),
    cover: text(plan?.cover, 1200) || title,
    characters: text(plan?.characters, 400),
    images,
    shots,
  }
}

function parseTarget(target) {
  if (target === 'cover') return { kind: 'cover' }
  const match = /^(image|shot):(\d{1,2})$/.exec(String(target))
  return match ? { kind: match[1], index: Number(match[2]) } : null
}

function assetAt(production, target) {
  const parsed = parseTarget(target)
  if (!parsed) return null
  if (parsed.kind === 'cover') return production.cover
  return (parsed.kind === 'image' ? production.images : production.shots)?.[parsed.index] ?? null
}

// 用户上传的原图独立于模型输出，只能通过上传接口更换或移除。
export function syncOriginal(production, target, src) {
  production.images ??= []
  const parsed = parseTarget(target)
  if (parsed.kind === 'image' && src) {
    while (production.images.length <= parsed.index) production.images.push({ status: 'skipped', caption: '', prompt: '' })
  }
  if (parsed.kind === 'cover' && !production.cover && src) production.cover = { prompt: production.title }
  const asset = assetAt(production, target)
  if (!asset) return
  if (src) Object.assign(asset, { src, original: true, status: 'done', error: null })
  else if (asset.original) {
    delete asset.original
    delete asset.src
    asset.status = 'skipped'
  }
}

export function setOriginal(item, target, src) {
  if (!item) throw Object.assign(new Error(tr('找不到这条灵感')), { status: 404 })
  if (!/^(cover|image:[0-3]|shot:(?:[0-9]|1[01]))$/.test(target)) throw Object.assign(new Error(tr('请选择有效的图片位置')), { status: 400 })
  if (src && !/^media-desk\/files\/u_[\w-]+\.(png|jpg|webp|gif)$/.test(src)) throw Object.assign(new Error(tr('不支持的文件类型')), { status: 415 })
  if (item.production?.status === 'running' || assetAt(item.production ?? {}, target)?.status === 'running') {
    throw Object.assign(new Error(tr('请先等待当前图片任务结束')), { status: 409 })
  }
  item.originals ??= {}
  if (src) item.originals[target] = src
  else delete item.originals[target]
  for (const production of [item.production, ...Object.values(item.productions ?? {})]) {
    if (production) syncOriginal(production, target, src)
  }
}

function fullPrompt(production, target, asset) {
  const { kind } = parseTarget(target)
  if (production.format === 'article') {
    // Article illustrations follow the confirmed image plan, without video cover
    // typography, portrait framing or storyboard instructions.
    return `${String(asset.prompt || asset.visual || '').trim()}\nEditorial illustration for a written article. Follow the planned composition and visual purpose. No overlaid headlines, captions or watermarks.`
  }
  if (kind === 'cover') return coverPrompt(asset.prompt)
  if (kind === 'image') return figurePrompt(asset.prompt)
  return shotPrompt(asset.prompt || asset.visual, production.characters)
}

/**
 * 把对话里的修改落到成稿上。模型输出不可信：只认这几个字段，序号越界的直接丢弃。
 * @param {object} production - 成稿，会被就地修改。
 * @param {object} revise - 模型给出的修改。
 * @param {{canDraw?: boolean}} [options] - 没接生图时，回执只说更新了画面描述。
 * @returns {{receipts: string[], errors: string[], targets: string[]}} 回执和需要重画的图。
 */
export function applyRevision(production, revise, { canDraw = true } = {}) {
  const receipts = []
  const errors = []
  const targets = []
  const redraw = what => (canDraw ? tr('重画{what}', { what }) : tr('更新了画面描述：{what}（接入生图模型后才会重画）', { what }))
  const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
  const title = text(revise?.title, 80)
  if (title && title !== production.title) {
    production.title = title
    receipts.push(tr('标题改成《{title}》', { title }))
  }
  const coverText = text(revise?.coverText, 24)
  if (coverText && coverText !== production.coverText) {
    production.coverText = coverText
    receipts.push(tr('封面大字改成「{text}」', { text: coverText }))
  }
  if (typeof revise?.article === 'string' && revise.article.trim()) {
    production.article = revise.article.replace(/^\s*#\s+.*\n?/, '').trim().slice(0, 200000)
    // 文章体裁不说「脚本」，回执跟着这篇的体裁走
    receipts.push(tr((production.format ?? 'script') === 'article' ? '重写了文章' : '重写了脚本'))
  } else if (Array.isArray(revise?.edits)) {
    let changed = 0
    for (const edit of revise.edits.slice(0, 20)) {
      if (typeof edit?.find !== 'string' || typeof edit?.replace !== 'string' || !edit.find) continue
      if (production.article.includes(edit.find)) {
        production.article = production.article.replace(edit.find, () => edit.replace)
        changed += 1
      } else {
        errors.push(tr((production.format ?? 'script') === 'article' ? '文章里没找到「{text}」' : '脚本里没找到「{text}」', { text: edit.find.slice(0, 16) }))
      }
    }
    if (changed) {
      const what = (production.format ?? 'script') === 'article' ? '文章' : '脚本'
      receipts.push(tr(changed === 1 ? `改了${what}的 1 处` : `改了${what}的 {n} 处`, { n: changed }))
    }
  }
  const coverPrompt = text(revise?.cover?.prompt, 1200)
  if (coverPrompt && production.cover && !production.cover.original) {
    production.cover.prompt = coverPrompt
    targets.push('cover')
    receipts.push(redraw(tr('封面')))
  }
  for (const row of Array.isArray(revise?.images) ? revise.images.slice(0, 8) : []) {
    const image = production.images?.[Number(row?.no) - 1]
    if (!image) continue
    const caption = text(row.caption, 40)
    if (caption) image.caption = caption
    const prompt = text(row.prompt, 1200)
    if (prompt && !image.original) {
      image.prompt = prompt
      targets.push(`image:${Number(row.no) - 1}`)
    }
    receipts.push(prompt && !image.original ? redraw(tr('配图 {no}', { no: row.no })) : tr('改了配图 {no} 的图注', { no: row.no }))
  }
  for (const row of Array.isArray(revise?.shots) ? revise.shots.slice(0, 24) : []) {
    const shot = production.shots?.[Number(row?.no) - 1]
    if (!shot) continue
    for (const [key, max] of [['shot', 12], ['visual', 200], ['voice', 200]]) {
      const value = text(row[key], max)
      if (value) shot[key] = value
    }
    if (Number.isFinite(row.seconds)) shot.seconds = Math.max(1, Math.min(60, Math.round(row.seconds)))
    const prompt = text(row.prompt, 1200)
    if (prompt && !shot.original) {
      shot.prompt = prompt
      targets.push(`shot:${Number(row.no) - 1}`)
    }
    receipts.push(prompt && !shot.original ? redraw(tr('第 {no} 镜', { no: row.no })) : tr('改了第 {no} 镜的文案', { no: row.no }))
  }
  return { receipts, errors, targets }
}

export class Producer {
  /**
   * @param {{store: object, settings: object, callText: Function, generate: Function, ready?: Function}} deps - 存储、设置、文本模型和生图函数。
   */
  constructor({ store, settings, callText, generate, ready = imageReady }) {
    this.store = store
    this.settings = settings
    this.callText = callText
    this.generate = generate
    this.ready = ready
    this.jobs = new Map()
    // 单张重画：key 是「成稿 id:目标」，value 是这一张自己的取消开关
    this.assets = new Map()
  }

  isRunning(id) {
    return this.jobs.has(id)
  }

  status(id) {
    const job = this.jobs.get(id)
    if (!job) return { running: false }
    // 策划案是流式写出来的：标题和分镜一出现就先显示
    const plan = job.planText
    return {
      running: true,
      stage: job.stage,
      text: job.text,
      title: /"title"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(plan)?.[1],
      visuals: [...plan.matchAll(/"visual"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]),
    }
  }

  /**
   * 改这篇成稿的某个字段。
   * stamp 是这根产出线的标记（开始成稿时写下的 startedAt）：重新成稿后旧任务还活着的话，
   * 它的落盘动作会被认出来并丢掉，不会把旧图盖到新稿上。
   * @returns {Promise<boolean>} 这次修改是否真的落到了对应的那根产出线上。
   */
  async patch(id, mutate, stamp = null, accountId) {
    let applied = false
    await this.store.mutate('成稿', (state) => {
      const item = state.items.find(row => row.id === id)
      if (!item?.production) return state
      if (accountId !== undefined && normalizedAccountId(item) !== accountId) return state
      if (stamp && item.production.startedAt !== stamp) return state
      mutate(item.production, item)
      applied = true
      return state
    }, { undoable: false })
    return applied
  }

  async start(id, options = {}) {
    const { accountId, withImages, context = '', mentions = [] } = typeof options === 'string' || options === null ? { accountId: options } : options
    // 两个请求同时点「一键成稿」时，必须在任何 await 之前占住位置：
    // 否则两边都读到「还没在跑」，会把同一篇稿子生成两遍，白烧一份生图额度
    if (this.jobs.has(id) || this.anyAssetActive(id)) return false
    const job = { stage: 'brief', text: '', planText: '', controller: new AbortController(), withImages, context }
    this.jobs.set(id, job)
    let settings
    try {
      const state = await this.store.read()
      const item = state.items.find(row => row.id === id)
      if (!item) throw Object.assign(new Error(tr('找不到这条灵感')), { status: 404 })
      job.accountId = accountId === undefined ? normalizedAccountId(item) : accountId
      requireMembership(state, id, job.accountId)
      job.format = creationFormat(item, requireAccount(state, job.accountId)?.draftFormat ?? state.draftFormat)
      if (job.format === 'article' && (item.creationFormat || item.articleWorkflow || accountId === undefined)) throw Object.assign(new Error(tr('文章请在正文编辑器中写作或选段修改')), { status: 409 })
      settings = await this.settings.read()
      // 单次选择优先；没传就按设置里的默认值
      job.withImages = typeof withImages === 'boolean' ? withImages : settings.generateImages !== false
    } catch (err) {
      // 占位后检查失败：把位置还回去，别人还能重试
      if (this.jobs.get(id) === job) this.jobs.delete(id)
      throw err
    }
    const draw = job.withImages
    // 这一轮产出线的标记：旧任务即使还没跑完，也不能再往这上面写
    const stamp = new Date().toISOString()
    try {
      await this.store.mutate('开始成稿', (draft) => {
        const target = requireMembership(draft, id, job.accountId)
        job.controller.signal.throwIfAborted()
        backupMeaningful(target, 'before_produce')
        target.contentRevision = randomUUID()
        // 重新成稿后还存回原来的文件夹，不会每做一次多出一个
        const { savedPath, savedHashes } = target.production ?? {}
        if (target.creationFormat) target.creationFormat = job.format
        target.production = { generationId: randomUUID(), status: 'running', stage: 'brief', withImages: draw, startedAt: stamp, format: job.format, ...(mentions.length ? { mentions } : {}), title: target.title, article: '', cover: null, images: [], shots: [], ...(savedPath ? { savedPath, savedHashes } : {}) }
        return draft
      }, { undoable: false })
    } catch (err) {
      if (this.jobs.get(id) === job) this.jobs.delete(id)
      throw err
    }
    job.stamp = stamp
    // 不等待：浏览器靠轮询拿进度
    // 收尾时只清自己那一格：取消后马上重开的话，这里不能把新任务的位置也删掉
    this.run(id, job).catch(() => {}).finally(() => { if (this.jobs.get(id) === job) this.jobs.delete(id) })
    return true
  }

  async cancel(id) {
    this.jobs.get(id)?.controller.abort()
    // 单张重画不是成稿那条线，也要一起停掉
    for (const [key, controller] of this.assets) {
      if (key.startsWith(`${id}:`)) controller.abort()
    }
  }

  async run(id, job) {
    const { signal } = job.controller
    const stamp = job.stamp
    const accountId=job.accountId
    try {
      const settings = { ...await this.settings.read() }
      const state = await this.store.read()
      const item = requireMembership(state,id,accountId)
      // 即使之后调低了配图/分镜数量，原图所在的位置也要保留。
      const originals = item.originals ?? {}
      const slots = Object.keys(originals)
      for (const target of slots) {
        const slot = parseTarget(target)
        if (slot?.kind === 'image') settings.imageCount = Math.max(settings.imageCount, slot.index + 1)
        if (slot?.kind === 'shot') settings.shotCount = Math.max(settings.shotCount, slot.index + 1)
      }
      const snapshot = JSON.parse(JSON.stringify(state))

      signal.throwIfAborted()
      const backup = normalizePlan(fallbackPlan(item, '', settings), settings, item.title)

      let plan
      try {
        const prompts = planPrompts(snapshot, item, settings, { context: job.context })
        const { text } = await this.callText({ ...prompts, maxTokens: 3000, light: true, signal: AbortSignal.any([signal, AbortSignal.timeout(TEXT_TIMEOUT_MS)]), onText: (delta) => { job.planText += delta } })
        plan = normalizePlan(extractJson(text), settings, item.title)
      } catch (err) {
        if (signal.aborted) throw err
        plan = backup
      }
      // 模型漏掉配图或分镜时用模板补上，流水线不能因此少一块
      if (plan.images.length < settings.imageCount) plan.images = [...plan.images, ...backup.images.slice(plan.images.length)]
      if (plan.shots.length < settings.shotCount) plan.shots = [...plan.shots, ...backup.shots.slice(plan.shots.length).map((row, i) => ({ ...row, no: plan.shots.length + i + 1 }))]

      const configured = this.ready(settings)
      const draw = job.withImages !== false
      const ready = configured && draw
      const initial = ready ? 'pending' : 'skipped'
      job.stage = 'making'
      await this.patch(id, (production) => {
        production.stage = 'making'
        production.withImages = draw
        production.title = plan.title
        production.coverText = plan.coverText
        production.facts = plan.facts
        production.outline = plan.outline
        production.characters = plan.characters
        production.cover = { prompt: plan.cover, status: initial }
        production.images = plan.images.map(row => ({ ...row, status: initial }))
        production.shots = plan.shots.map(row => ({ ...row, status: initial }))
        for (const target of slots) syncOriginal(production, target, originals[target])
        if (!configured && draw) production.needsProvider = true
      }, stamp, accountId)

      // 策划案定了之后，文章和所有画面同时开工
      const writeArticle = async () => {
        let engine = 'local'
        let notice = null
        let markdown = ''
        try {
          const prompts = articlePrompts(snapshot, item, settings.voice, plan, { context: job.context })
          const result = await this.callText({ ...prompts, maxTokens: 6000, signal: AbortSignal.any([signal, AbortSignal.timeout(TEXT_TIMEOUT_MS)]), onText: (delta) => { job.text += delta } })
          markdown = result.text
          engine = result.model
          if (!markdown.trim()) throw new Error(tr('模型返回了空内容'))
        } catch (err) {
          if (signal.aborted) throw err
          markdown = fallbackArticle(snapshot, item)
          job.text = markdown
          notice = tr('没有连上文字模型，先给你一份结构草稿。可以到 DeepSeek Harness 设置里检查模型。')
        }
        const { article } = splitTitle(markdown, plan.title)
        await this.patch(id, (production) => {
          production.article = article
          production.aiArticle = article
          production.engine = engine
          production.notice = notice
        }, stamp, accountId)
      }

      const tasks = [writeArticle()]
      if (ready) {
        const targets = ['cover', ...plan.images.map((_, i) => `image:${i}`), ...plan.shots.map((_, i) => `shot:${i}`)].filter(target => !originals[target])
        let next = 0
        const worker = async () => {
          while (next < targets.length && !signal.aborted) {
            const target = targets[next]
            next += 1
            await this.renderAsset(id, target, settings, stamp, signal, accountId)
          }
        }
        const limit = settings.image.source === 'tool' ? CONCURRENCY : Math.max(1, Math.min(6, Math.floor(settings.image.concurrency) || CONCURRENCY))
        for (let i = 0; i < limit; i += 1) tasks.push(worker())
      }
      await Promise.all(tasks)
      if (signal.aborted) throw new Error('cancelled')

      await this.store.mutate('完成成稿', (draft) => {
        const target = requireMembership(draft,id,accountId)
        // 这篇已经在跑新一轮了：旧的这一轮不许把状态改成「完成」
        if (!target?.production || target.production.startedAt !== stamp) return draft
        target.production.status = 'done'
        target.production.stage = 'done'
        target.production.finishedAt = new Date().toISOString()
        if (['idea', 'outline'].includes(target.status)) target.status = target.scheduledAt ? 'ready' : 'draft'
        return draft
      }, { undoable: false })
    } catch (err) {
      const cancelled = signal.aborted
      await this.patch(id, (production) => {
        production.status = cancelled ? 'cancelled' : 'failed'
        production.stage = 'done'
        production.error = cancelled ? null : err.message
        for (const asset of [production.cover, ...production.images ?? [], ...production.shots ?? []]) {
          if (asset && ['pending', 'running'].includes(asset.status)) asset.status = 'idle'
        }
      }, stamp, accountId)
    }
  }

  /** 生图服务限流（429）时等一会儿再试，最多再试两次；其他错误直接报。 */
  async generateWithRetry(image, prompt, signal) {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await this.generate(image, prompt, { signal })
      } catch (err) {
        const limited = err?.status === 429 || /429/.test(String(err?.message))
        if (err.permanent || !limited || attempt >= RETRY_WAIT_MS.length || signal?.aborted) throw err
        await new Promise((resolve, reject) => {
          const timer = setTimeout(resolve, RETRY_WAIT_MS[attempt] * (this.retryScale ?? 1))
          signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('cancelled')) }, { once: true })
        })
      }
    }
  }

  async renderAsset(id, target, settings, stamp, signal, accountId) {
    const key = id + ':' + target
    const controller = new AbortController()
    if (signal) return this.renderAssetTask(id, target, settings, stamp, signal, accountId)
    if (this.assets.has(key)) return
    this.assets.set(key, controller)
    try {
      await this.renderAssetTask(id, target, settings, stamp, controller.signal, accountId)
    } finally {
      if (this.assets.get(key) === controller) this.assets.delete(key)
    }
  }

  async renderAssetTask(id, target, settings, stamp, signal, accountId) {
    let prompt = null
    await this.patch(id, (production) => {
      const asset = assetAt(production, target)
      if (!asset || asset.original) return
      asset.status = 'running'
      asset.error = null
      prompt = fullPrompt(production, target, asset)
    }, stamp, accountId)
    if (!prompt || signal?.aborted) return
    try {
      const { buffer, ext } = await this.generateWithRetry(settings.image, prompt, signal)
      if (signal?.aborted) return
      if (accountId !== undefined) requireMembership(await this.store.read(), id, accountId)
      const name = `${newId('g')}${ext}`
      await writeFile(join(this.store.filesDir, name), buffer)
      await this.patch(id, (production) => {
        const asset = assetAt(production, target)
        if (!asset || asset.original) return
        asset.status = 'done'
        asset.src = `media-desk/files/${name}`
      }, stamp, accountId)
    } catch (err) {
      if (signal?.aborted) return
      await this.patch(id, (production) => {
        const asset = assetAt(production, target)
        if (!asset || asset.original) return
        asset.status = 'failed'
        asset.error = err.message
      }, stamp, accountId)
    }
  }

  /** 单独重画一张。 */
  async regenerate(id, target, accountId) {
    const state = await this.store.read()
    const item = requireMembership(state, id, accountId)
    const originAccountId = accountId === undefined ? normalizedAccountId(item) : accountId
    if (!parseTarget(target)) throw Object.assign(new Error(tr('目标无效')), { status: 400 })
    const key = `${id}:${target}`
    // 正在成稿时整条线会自己画这张，单独再点一次只会画两遍
    if (this.assets.has(key) || this.jobs.has(id)) return
    let settings
    const production = state.items.find(row => row.id === id)?.production
    if (!production || !assetAt(production, target)) throw Object.assign(new Error(tr('找不到这张图')), { status: 404 })
    if (production.format === 'article' && parseTarget(target).kind === 'shot') throw Object.assign(new Error(tr('文章配图不使用视频分镜')), { status: 400 })
    if (assetAt(production, target).original) throw Object.assign(new Error(tr('请先移除自带图片再重画')), { status: 409 })
    // 单张重画也要能被「取消」停掉：用自己的取消开关，和成稿那条线互不影响
    const controller = new AbortController()
    // read() 期间也可能有另一个请求开始画同一张。
    if (this.assets.has(key) || this.jobs.has(id)) return
    this.assets.set(key, controller)
    try {
      settings = await this.settings.read()
      if (!this.ready(settings)) throw Object.assign(new Error(tr('还没有接入生图模型')), { status: 400 })
      requireMembership(await this.store.read(), id, originAccountId)
      await this.patch(id, (next) => {
        const asset = assetAt(next, target)
        if (!asset || asset.original) throw Object.assign(new Error(tr('请先移除自带图片再重画')), { status: 409 })
        asset.status = 'running'
      }, production.startedAt ?? null, originAccountId)
    } catch (error) {
      this.assets.delete(key)
      throw error
    }
    // 不等待：接口立刻返回，界面靠轮询看进度（画一张可能要几十秒）
    this.renderAsset(id, target, settings, production.startedAt ?? null, controller.signal, originAccountId)
      .catch(() => {})
      .finally(() => { if (this.assets.get(key) === controller) this.assets.delete(key) })
  }

  /** Host 重启后，把上次没做完的成稿都标成中断，卡片不会一直显示「正在成稿」。 */
  async settleAll() {
    const state = await this.store.read()
    for (const item of state.items) if (item.production?.status === 'running') await this.settle(item.id)
  }

  async settle(id) {
    const state = await this.store.read()
    const production = state.items.find(row => row.id === id)?.production
    if (!production || this.jobs.has(id)) return
    const stuck = !this.anyAssetActive(id) && [production.cover, ...production.images ?? [], ...production.shots ?? []].some(asset => asset?.status === 'running')
    if (production.status !== 'running' && !stuck) return
    await this.patch(id, (next) => {
      if (next.status === 'running') {
        next.status = 'failed'
        next.stage = 'done'
        next.error = tr('上次成稿被中断了，可以重新开始')
      }
      for (const asset of [next.cover, ...next.images ?? [], ...next.shots ?? []]) {
        if (asset && ['pending', 'running'].includes(asset.status)) asset.status = 'idle'
      }
    })
  }

  anyAssetActive(id) {
    return [...this.assets.keys()].some(key => key.startsWith(`${id}:`))
  }
}
