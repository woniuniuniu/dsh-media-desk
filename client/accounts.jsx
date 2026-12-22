import React from 'react'
import { accountCounts, allAccountCounts, applyAccountsCsv } from '../src/accounts.js'
import { normalizeAccountAvatar } from '../src/avatar.js'
import { AccountAvatar } from './account-avatar.jsx'
import { prepareAvatarImage } from './avatar-image.js'
import { dispatchOps, loadDesk, selectAccount, uploadFile, useDesk } from './desk.js'
import { Btn, Checkbox, Dialog, Input, Select } from './ui.jsx'
import { platformChoices } from './util.js'
import { t } from './i18n.js'

export const accountLabel = account => account
  ? `${t(account.platform)} · ${account.handle || account.title || account.id}${account.group ? ` · ${account.group}` : ''} · ${account.id}`
  : t('未归属')

export function AccountForm({ account, onClose, styles }) {
  const [values, setValues] = React.useState({
    platform: '抖音', handle: '', group: '', url: '', positioning: '', audience: '', defaultStyleId: '', note: '', avatar: null, ...account,
  })
  const [avatarLink, setAvatarLink] = React.useState(() => /^https?:\/\//i.test(account?.avatar ?? '') ? account.avatar : '')
  const [busy, setBusy] = React.useState(false)
  const [processing, setProcessing] = React.useState(false)
  const [preview, setPreview] = React.useState(null)
  const [error, setError] = React.useState('')
  const fileInput = React.useRef(null)
  const avatarDirty = React.useRef(false)
  const lifecycle = React.useRef({ live: true, generation: 0, selection: null, processing: false, saving: false })
  const releaseSelection = () => {
    const selected = lifecycle.current.selection
    if (selected) URL.revokeObjectURL(selected.preview)
    lifecycle.current.selection = null
  }
  React.useEffect(() => {
    lifecycle.current.live = true
    return () => { lifecycle.current.live = false; lifecycle.current.generation++; releaseSelection() }
  }, [])
  const close = () => {
    lifecycle.current.live = false
    lifecycle.current.generation++
    releaseSelection()
    onClose()
  }
  const set = (name, value) => setValues(v => ({ ...v, [name]: value }))
  const changeAvatar = value => {
    if (lifecycle.current.saving) return
    lifecycle.current.generation++
    lifecycle.current.processing = false
    releaseSelection()
    setProcessing(false)
    setPreview(null)
    setError('')
    avatarDirty.current = true
    setAvatarLink(value ?? '')
    set('avatar', value)
  }
  const chooseAvatar = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || lifecycle.current.saving) return
    const generation = ++lifecycle.current.generation
    lifecycle.current.processing = true
    setAvatarLink('')
    releaseSelection()
    setPreview(null)
    setProcessing(true)
    setError('')
    try {
      const blob = await prepareAvatarImage(file)
      if (!lifecycle.current.live || lifecycle.current.generation !== generation) return
      const selected = { blob, preview: URL.createObjectURL(blob), uploadedSource: null }
      lifecycle.current.selection = selected
      avatarDirty.current = true
      setPreview(selected.preview)
    } catch (err) {
      if (lifecycle.current.live && lifecycle.current.generation === generation) setError(t(err.message))
    } finally {
      if (lifecycle.current.live && lifecycle.current.generation === generation) {
        lifecycle.current.processing = false
        setProcessing(false)
      }
    }
  }
  const field = (name, label, textarea = false) => (
    <label className="md-field">
      <span>{t(label)}</span>
      {textarea
        ? <textarea rows={3} disabled={busy} value={values[name] ?? ''} onChange={e => set(name, e.target.value)} />
        : <Input required={name === 'handle'} disabled={busy} type={name === 'url' ? 'url' : 'text'} value={values[name] ?? ''} onChange={e => set(name, e.target.value)} />}
    </label>
  )
  const submit = async event => {
    event.preventDefault()
    const current = lifecycle.current
    if (!current.live || current.saving || current.processing) return
    const generation = current.generation, selected = current.selection
    const writeAvatar = !account || avatarDirty.current || Boolean(selected)
    let avatar
    try { avatar = !writeAvatar || selected ? null : normalizeAccountAvatar(values.avatar) }
    catch { setError(t('头像链接无效，请使用 HTTP(S) 链接或工作台图片路径。')); return }
    current.saving = true
    setBusy(true)
    setError('')
    try {
      if (selected) {
        if (!selected.uploadedSource) {
          const uploaded = await uploadFile(selected.blob)
          selected.uploadedSource = normalizeAccountAvatar(uploaded.src)
          if (!selected.uploadedSource) throw new Error(t('上传失败'))
        }
        avatar = selected.uploadedSource
      }
      if (!current.live || current.generation !== generation) return
      const op = {
        op: account ? 'update_account' : 'add_account',
        ...(account ? { id: account.id } : {}),
        ...Object.fromEntries(['platform', 'handle', 'group', 'url', 'positioning', 'audience', 'note'].map(key => [key, values[key]])),
        defaultStyleId: values.defaultStyleId || null,
        ...(values.draftFormat !== undefined ? { draftFormat: values.draftFormat || null } : {}),
        ...(writeAvatar ? { avatar } : {}),
      }
      const result = await dispatchOps([op], { accountId: undefined, label: t('保存账号') })
      if (!current.live) return
      if (result && !result.errors.length) close()
      else setError(t('保存失败，请重试。'))
    } catch (err) {
      if (current.live) setError(t('头像保存失败：{error}', { error: t(err.message) }))
    } finally {
      current.saving = false
      if (current.live) setBusy(false)
    }
  }
  return (
    <Dialog title={t(account ? '编辑账号' : '添加账号')} onClose={close} width={560} footer={
      <>
        <Btn onClick={close}>{t('取消')}</Btn>
        <Btn variant="primary" type="submit" form="md-account-form" disabled={busy || processing}>{t('保存账号')}</Btn>
      </>
    }>
      <form id="md-account-form" className="md-form" onSubmit={submit}>
        <div className="md-account-avatar-editor">
          {preview ? <span className="md-account-avatar md-account-avatar-preview"><img src={preview} alt={t('头像预览')} /></span> : <AccountAvatar account={values} size={64} />}
          <div className="md-account-avatar-controls">
            <div className="md-account-avatar-actions">
              <Btn disabled={busy} onClick={() => fileInput.current?.click()}>{t(preview || values.avatar ? '更换头像' : '上传头像')}</Btn>
              {preview || values.avatar ? <Btn variant="ghost" disabled={busy} onClick={() => changeAvatar(null)}>{t('移除头像')}</Btn> : null}
            </div>
            <input ref={fileInput} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label={t('选择头像图片')} disabled={busy} onChange={chooseAvatar} />
            <small className="md-muted">{t('JPEG、PNG 或 WebP，最大 5 MB；自动居中裁剪为 256 × 256，保存时上传。')}</small>
            {processing ? <small role="status">{t('正在处理头像…')}</small> : null}
          </div>
        </div>
        <label className="md-field">
          <span>{t('头像链接（可选）')}</span>
          <Input type="text" disabled={busy} maxLength={4000} value={avatarLink} placeholder="https://" onChange={e => changeAvatar(e.target.value)} />
        </label>
        <label className="md-field">
          <span>{t('平台')}</span>
          <Select disabled={busy} value={values.platform} onChange={next => set('platform', next)} label={t('平台')} options={platformChoices().map(platform => ({ value: platform, label: t(platform) }))} />
        </label>
        {field('handle', '账号名称')}
        <label className="md-field"><span>{t('默认体裁')}</span>
          <Select disabled={busy} value={values.draftFormat || ''} onChange={next => set('draftFormat', next)} label={t('默认体裁')} options={[{ value: '', label: t('跟随工作台') }, { value: 'article', label: t('文章') }, { value: 'script', label: t('脚本') }]} />
        </label>
        {field('group', '分组')}
        {field('url', '主页链接')}
        {field('positioning', '账号定位', true)}
        {field('audience', '目标受众', true)}
        <label className="md-field">
          <span>{t('默认风格')}</span>
          <Select disabled={busy} value={values.defaultStyleId ?? ''} onChange={next => set('defaultStyleId', next)} label={t('默认风格')} options={[{ value: '', label: t('默认') }, ...styles.map(style => ({ value: style.id, label: style.name }))]} />
        </label>
        {field('note', '备注', true)}
        <p className="md-muted">{t('账号档案用于内容管理，无需平台登录或模型。')}</p>
        {error ? <p className="md-account-form-error" role="alert">{error}</p> : null}
      </form>
    </Dialog>
  )
}

export function RootAccountsView() {
  const state = useDesk(s => s.allState)
  const [query, setQuery] = React.useState('')
  const [platform, setPlatform] = React.useState('')
  const [group, setGroup] = React.useState('')
  const [archived, setArchived] = React.useState(false)
  const [editing, setEditing] = React.useState(null)
  const [bulk, setBulk] = React.useState(false)
  const [csv, setCsv] = React.useState('')
  const [errors, setErrors] = React.useState([])
  const [bulkBusy, setBulkBusy] = React.useState(false)
  const [page, setPage] = React.useState(0)
  const counts = React.useMemo(() => allAccountCounts(state), [state])
  const rows = state.accounts.filter(account => (archived || !account.archived)
    && (!platform || account.platform === platform)
    && (!group || account.group === group)
    && accountLabel(account).toLowerCase().includes(query.toLowerCase()))
  const visible = rows.slice(page * 50, page * 50 + 50)
  const groups = [...new Set(state.accounts.map(account => account.group).filter(Boolean))]
  React.useEffect(() => setPage(0), [query, platform, group, archived])
  React.useEffect(() => { if (page > 0 && page * 50 >= rows.length) setPage(Math.max(0, Math.ceil(rows.length / 50) - 1)) }, [page, rows.length])
  const addCsv = async () => {
    if (bulkBusy) return
    setBulkBusy(true)
    try {
      const result = await applyAccountsCsv(csv, op => dispatchOps([op], { accountId: undefined, silent: true }))
      setErrors(result.errors.length ? result.errors.map(error => `${error.row}: ${error.message}`) : [t('批量添加完成')])
      setCsv(result.remaining)
    } finally { setBulkBusy(false) }
  }
  return (
    <div className="md-page">
      <header className="md-page-head">
        <div><h1>{t('账号')}</h1><p className="md-page-sub">{t('按账号管理内容、排期、风格与复盘')}</p></div>
        <span style={{ flex: 1 }} />
        <Btn onClick={loadDesk}>{t('刷新')}</Btn>
        <Btn onClick={() => { setBulk(true); setErrors([]) }}>{t('批量添加')}</Btn>
        <Btn variant="primary" onClick={() => setEditing({})}>{t('添加账号')}</Btn>
      </header>
      <div className="md-account-scopes">
        {[{ id: undefined, label: '全部账号', count: accountCounts(state, undefined) }, { id: null, label: '未归属', count: counts.get(null) ?? {} }].map(entry => (
          <button type="button" className="md-account-scope" key={entry.label} onClick={() => selectAccount(entry.id)}>
            <strong>{t(entry.label)}</strong>
            <span>{t('内容 {n} 条 · 已发布 {published} · 待发布 {scheduled}', { n: entry.count.items ?? 0, published: entry.count.published ?? 0, scheduled: entry.count.scheduled ?? 0 })}</span>
          </button>
        ))}
      </div>
      <div className="md-account-filters">
        <Input aria-label={t('搜索账号')} placeholder={t('搜索账号')} value={query} onChange={e => setQuery(e.target.value)} />
        <Select label={t('平台筛选')} value={platform} onChange={setPlatform} options={[{ value: '', label: t('全部平台') }, ...platformChoices().map(value => ({ value, label: t(value) }))]} />
        <Select label={t('分组筛选')} value={group} onChange={setGroup} options={[{ value: '', label: t('全部分组') }, ...groups.map(value => ({ value, label: value }))]} />
        <Checkbox label={t('显示已归档')} checked={archived} onChange={setArchived} />
      </div>
      <div className="md-table-wrap">
        <table className="md-table">
          <thead><tr>{['账号名称', '平台', '分组', '内容', '已发布', '待发布', '默认风格', '操作'].map(key => <th key={key}>{t(key)}</th>)}</tr></thead>
          <tbody>
            {visible.map(account => {
              const count = counts.get(account.id) ?? {}
              return (
                <tr key={account.id} onClick={() => selectAccount(account.id)} className="md-account-row">
                  <td>
                    <div className="md-account-identity"><AccountAvatar account={account} /><div>
                    <button className="md-text-btn" onClick={event => { event.stopPropagation(); selectAccount(account.id) }}>{account.handle || account.id}</button>
                    <small className="md-account-id">{account.id}{account.archived ? ` · ${t('已归档')}` : ''}</small>
                    </div></div>
                  </td>
                  <td>{t(account.platform)}</td><td>{account.group || '—'}</td>
                  <td>{count.items ?? 0}</td><td>{count.published ?? 0}</td><td>{count.scheduled ?? 0}</td>
                  <td>{state.styles.find(style => style.id === account.defaultStyleId)?.name ?? '—'}</td>
                  <td onClick={event => event.stopPropagation()}>
                    <Btn size="sm" aria-label={`${t('编辑账号')} ${account.id}`} onClick={() => setEditing(account)}>{t('编辑')}</Btn>{' '}
                    <Btn size="sm" onClick={() => dispatchOps([{ op: 'update_account', id: account.id, archived: !account.archived }], { accountId: undefined })}>{t(account.archived ? '恢复' : '归档')}</Btn>
                  </td>
                </tr>
              )
            })}
            {!rows.length ? (
              <tr className="md-table-empty-row">
                <td colSpan={8}>
                  <div className="md-table-empty">{t('没有匹配的账号')}</div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        {rows.length ? (
          <div className="md-table-pager">
            <Btn size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>{t('上一页')}</Btn>
            <span className="md-table-pager-info">{page + 1} / {Math.max(1, Math.ceil(rows.length / 50))} · {rows.length}</span>
            <Btn size="sm" disabled={(page + 1) * 50 >= rows.length} onClick={() => setPage(p => p + 1)}>{t('下一页')}</Btn>
          </div>
        ) : null}
      </div>
      {editing ? <AccountForm key={editing.id ?? 'new'} account={editing.id ? editing : null} styles={state.styles} onClose={() => setEditing(null)} /> : null}
      {bulk ? (
        <Dialog title={t('批量添加账号')} onClose={() => setBulk(false)} width={660}>
          <div className="md-form">
            <p>{t('CSV：平台,账号名称,分组,主页链接,账号定位,目标受众,备注。每次最多100行。')}</p>
            <label className="md-field"><textarea rows={8} aria-label={t('账号CSV')} value={csv} onChange={e => setCsv(e.target.value)} /></label>
            <Btn variant="primary" disabled={bulkBusy} onClick={addCsv}>{t('添加有效行')}</Btn>
            {errors.map((error, index) => <p key={index}>{error}</p>)}
          </div>
        </Dialog>
      ) : null}
    </div>
  )
}

export function AccountProfileView() {
  const state = useDesk(s => s.state)
  const id = useDesk(s => s.accountId)
  const account = state.accounts.find(row => row.id === id)
  const [editing, setEditing] = React.useState(false)
  return (
    <div className="md-page">
      <header className="md-page-head md-account-profile-head">
        {account ? <AccountAvatar account={account} size={56} /> : null}
        <div><h1>{t('账号档案')}</h1><p className="md-page-sub">{account ? accountLabel(account) : t(id === null ? '未归属' : '全部账号')}</p></div>
        <span style={{ flex: 1 }} />
        {account ? <Btn variant="primary" onClick={() => setEditing(true)}>{t('编辑账号')}</Btn> : null}
      </header>
      {account ? (
        <dl className="md-account-profile">
          {[
            ['platform', '平台'],
            ['handle', '账号名称'],
            ['draftFormat', '默认体裁'],
            ['group', '分组'],
            ['url', '主页链接'],
            ['positioning', '账号定位'],
            ['audience', '目标受众'],
            ['defaultStyleId', '默认风格'],
            ['note', '备注'],
          ].map(([key, label]) => (
            <div key={key}>
              <dt>{t(label)}</dt>
              <dd>{
                key === 'platform' ? t(account.platform)
                  : key === 'draftFormat' ? t(account.draftFormat === 'article' ? '文章' : account.draftFormat === 'script' ? '脚本' : '跟随工作台')
                    : key === 'defaultStyleId' ? state.styles.find(style => style.id === account.defaultStyleId)?.name ?? t('默认')
                      : account[key] || '—'
              }</dd>
            </div>
          ))}
        </dl>
      ) : <p className="md-muted">{t('这是内容汇总范围，没有独立账号档案。请返回账号列表选择一个具体账号。')}</p>}
      {editing && account ? <AccountForm key={account.id} account={account} styles={state.styles} onClose={() => setEditing(false)} /> : null}
    </div>
  )
}

export function AccountAssignment({ item }) {
  const accounts = useDesk(s => s.allState.accounts)
  const busy = item.production?.status === 'running'
    || [item.production?.cover, ...item.production?.images ?? [], ...item.production?.shots ?? []].some(asset => asset && ['running', 'pending'].includes(asset.status))
  return (
    <label className="md-style-pick">
      <span>{t('所属账号')}</span>
      <Select label={t('所属账号')} value={item.accountId ?? ''} disabled={busy} onChange={next => dispatchOps([{ op: 'assign_items', ids: [item.id], accountId: next || null, updatePlatform: true }], { label: t('分配账号') })} options={[{ value: '', label: t('未归属') }, ...accounts.filter(account => !account.archived || account.id === item.accountId).map(account => ({ value: account.id, label: accountLabel(account) }))]} />
    </label>
  )
}

export function AccountBadge({ item }) {
  const account = useDesk(s => s.allState.accounts.find(a => a.id === item.accountId))
  return <small className="md-account-id" title={accountLabel(account)}>{account ? `${t(account.platform)} · ${account.handle || account.id}` : t('未归属')}</small>
}
