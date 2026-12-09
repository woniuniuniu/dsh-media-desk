// 抓取网页和个人主页的公开信息。只读公开 HTML，不登录，也不绕过平台限制。
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { tr } from './i18n.js'

const MAX_BYTES = 8_000_000
const TIMEOUT_MS = 8000
const MAX_REDIRECTS = 4
// 正文最多留这么多字，足够学写法，也不会把模型上下文撑爆
const MAX_TEXT_CHARS = 24_000

function isPrivateAddress(address) {
  if (address === '::1' || address === '::') return true
  const lower = address.toLowerCase()
  if (lower.startsWith('fe80') || lower.startsWith('fc') || lower.startsWith('fd')) return true
  let v4 = lower.startsWith('::ffff:') ? lower.slice(7) : lower
  // URL 解析器会把 ::ffff:127.0.0.1 规范化成 ::ffff:7f00:1
  const mapped = /^([\da-f]{1,4}):([\da-f]{1,4})$/.exec(v4)
  if (mapped) {
    const high = parseInt(mapped[1], 16)
    const low = parseInt(mapped[2], 16)
    v4 = `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`
  }
  if (isIP(v4) !== 4) return false
  const [a, b] = v4.split('.').map(Number)
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
}

/** 粘贴的链接可能来自任何地方，不能让它访问本机或内网服务。 */
export async function assertPublicUrl(raw) {
  const url = new URL(raw)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw Object.assign(new Error(tr('只支持 http 和 https 链接')), { status: 400 })
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) throw Object.assign(new Error(tr('不能抓取本机地址')), { status: 400 })
  const records = isIP(host) ? [{ address: host }] : await lookup(host, { all: true })
  if (records.some(record => isPrivateAddress(record.address))) throw Object.assign(new Error(tr('不能抓取内网地址')), { status: 400 })
  return url
}

function decodeEntities(text) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (all, name) => named[name.toLowerCase()] ?? all)
    .trim()
}

function meta(html, names) {
  for (const name of names) {
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i').exec(html)
    if (a?.[1]) return decodeEntities(a[1])
    const b = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, 'i').exec(html)
    if (b?.[1]) return decodeEntities(b[1])
  }
  return null
}

function followerHint(text) {
  const m = /([\d.,]+)\s*(万|千|k|K|m|M)?\s*(?:粉丝|关注者|followers)/.exec(text) ?? /(?:粉丝|followers)[^\d]{0,6}([\d.,]+)\s*(万|千|k|K|m|M)?/.exec(text)
  if (!m) return null
  const unit = { 万: 1e4, 千: 1e3, k: 1e3, K: 1e3, m: 1e6, M: 1e6 }[m[2]] ?? 1
  const value = Number(m[1].replace(/,/g, '')) * unit
  return Number.isFinite(value) ? Math.round(value) : null
}

async function fetchPublic(raw, fetchImpl) {
  let current = raw
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const url = await assertPublicUrl(current)
    const res = await fetchImpl(url, {
      redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', accept: 'text/html,application/xhtml+xml', 'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8' },
    })
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      current = new URL(res.headers.get('location'), url).toString()
      continue
    }
    return { res, url }
  }
  throw Object.assign(new Error(tr('跳转次数过多')), { status: 400 })
}

async function readHtml(raw, fetchImpl) {
  const { res, url } = await fetchPublic(raw, fetchImpl)
  // 页面本身打不开是对方站的问题，说清楚，但别当成工作台坏了（不要去 500）
  if (!res.ok) throw Object.assign(new Error(tr('页面返回 {status}，可能需要登录或被平台拦截', { status: res.status })), { status: 400 })
  const type = res.headers.get('content-type') || ''
  if (!/html|xml/i.test(type)) throw Object.assign(new Error(tr('这不是网页（{type}）', { type: type || tr('未知类型') })), { status: 400 })
  const reader = res.body.getReader()
  const chunks = []
  let size = 0
  let truncated = false
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    size += value.length
  }
  if (size >= MAX_BYTES) truncated = true
  await reader.cancel().catch(() => {})
  return { html: Buffer.concat(chunks).toString('utf8'), url, truncated }
}

const BLOCK_TAGS = /<\/(p|div|li|h[1-6]|section|article|blockquote|tr|dd|dt|pre)>/gi

/**
 * 去掉脚本、样式、导航这类永远不会是正文的块。
 * 页面被截断时可能根本等不到结尾标签，所以「没有结尾」也算匹配，一直删到文末。
 * @param {string} html - 页面 HTML。
 * @returns {string} 去掉噪声块后的 HTML。
 */
function stripNoise(html) {
  return html.replace(/<(script|style|noscript|svg|nav|footer|header|aside|iframe|form|template)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, ' ')
}

/**
 * 从开标签位置取一段标签配对完整的内部 HTML。
 * @param {string} html - 页面 HTML。
 * @param {number} start - 开标签的起始下标。
 * @param {string} tag - 标签名，如 div。
 * @returns {string|null} 内部 HTML；标签没配平（页面被截断）时返回 null。
 */
function innerBlock(html, start, tag) {
  const open = new RegExp(`<${tag}\\b`, 'gi')
  const close = new RegExp(`</${tag}\\s*>`, 'gi')
  open.lastIndex = start + 1
  let depth = 1
  let at = start + 1
  while (depth > 0) {
    open.lastIndex = at
    close.lastIndex = at
    const nextOpen = open.exec(html)
    const nextClose = close.exec(html)
    if (!nextClose) return null
    if (nextOpen && nextOpen.index < nextClose.index) {
      depth += 1
      at = nextOpen.index + 1
    } else {
      depth -= 1
      if (depth === 0) return html.slice(start, nextClose.index)
      at = nextClose.index + 1
    }
  }
  return null
}

/** 各个站点把正文放在哪：命中最靠前的规则，只取那一块。 */
const CONTENT_PATTERNS = [
  { tag: 'div', re: /<div[^>]+id=["']js_content["']/i }, // 微信公众号
  { tag: 'article', re: /<article\b/i },
  { tag: 'main', re: /<main\b/i },
  { tag: 'div', re: /<div[^>]+(?:id|class)=["'][^"']*(?:rich_media_content|article[-_]?body|post[-_]?content|entry[-_]?content|markdown[-_]?body)["']/i },
]

/**
 * 正文优先从主内容容器里取，取不到再退到整页。
 * 整页里混着导航、推荐位和脚本，抽出来的「正文」会带一堆不相干的字。
 * 先定位容器再清噪声：页面被截断时整页清噪声可能把正文一起吃掉。
 * @param {string} html - 页面 HTML。
 * @returns {string} 用来抽正文的那段 HTML。
 */
function pickContent(html) {
  for (const { tag, re } of CONTENT_PATTERNS) {
    const hit = re.exec(html)
    if (!hit) continue
    const block = innerBlock(html, hit.index, tag)
    if (!block) continue
    const clean = stripNoise(block)
    if (clean.replace(/<[^>]+>/g, '').trim().length > 200) return clean
  }
  return null
}

/** 页面脚本被截断成半截时，仍会漏出几行长相很好认的代码，最后再兜一遍。 */
function looksLikeCode(line) {
  if (/[；;]\s*$/.test(line) && /[=(){}[\]]/.test(line)) return true
  if (/=>|\bfunction\s*\(|\bvar\s+\w+\s*=|\b(window|document)\.\w/.test(line)) return true
  // 一整行几乎没有中文和空格分隔的句子，基本就是代码
  const cjk = (line.match(/[\u4e00-\u9fa5]/g) || []).length
  const punct = (line.match(/[{}();=<>[\]]/g) || []).length
  return cjk === 0 && punct >= 4
}

/**
 * 把 HTML 片段变成一行一行的纯文本。
 * @param {string} html - 片段 HTML。
 * @returns {string[]} 每一行都去掉首尾空白，空行和过短的碎片已过滤。
 */
function htmlLines(html) {
  const body = stripNoise(html).replace(BLOCK_TAGS, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')
  return decodeEntities(body)
    .split('\n')
    .map(line => line.replace(/[ \t\u00a0]+/g, ' ').trim())
    .filter(line => line.length > 1 && !looksLikeCode(line))
}

/**
 * 抓一个公开页面的正文，用来提炼风格、读文章、给助手当素材。
 * @param {string} raw - 页面地址。
 * @param {typeof fetch} [fetchImpl] - 便于测试替换。
 * @returns {Promise<{url: string, title: string|null, text: string, truncated: boolean}>} 页面文字。
 */
export async function harvestText(raw, fetchImpl = fetch) {
  const { html, url, truncated } = await readHtml(raw, fetchImpl)
  const title = meta(html, ['og:title']) ?? decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? '')
  const content = pickContent(html)
  let text = content ? htmlLines(content).join('\n') : ''
  // 主内容容器没命中或是空的，退回整页
  if (text.length < 80) text = htmlLines(html).join('\n')
  return { url: url.toString(), title: title || null, text: text.slice(0, MAX_TEXT_CHARS), truncated }
}

/**
 * 读取一个公开页面的标题、简介、封面和可见的粉丝数。
 * @param {string} raw - 页面地址。
 * @param {typeof fetch} [fetchImpl] - 便于测试替换。
 * @returns {Promise<{url: string, title: string|null, description: string|null, image: string|null, siteName: string|null, followers: number|null}>} 页面信息。
 */
export async function harvest(raw, fetchImpl = fetch) {
  const { html, url } = await readHtml(raw, fetchImpl)
  const title = meta(html, ['og:title', 'twitter:title']) ?? decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? '')
  const description = meta(html, ['og:description', 'description', 'twitter:description'])
  let image = meta(html, ['og:image', 'twitter:image', 'og:image:url'])
  if (image) {
    try {
      image = new URL(image, url).toString()
      if (!/^https?:/.test(image)) image = null
    } catch {
      image = null
    }
  }
  const siteName = meta(html, ['og:site_name']) ?? url.hostname.replace(/^www\./, '')
  return { url: url.toString(), title: title || null, description, image, siteName, followers: followerHint(`${description ?? ''} ${html.slice(0, 200000).replace(/<[^>]+>/g, ' ')}`) }
}
