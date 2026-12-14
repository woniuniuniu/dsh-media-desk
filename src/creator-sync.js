// Read-only creator analytics adapters. Credentials never go into the shared workbench state.
import { createHash, randomUUID } from 'node:crypto'
import { readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { assertPublicUrl } from './harvest.js'
import { applyOps } from './ops.js'
import { requireAccount } from './accounts.js'
import { COUNTERS, collectionTimestamp, validCounter } from './metrics.js'

const fail = message => Object.assign(new Error(message), { status: 400 })
const fields = {
  id: ['id','postId','note_id','aweme_id','bvid','作品ID','作品id','笔记ID','视频ID','稿件ID','帖子ID','推文ID'],
  title: ['title','desc','作品标题','标题','笔记标题','视频标题','稿件标题','内容'],
  views: ['views','view','play_count','播放量','播放','阅读量','观看量','浏览量','曝光量','展示次数'],
  likes: ['likes','like','digg_count','点赞','点赞量','点赞数','喜欢'],
  comments: ['comments','reply','comment_count','评论','评论量','评论数','回复'],
  shares: ['shares','share','share_count','分享','分享量','转发','转发量','转发数'],
  saves: ['saves','favorite','collect_count','收藏','收藏数','收藏量','书签'],
  collectedAt: ['collectedAt','采集时间','统计时间'],
}
function value(row, key) {
  return fields[key].map(name => row[name]).find(v => v != null && v !== '' && v !== '--' && v !== '-')
}

function csv(text) {
  const rows = []
  let row = [], cell = '', quoted = false
  const delimiter = text.split('\n', 1)[0].includes('\t') ? '\t' : ','
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n'
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++ }
      else quoted = !quoted
    } else if (!quoted && (c === delimiter || c === '\n')) {
      row.push(cell.trim())
      cell = ''
      if (c === '\n') {
        if (row.some(Boolean)) rows.push(row)
        row = []
      }
    } else cell += c
  }
  if (quoted || !rows.length) throw fail('文件为空或引号不完整')
  const names = rows.shift()
  return rows.map(cells => {
    if (cells.length !== names.length) throw fail('表格列数不一致，请检查分隔符')
    return Object.fromEntries(names.map((key, i) => [key, cells[i]]))
  })
}

export function creatorRows(text) {
  if (typeof text !== 'string' || text.length > 2_000_000) throw fail('数据过大，请分批导入')
  text = text.replace(/^\uFEFF/, '').trim()
  const json = /^[\[{]/.test(text)
  let data
  try { data = json ? JSON.parse(text) : csv(text) } catch { throw fail('需要有效的 CSV 或 JSON 数据') }
  const payload = data?.data ?? data
  const rows = Array.isArray(payload) ? payload : payload?.items ?? payload?.list ?? payload?.posts ?? payload?.notes ?? payload?.aweme_list ?? payload?.archives
  if (!Array.isArray(rows) || rows.length > 1000 || (!json && !rows.length)) throw fail('请提供作品列表，每批最多 1000 条')
  return rows.map((entry, i) => {
    const row = { ...entry, ...entry?.stat, ...entry?.statistics }
    const raw = value(row, 'id')
    const id = String(raw ?? '').trim()
    if (!id || id.length > 200 || (typeof raw !== 'string' && !Number.isSafeInteger(raw))) throw fail('第 ' + (i + 1) + ' 条缺少作品 ID，长 ID 请保留为文本')
    const counts = {}
    for (const key of COUNTERS) {
      const v = value(row, key)
      if (v == null) continue
      const num = String(v).replace(/,/g, '').trim()
      if (!/^\d+$/.test(num) || !validCounter(Number(num))) throw fail('第 ' + (i + 1) + ' 条数据需要完整的非负整数')
      counts[key] = Number(num)
    }
    if (!Object.keys(counts).length) throw fail('第 ' + (i + 1) + ' 条没有可识别的累计数据')
    const at = value(row, 'collectedAt')
    if (at && !collectionTimestamp(at)) throw fail('采集时间需包含日期、时间和时区')
    return { id, title: String(value(row, 'title') ?? id).slice(0, 300), counts, at, platform: row.platform ?? row['平台'], accountId: row.accountId }
  })
}

export function importCreatorRows(state, accountId, rows, live = false, now = new Date().toISOString()) {
  const account = requireAccount(state, accountId)
  if (!account?.platform || account.archived) throw fail('请先选择可用的运营账号')
  const { platform } = account
  const works = new Map(state.items.filter(i => i.accountId === accountId && i.externalId).map(i => [i.externalId, i]))
  const latest = new Map(), seen = new Set()
  for (const m of state.metrics) if (m.accountId === accountId && m.itemId && m.source === 'creator') {
    latest.set(m.itemId, m)
    if (m.collectedAt) seen.add(m.itemId + ':' + m.collectedAt)
  }
  let added = 0, updated = 0
  for (const row of rows) {
    if ((row.accountId && row.accountId !== accountId) || (row.platform && row.platform !== platform)) throw fail('数据来源和目标账号或平台不一致')
    const externalId = platform + ':' + row.id
    let item = works.get(externalId)
    if (!item) {
      const result = applyOps(state, [{ op: 'add_item', title: row.title, platform, status: 'published', source: '创作后台' }], { accountId })
      if (result.errors.length) throw fail(result.errors[0])
      item = state.items[0]
      item.externalId = externalId
      item.imported = true
      delete item.publishedAt
      works.set(externalId, item)
      added++
    }
    const last = latest.get(item.id)
    const collectedAt = row.at ? new Date(row.at).toISOString() : live ? now : undefined
    if (row.at && seen.has(item.id + ':' + collectedAt)) continue
    if (!row.at && last && COUNTERS.every(k => last[k] === row.counts[k])) continue
    const result = applyOps(state, [{ op: 'add_metric', itemId: item.id, platform, ...row.counts, collectedAt, source: 'creator' }], { accountId })
    if (result.errors.length) throw fail(result.errors[0])
    const saved = state.metrics.at(-1)
    saved.externalId = externalId
    latest.set(item.id, saved)
    if (collectedAt) seen.add(item.id + ':' + collectedAt)
    updated++
  }
  return { added, updated, skipped: rows.length - updated }
}

async function download(url, token, fetchImpl) {
  if (!url.startsWith('https://') || url.length > 2000) throw fail('请使用 HTTPS 数据接口')
  const target = await assertPublicUrl(url)
  if (target.username || target.password || target.hash) throw fail('地址中请勿包含登录信息')
  try {
    const res = await fetchImpl(target, { redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: { accept: 'application/json,text/csv', ...(token ? { authorization: 'Bearer ' + token } : {}) } })
    if (!res.ok) throw new Error()
    const chunks = []
    let bytes = 0
    for await (const chunk of res.body) {
      if ((bytes += chunk.length) > 2_000_000) throw new Error()
      chunks.push(chunk)
    }
    return Buffer.concat(chunks).toString('utf8')
  } catch { throw fail('读取失败，请核对数据接口、授权和文件大小') }
}

export function creatorSync(store, fetchImpl = fetch) {
  const active = new Set()
  const file = id => join(store.root, 'creator-' + createHash('sha256').update(id).digest('hex') + '.json')
  async function run({ accountId: id, action, url, token, text }) {
    if (typeof id !== 'string' || active.has(id)) throw fail('请选择账号并等待当前同步完成')
    active.add(id)
    try {
      const account = requireAccount(await store.read(), id)
      const path = file(id)
      if (action === 'disconnect') {
        await unlink(path).catch(e => { if (e.code !== 'ENOENT') throw e })
        return { connected: false }
      }
      const config = await readFile(path, 'utf8').then(JSON.parse).catch(() => null)
      if (action === 'status') return { connected: Boolean(config), last: config?.last, host: config && new URL(config.url).hostname }
      if (!['connect','sync','file'].includes(action)) throw fail('未知同步操作')
      const live = action !== 'file'
      const source = action === 'connect' ? { url: String(url ?? '').trim(), token: String(token ?? '').trim(), platform: account.platform } : config
      if (live && (!source || source.platform !== account.platform)) throw fail('请先为这个账号设置同步来源')
      const rows = creatorRows(live ? await download(source.url, source.token, fetchImpl) : text)
      const now = new Date().toISOString()
      const report = await store.mutate('导入创作后台数据', draft => {
        if (requireAccount(draft, id).platform !== account.platform) throw fail('账号平台已变更')
        return importCreatorRows(draft, id, rows, live, now)
      }, { undoable: action !== 'sync' })
      if (live) {
        const temp = path + '.' + randomUUID()
        await writeFile(temp, JSON.stringify({ ...source, last: now }), { mode: 0o600, flag: 'wx' })
        await rename(temp, path)
      }
      return report
    } finally { active.delete(id) }
  }
  async function tick() {
    const { accounts } = await store.read()
    for (const account of accounts.filter(a => !a.archived && !a.sample)) {
      const status = await run({ action: 'status', accountId: account.id }).catch(() => null)
      if (status?.connected && Date.now() - Date.parse(status.last) >= 3600000) await run({ action: 'sync', accountId: account.id }).catch(() => {})
    }
  }
  return { run, tick }
}
