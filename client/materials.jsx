// 在同一份灵感上管理自带图片和平台版本。
import React from 'react'
import { articleAction, selectAccount, dispatchOps, openItem, runProduce, setDesk, useDesk, watchProduction } from './desk.js'
import { lang, t } from './i18n.js'
import { Btn, Checkbox, Dialog, Icon, Pill } from './ui.jsx'
import { platformChoices } from './util.js'

function Pictures({ item, settings, close }) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState('')
  const [more, setMore] = React.useState(false)
  const input = React.useRef(null)
  const selected = React.useRef(null)
  const pinned = item.originals ?? {}
  const production = item.production
  const change = async (target, file) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (file) {
        if (file.size > 40_000_000) throw new Error(t('图片不能超过 40 MB'))
        const preview = new Image()
        preview.src = URL.createObjectURL(file)
        try { await preview.decode() } catch { throw new Error(t('请选用可打开的图片')) }
        finally { URL.revokeObjectURL(preview.src) }
      }
      const query = new URLSearchParams({ id: item.id, target, remove: file ? '0' : '1' })
      const res = await fetch('media-desk/produce/image?' + query, {
        method: 'POST', body: file, headers: { 'x-media-desk-lang': lang() },
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || t('上传失败'))
      setDesk({ state: result.state, canUndo: result.canUndo })
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  const row = (target, label, asset) => {
    const src = pinned[target] || asset?.src
    return <div key={target} className="md-upload-line">
      {src ? <img alt={label} src={src} /> : <span aria-hidden="true"><Icon name="plus" size={16} /></span>}
      <div><b>{label}</b>{pinned[target] ? <small>{t('已保留原图')}</small> : null}</div>
      {pinned[target] ? <Btn variant="ghost" size="sm" disabled={busy} onClick={() => change(target)}>{t('移除')}</Btn> : null}
      <Btn disabled={busy} onClick={() => { selected.current = target; input.current.click() }}>
        {src ? t('替换图片') : t('上传图片')}
      </Btn>
    </div>
  }
  const shots = Math.max(settings?.shotCount ?? 0, production?.shots?.length ?? 0,
    ...Object.keys(pinned).filter(k => k.startsWith('shot:')).map(k => Number(k.slice(5)) + 1))
  return <Dialog title={t('自带图片')} onClose={() => { if (!busy) close() }} width={500}>
    <div className="md-form">
      <p className="md-muted">{t('可用 JPG、PNG、WebP 或 GIF。重新成稿会保留原图，这些位置不再调用生图服务。')}</p>
      <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (file) change(selected.current, file)
      }} />
      {row('cover', t('视频封面'), production?.cover)}
      {Array.from({ length: 4 }, (_, i) => row('image:' + i, t('配图 {n}', { n: i + 1 }), production?.images?.[i]))}
      {shots ? <Btn variant="ghost" size="sm" aria-expanded={more} onClick={() => setMore(!more)}>{more ? t('收起') : t('展开分镜')}</Btn> : null}
      {more ? Array.from({ length: shots }, (_, i) => row('shot:' + i, t('第 {n} 镜', { n: i + 1 }), production?.shots?.[i])) : null}
      {error ? <p role="alert" className="md-idea-hint is-error">{error}</p> : null}
      <Btn variant="primary" disabled={busy} onClick={close}>{busy ? t('保存中…') : t('完成')}</Btn>
    </div>
  </Dialog>
}

function Versions({ item, close }) {
  const items = useDesk(s => s.allState.items)
  const accountId = useDesk(s => s.accountId)
  const [chosen, setChosen] = React.useState([])
  const [generate, setGenerate] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const family = items.filter(row => (row.variantOf || row.id) === (item.variantOf || item.id))
  const submit = async () => {
    if (busy || !chosen.length) return
    setBusy(true)
    const data = await dispatchOps(chosen.map(platform => ({ op: 'platform_copy', id: item.id, platform })), { silent: true })
    const ids = data?.receipts.map(r => r.target) ?? []
    if (!ids.length) { setBusy(false); return }
    close()
    if (accountId) selectAccount(undefined)
    openItem(ids[0])
    // 只对用户明确选中的新版本调用文字模型，不对原稿和已有版本重新计费。
    if (generate) {
      for (const id of ids) {
        if (data.state.items.find(row => row.id === id)?.creationFormat === 'article') {
          await articleAction(id, 'generate_draft', {}, 0)
          continue
        }
        const started = await runProduce(id, { withImages: false })
        if (started && id !== ids[0]) watchProduction(id, true)
      }
    }
  }
  return <Dialog title={t('新建平台版本')} onClose={() => { if (!busy) close() }} width={480}>
    <div className="md-form">
      {family.length > 1 ? <div className="md-field"><span>{t('切换已有版本')}</span>
        <div className="md-presets">{family.map(row => <Pill key={row.id} active={row.id === item.id} disabled={busy || row.id === item.id}
          onClick={() => { close(); if (accountId !== undefined && accountId !== row.accountId) selectAccount(undefined); openItem(row.id) }}>{row.platform ? t(row.platform) : t('原灵感')}</Pill>)}</div></div> : null}
      <small>{t('可多选。每个平台单独保存稿件和排期，复用子灵感与自带图片。')}</small>
      {accountId ? <small>{lang() === 'en' ? 'New versions start unassigned in All accounts. Assign them to a profile on that platform.' : '新版本先保存在「全部账号」的未归属内容中，可再分配给对应平台的账号。'}</small> : null}
      <div className="md-variant-grid">{platformChoices().map(platform => {
        const exists = family.some(row => row.platform === platform)
        return <Checkbox key={platform} disabled={busy || exists} checked={exists || chosen.includes(platform)}
          onChange={next => setChosen(next ? [...chosen, platform] : chosen.filter(p => p !== platform))} label={t(platform)} />
      })}</div>
      <Checkbox className="md-batch-choice" checked={generate} disabled={busy} onChange={setGenerate} label={t('同时生成文字稿（逐篇消耗模型额度，不生图）')} />
      <Btn variant="primary" type="button" disabled={!chosen.length || busy} onClick={submit}>
        {generate ? t('生成 {n} 篇文字稿', { n: chosen.length }) : t('创建 {n} 个版本', { n: chosen.length })}
      </Btn>
    </div>
  </Dialog>
}

export function Materials({ item, settings, mode, close }) {
  if (mode === 'pictures') return <Pictures item={item} settings={settings} close={close} />
  if (mode === 'versions') return <Versions item={item} close={close} />
  return null
}
