// 持久化：$DSH_HOME/media-desk/state.json。桌面端和 Web 端读同一份数据。
// 两个 Host 进程可能同时运行，所以每次写入前都按 mtime 判断是否需要重读。
import { copyFile, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { buildSeed, migrateState } from './seed.js'

const MAX_UNDO = 30

/** 坏掉的 state.json 留档用的路径，带时间戳，不会盖掉上一次的现场。 */
function corruptPath(file, now = Date.now()) {
  const stamp = new Date(now).toISOString().replace(/[:.]/g, '-')
  return `${file}.corrupt-${stamp}`
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const keyed = list => list.every(row => isObject(row) && typeof row.id === 'string')

function revertList(before, after, current) {
  const was = new Map(before.map(row => [row.id, row]))
  const now = new Map(after.map(row => [row.id, row]))
  // 这一步新增的行撤掉，两边都有的行逐字段撤回，其余（之后才加的）原样保留
  const result = current
    .filter(row => !(now.has(row.id) && !was.has(row.id)))
    .map(row => (was.has(row.id) && now.has(row.id) ? revertChange(was.get(row.id), now.get(row.id), row) : row))
  // 这一步删掉的行放回原来的位置
  const present = new Set(result.map(row => row.id))
  before.forEach((row, index) => {
    if (now.has(row.id) || present.has(row.id)) return
    result.splice(Math.min(index, result.length), 0, structuredClone(row))
    present.add(row.id)
  })
  return result
}

/**
 * 三方合并式撤销：只撤回这一步改过、之后又没被别的操作改动的部分。
 * 撤销「切换风格」不会抹掉之后生成的成稿；撤销「对话改标题」不会把之后画好的图退回去。
 * @param {*} before - 这一步之前的值。
 * @param {*} after - 这一步之后的值。
 * @param {*} current - 现在的值。
 * @returns {*} 撤销后的值。
 */
export function revertChange(before, after, current) {
  if (same(before, after)) return current
  if (same(current, after)) return before === undefined ? undefined : structuredClone(before)
  if (isObject(before) && isObject(after) && isObject(current)) {
    const result = { ...current }
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const value = revertChange(before[key], after[key], current[key])
      if (value === undefined) delete result[key]
      else result[key] = value
    }
    return result
  }
  if (Array.isArray(before) && Array.isArray(after) && Array.isArray(current)) {
    if (keyed(before) && keyed(after) && keyed(current) && (before.length || after.length)) return revertList(before, after, current)
    if (before.length === after.length && after.length === current.length) return current.map((row, index) => revertChange(before[index], after[index], row))
  }
  // 之后又被改过且无法逐项合并时，保留现在的值
  return current
}

export function dshHome(env = process.env) {
  return env.DSH_HOME || join(homedir(), '.dsh')
}

export class Store {
  constructor(root = join(dshHome(), 'media-desk')) {
    this.root = root
    this.file = join(root, 'state.json')
    this.filesDir = join(root, 'files')
    this.state = null
    this.mtimeMs = 0
    this.undo = []
    this.queue = Promise.resolve()
  }

  /** 读 state.json。文件坏了先存档，再从上一份能读的快照恢复，而不是永远 500。 */
  async load() {
    let text
    try {
      text = await readFile(this.file, 'utf8')
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
      return null
    }
    try {
      return migrateState(JSON.parse(text))
    } catch {
      // 坏文件原样留一份，谁都不动它，方便事后看
      const saved = corruptPath(this.file)
      await copyFile(this.file, saved).catch(() => {})
      // 手上还有内存里的状态就直接用；没有就从上一份快照接着跑
      const recovered = this.state ?? (await this.loadBackup())
      if (recovered) {
        this.state = recovered
        await this.persist()
        return recovered
      }
      // 实在什么都没有：把坏文件挪走，重新起一份，至少工作台还能打开
      this.state = buildSeed(new Date())
      await this.persist()
      return this.state
    }
  }

  /** 上一份能读的快照：persist 每次都留，最坏情况只丢最后一次改动。 */
  async loadBackup() {
    try {
      return migrateState(JSON.parse(await readFile(`${this.file}.bak`, 'utf8')))
    } catch {
      return null
    }
  }

  async refresh() {
    await mkdir(this.filesDir, { recursive: true })
    let info = null
    try {
      info = await stat(this.file)
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
    }
    if (!info) {
      this.state = buildSeed(new Date())
      await this.persist()
      return
    }
    if (this.state && info.mtimeMs === this.mtimeMs) return
    const loaded = await this.load()
    if (!loaded) {
      this.state = buildSeed(new Date())
      await this.persist()
      return
    }
    this.state = loaded
    // 恢复过坏文件时 persist 已经把 mtime 刷新到新文件上，这里再取一次，避免下次误判
    this.mtimeMs = (await stat(this.file)).mtimeMs
  }

  async persist() {
    const tmp = `${this.file}.${process.pid}.tmp`
    await writeFile(tmp, JSON.stringify(this.state))
    // 覆盖之前先留一份上一版：写到一半断电或磁盘满，还能从 .bak 捡回来
    await copyFile(this.file, `${this.file}.bak`).catch(() => {})
    await rename(tmp, this.file)
    this.mtimeMs = (await stat(this.file)).mtimeMs
  }

  /** 串行执行，避免同一进程内的并发写互相覆盖。 */
  run(task) {
    const next = this.queue.then(task, task)
    this.queue = next.catch(() => {})
    return next
  }

  read() {
    return this.run(async () => {
      await this.refresh()
      return this.state
    })
  }

  /**
   * @param {string} label - 显示在撤销入口上的说明。
   * @param {(state: object) => any} mutate - 就地修改状态。
   * @param {{undoable?: boolean}} [options]
   * @returns {Promise<any>} mutate 的返回值。
   */
  mutate(label, mutate, { undoable = true } = {}) {
    return this.run(async () => {
      await this.refresh()
      // 先拍一张快照：mutate 改到一半抛错、或者写盘失败，都要能退回这一步之前
      const before = JSON.stringify(this.state)
      const previousMtime = this.mtimeMs
      let pushed = false
      try {
        const result = await mutate(this.state)
        const after = undoable ? JSON.stringify(this.state) : null
        // 什么都没改的操作不占撤销位，免得用户点撤销却没反应
        if (after !== null && after !== before) {
          this.undo.push({ label, before, after })
          pushed = true
          if (this.undo.length > MAX_UNDO) this.undo.shift()
        }
        await this.persist()
        return result
      } catch (err) {
        // 内存里的状态可能已经被改了一半，恢复成快照，别让下一次写入把半成品存下来
        this.state = JSON.parse(before)
        this.mtimeMs = previousMtime
        // 没写进磁盘的那一步不该留在撤销栈里，否则撤销会退回到一个从没存在过的状态
        if (pushed) this.undo.pop()
        throw err
      }
    })
  }

  undoLast() {
    return this.run(async () => {
      const entry = this.undo.at(-1)
      if (!entry) return null
      await this.refresh()
      const before = JSON.stringify(this.state)
      const previousMtime = this.mtimeMs
      try {
        this.state = revertChange(JSON.parse(entry.before), JSON.parse(entry.after), this.state)
        await this.persist()
      } catch (err) {
        this.state = JSON.parse(before)
        this.mtimeMs = previousMtime
        throw err
      }
      // 撤销成功才出栈，写盘失败时这一步还能再撤
      this.undo.pop()
      return entry.label
    })
  }
}
