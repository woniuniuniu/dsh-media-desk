// dsh-media-desk 浏览器半片：侧栏入口 + main 全局面板。
import React from 'react'
import { AccountAvatar } from './account-avatar.jsx'
import { AccountProfileView, RootAccountsView, accountLabel } from './accounts.jsx'
import { HomeView } from './canvas.jsx'
import { ChatDock } from './chat.jsx'
import { ContentView } from './content.jsx'
import { captureFiles, captureUrl, dispatchOps, leaveAccounts, loadDesk, setDesk, undo, useDesk } from './desk.js'
import { XDesk } from './xdesk.jsx'
import { InsightsView } from './insights.jsx'
import { StyleView } from './style.jsx'
import { ScheduleView } from './schedule.jsx'
import { ModelButton, ModelPicker } from './modelpick.jsx'
import { SettingsDialog } from './settings.jsx'
import { Studio } from './studio.jsx'
import css from './styles.css'
import { lang, subscribeLang, t, useLang } from './i18n.js'
import { updateUrl, useVersionInfo } from './version.js'
import { Btn, Dialog, FormDialog, Icon, IconButton, Pill, Segmented, Toast } from './ui.jsx'

const PANEL_ID = 'media-desk'

// navKey：同一个中文在别处意思不同（单数的“灵感”“风格”），英文导航另查一条
const NAV = [
  { id: 'home', label: '灵感', navKey: '灵感（导航）' },
  { id: 'content', label: '内容' },
  { id: 'schedule', label: '排期' },
  { id: 'insights', label: '复盘' },
  { id: 'accounts', label: '账号' },
  { id: 'style', label: '风格', navKey: '风格（导航）' },
]

const VIEWS = { xdesk: XDesk, accounts: AccountProfileView, home: HomeView, content: ContentView, schedule: ScheduleView, insights: InsightsView, style: StyleView }

function CaptureDialog() {
  const capture = useDesk(s => s.capture)
  const [tab, setTab] = React.useState('text')
  const [text, setText] = React.useState('')
  const [url, setUrl] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const fileInput = React.useRef(null)
  React.useEffect(() => {
    if (!capture) return
    setTab(capture.tab ?? 'text')
    setText('')
    setUrl('')
  }, [capture])
  if (!capture) return null
  const close = () => setDesk({ capture: null })
  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    if (tab === 'link' && url.trim()) {
      const id = await captureUrl(url.trim(), {accountId:capture.accountId})
      if (id) close()
    } else if (tab === 'quote' || tab === 'text') {
      const value = text.trim()
      if (value) {
        await dispatchOps([{ op: 'add_item', kind: tab === 'quote' ? 'quote' : 'note', title: tab === 'quote' ? value : value.split(/[。！？\n]|[.!?](?=\s|$)/)[0].slice(0, 40), body: tab === 'quote' ? '' : value }], { label: t('记下灵感'), accountId:capture.accountId })
        close()
      }
    }
    setBusy(false)
  }
  const tabs = [['text', t('笔记')], ['quote', t('金句')], ['link', t('链接')], ['file', t('图片/视频')]]
  return (
    <Dialog title={t('记下一个灵感')} onClose={close} width={480}>
      <div className="md-capture">
      <Segmented label={t('记录方式')} value={tab} onChange={setTab} options={tabs.map(([id, label]) => ({ value: id, label }))} />
      <form className="md-form" onSubmit={save}>
        {tab === 'link' ? (
          <label className="md-field">
            <span>{t('链接')}</span>
            <input type="url" required value={url} onChange={e => setUrl(e.target.value)} placeholder="https://" />
            <small>{t('会自动读取页面的标题、简介和封面。')}</small>
          </label>
        ) : tab === 'file' ? (
          <button type="button" className="md-dropzone" onClick={() => fileInput.current?.click()}>
            <Icon name="upload" size={22} />
            <span>{t('选择图片或视频')}</span>
            <small>{t('也可以直接把文件拖到灵感墙上')}</small>
            <input ref={fileInput} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={async (e) => { const files = [...e.target.files]; close(); await captureFiles(files,{accountId:capture.accountId}) }} />
          </button>
        ) : (
          <label className="md-field">
            <span>{tab === 'quote' ? t('这句话') : t('想法')}</span>
            <textarea rows={4} required value={text} onChange={e => setText(e.target.value)} placeholder={tab === 'quote' ? t('好的选题不是想出来的……') : t('想到什么就写什么，之后再让助手补全。')} />
          </label>
        )}
        {tab === 'file' ? null : (
          <div className="md-form-foot">
            <span style={{ flex: 1 }} />
            <Btn onClick={close}>{t('取消')}</Btn>
            <Btn variant="primary" type="submit" disabled={busy}>{busy ? t('保存中…') : t('放到灵感墙')}</Btn>
          </div>
        )}
      </form>
      </div>
    </Dialog>
  )
}

function UpdateBadge() {
  const info = useVersionInfo()
  const href = updateUrl(info)
  if (!href) return null
  return (
    <a className="md-update" href={href} target="_blank" rel="noreferrer" title={t('新版本 {version} 已发布，点击查看更新说明', { version: info.latest })}>
      <Icon name="chevU" size={14} /> v{info.latest}
    </a>
  )
}

function SampleBadge() {
  const hasSample = useDesk(s => s.state.items.some(i => i.sample))
  if (!hasSample) return null
  return (
    <Pill className="md-sample" title={t('现在看到的内容都是示例，可以一键清空')} onClick={() => setDesk({
      dialog: {
        title: t('清空示例数据'),
        submitLabel: t('清空'),
        fields: [],
        onSubmit: () => dispatchOps([{ op: 'clear_samples' }], { label: t('清空示例数据') }),
      },
    })}>{t('示例数据 · 清空')}</Pill>
  )
}

function Desk() {
  // 切换语言时整棵树重新渲染
  useLang()
  const ready = useDesk(s => Boolean(s.state))
  const error = useDesk(s => s.error)
  const view = useDesk(s => s.view)
  const accountId = useDesk(s => s.accountId)
  const account = useDesk(s => s.state?.accounts.find(row => row.id === s.accountId))
  const workspaceEntered = useDesk(s => s.workspaceEntered)
  const workspaceRevision = useDesk(s => s.workspaceRevision)
  const dockOpen = useDesk(s => s.dockOpen)
  const canUndo = useDesk(s => s.canUndo)
  const rootRef = React.useRef(null)
  const [width, setWidth] = React.useState(1600)
  const narrow = width < 1020

  React.useEffect(() => { loadDesk() }, [])
  // 窗口窄的时候对话栏会盖住内容，默认收起，需要时再打开
  React.useEffect(() => {
    if (narrow) setDesk({ dockOpen: false })
  }, [narrow])
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  React.useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable
      if ((event.metaKey || event.ctrlKey) && event.key === 'z' && !event.shiftKey && !typing && canUndo) {
        event.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canUndo])

  // 工作区有自己的对话栏
  const focused = useDesk(s => Boolean(s.focusId))
  const showDock = workspaceEntered && dockOpen && !focused
  const Active = workspaceEntered ? VIEWS[view] ?? ContentView : RootAccountsView
  const context = accountId === undefined ? t('全部账号') : accountId === null ? t('未归属') : accountLabel(account)
  return (
    <div className={`md-root ${workspaceEntered ? 'md-workspace' : 'md-account-hub'} ${narrow ? 'is-narrow' : ''} ${width < 780 ? 'is-compact' : ''} ${showDock ? 'has-dock' : ''}`} ref={rootRef}>
      <style>{css}</style>
      <div className="md-ambient" aria-hidden="true"><i /><i /><i /></div>
      <div className="md-main">
        <header className="md-topbar" data-window-drag="">
          <div className="md-account-context-row">
            {workspaceEntered ? <><Btn onClick={leaveAccounts}>{t('账号列表')}</Btn><span aria-hidden="true">/</span>{account ? <AccountAvatar account={account} size={28} /> : null}<strong className="md-account-context" title={context}>{context}</strong></> : <strong>{t('账号')}</strong>}
            <span style={{ flex: 1 }} />
            {ready && workspaceEntered ? <SampleBadge /> : null}
            {canUndo ? <IconButton icon="undo" label={t('撤销上一步')} btnSize="md" onClick={undo} /> : null}
            {ready && workspaceEntered ? <ModelButton /> : null}
            {ready ? <UpdateBadge /> : null}
            <IconButton icon="gear" label={t('设置')} btnSize="md" onClick={() => setDesk({ settingsOpen: true })} />
            {workspaceEntered && !showDock ? <Btn icon={<Icon name="chat" size={15} />} onClick={() => setDesk({ dockOpen: true })}>{t('助手')}</Btn> : null}
          </div>
          {workspaceEntered ? <nav className="md-nav" aria-label={t('工作台导航')}>
            {NAV.map(entry => (
              <button type="button" key={entry.id} className={view === entry.id ? 'is-on' : ''} aria-current={view === entry.id ? 'page' : undefined} onClick={() => setDesk({ view: entry.id, focusId: null })}>{entry.navKey && lang() === 'en' ? t(entry.navKey) : t(entry.label)}</button>
            ))}
            {(!account || account.platform === 'X') && <button type="button" className={view === 'xdesk' ? 'is-on' : ''} aria-current={view === 'xdesk' ? 'page' : undefined} onClick={() => setDesk({ view: 'xdesk', focusId: null })}>X</button>}
          </nav> : null}
        </header>
        <main className="md-content" key={`${view}:${String(accountId)}:${workspaceRevision}`}>
          {error ? (
            <div className="md-page"><p className="md-muted">{t('工作台加载失败：{error}', { error })}</p><Btn onClick={loadDesk}>{t('重试')}</Btn></div>
          ) : ready ? (
            <Boundary resetKey={view} onHome={() => setDesk({ view: 'home', focusId: null })}><Active /></Boundary>
          ) : <div className="md-loading"><span className="md-shimmer">{t('正在铺开灵感…')}</span></div>}
        </main>
        {ready && workspaceEntered ? <Studio /> : null}
      </div>
      {ready && showDock ? <ChatDock /> : null}
      {ready && workspaceEntered ? <CaptureDialog /> : null}
      <FormDialog />
      {ready ? <SettingsDialog /> : null}
      {ready ? <ModelPicker /> : null}
      <Toast />
    </div>
  )
}

/**
 * 某一页渲染崩了不该把整个工作台变成白屏：
 * 接住错误，留住顶栏和导航，给一个回到首页的出口。
 */
class Boundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[dsh-media-desk] 界面渲染出错', error, info?.componentStack)
  }

  componentDidUpdate(prev) {
    // 换到别的页面时自动重来一次
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="md-page md-crashed" role="alert">
        <p className="md-crashed-title">{t('这一页出了点问题')}</p>
        <p className="md-muted">{t('你的内容都还在。可以回到灵感页，或者刷新页面再看。')}</p>
        <div className="md-crashed-actions">
          <Btn variant="primary" onClick={() => { this.setState({ error: null }); this.props.onHome?.() }}>{t('回到灵感')}</Btn>
          <Btn onClick={() => window.location.reload()}>{t('刷新页面')}</Btn>
        </div>
      </div>
    )
  }
}

function PanelIcon({ size }) {
  return <Icon name="scatter" size={size} />
}

export const inject = ['slots']

export function apply(ctx) {
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, Desk))
  // 侧栏的名字只在注册时读一次，换语言时重新注册
  ctx.effect(() => {
    let release = null
    const mount = () => {
      release?.()
      release = ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 5,
        label: () => t('自媒体工作台'),
      }, PanelIcon))
    }
    mount()
    const off = subscribeLang(mount)
    return () => { off(); release?.() }
  }, 'dsh-media-desk: sidebar entry')
  mountBetterSidebar(ctx)
}

/**
 * 装了 dsh-better-sidebar 就再挂一个右侧栏的页面（#10）：左侧栏被别的插件整个接管时，
 * 这是唯一还点得到的入口。没装就什么都不做——它是软依赖，不进顶层的 inject。
 */
function mountBetterSidebar(ctx) {
  const register = inner => {
    const sidebar = inner.betterSidebar ?? inner.get?.('betterSidebar')
    if (typeof sidebar?.registerTab !== 'function') return
    inner.effect(() => sidebar.registerTab({
      id: `${PANEL_ID}:workbench`,
      title: () => t('自媒体工作台'),
      description: () => t('灵感、内容、排期、复盘、风格'),
      icon: size => <PanelIcon size={size} />,
      order: 60,
      single: true,
      component: Desk,
    }), 'dsh-media-desk: better-sidebar tab')
  }
  try {
    // 服务晚于我们就绪、或者中途被卸掉再装回，子作用域都会跟着重来
    if (typeof ctx.inject === 'function') ctx.inject(['betterSidebar'], register)
    else register(ctx)
  } catch (error) {
    console.warn('[dsh-media-desk] better-sidebar tab skipped:', error)
  }
}
