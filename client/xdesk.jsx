import React from 'react'
import { articleAction, dispatchOps, openItem, setDesk, toast, useDesk } from './desk.js'
import { lang } from './i18n.js'
import { composeLink, postText, replyId } from './xdesk.js'
import { Btn } from './ui.jsx'

export function XDesk() {
  const en = lang() === 'en'
  const l = (zh, english) => en ? english : zh
  const items = useDesk(s => s.state.items).filter(row => row.platform === 'X' && !row.parentId)
  const accounts = useDesk(s => s.state.accounts)
  const [body, edit] = React.useState('')
  const [reply, setReply] = React.useState('')
  const [busy, working] = React.useState(false)
  const [tab, select] = React.useState('inbox')
  const tabs = [['inbox', l('候选稿','Inbox')], ['ready', l('待发','Approved')], ['published', l('已发布','Published')]]
  const bucket = row => ['ready','published'].includes(row.status) ? row.status : 'inbox'
  const rows = items.filter(row => bucket(row) === tab)
  const add = async ai => {
    if (busy || !body.trim() || (reply && !replyId(reply))) return
    working(true)
    try {
      const data = await dispatchOps([{ op: 'add_item', platform: 'X', title: body.trim().split('\n')[0].slice(0, 90),
        body, creationFormat: 'article', tags: reply ? ['X-reply'] : [], ...(reply ? { url: reply } : {}) }], { silent: true })
      const id = data?.receipts?.[0]?.target
      if (!id) return
      edit(''); setReply(''); select('inbox')
      if (ai) {
        openItem(id)
        const instruction = reply ? l('根据我的观点写一条简短的 X 回复。不要假装读过链接。','Write a short X reply from my notes. Do not assume you read the link.') : l('根据素材写一条简短的 X 帖子，只给出可发布的正文。','Write one concise X post from the material. Return only post text.')
        await articleAction(id, 'generate_draft', { instruction }, 0)
      }
    } finally { working(false) }
  }
  const move = async (row, status) => {
    const saved = await dispatchOps([{ op: 'set_status', id: row.id, status }], { accountId: row.accountId ?? null })
    if (saved?.receipts?.length) select(bucket({status}))
  }
  const copy = async row => {
    try { await navigator.clipboard.writeText(postText(row)); toast(l('已复制正文','Copied')) }
    catch { toast(l('请选中正文手动复制','Please select the text to copy it'), { error: true }) }
  }
  return <div className="md-board-page md-xdesk">
    <header><h1>{l('X 工作台','X Desk')}</h1>
      <p className="md-muted">{l('选题、短帖和回复先放进候选稿。审核后去 X 确认发送，再回来标记已发布。','Review drafts, publish on X yourself, then mark the post as published.')}</p>
    </header>
    <section className="md-tile md-form">
      <textarea rows={3} maxLength={10000} value={body} disabled={busy} onChange={e => edit(e.target.value)} placeholder={l('写下你的观点、帖子或准备回复的内容…','Write a post, a reply or notes…')} />
      <input type="url" value={reply} disabled={busy} onChange={e => setReply(e.target.value.trim())} placeholder={l('回复时在此粘贴 X 原帖链接（可选）','Original X post URL for a reply (optional)')} />
      {reply && !replyId(reply) ? <small role="alert">{l('请粘贴含 /status/ 的 X 帖子链接','Enter an X post link containing /status/')}</small> : null}
      <div className="md-x-actions">
        <Btn variant="primary" disabled={busy || !body.trim() || Boolean(reply && !replyId(reply))} onClick={() => add(false)}>{l('加入候选稿','Save draft')}</Btn>
        <Btn disabled={busy || !body.trim() || Boolean(reply && !replyId(reply))} onClick={() => add(true)}>{l('AI 起草（消耗模型额度）','Draft with AI (uses credits)')}</Btn>
      </div>
    </section>
    <div className="md-x-actions">{tabs.map(([id, name]) => <Btn key={id} variant={tab === id ? 'primary' : 'outline'} onClick={() => select(id)}>{name} · {items.filter(row => bucket(row) === id).length}</Btn>)}
      <Btn variant="ghost" size="sm" onClick={() => setDesk({ view:'insights', insightFilter:'X' })}>{l('查看复盘','Insights')}</Btn></div>
    {rows.length ? rows.map(row => {
      const href = composeLink(row)
      const account = accounts.find(a => a.id === row.accountId)
      return <article key={row.id} className="md-tile">
        <small>{account?.handle || l('未归属','Unassigned')} · {row.tags?.includes('X-reply') ? l('回复','Reply') : l('帖子','Post')} · {Array.from(postText(row)).length} {l('字符','characters')}{row.scheduledAt ? ' · ' + new Date(row.scheduledAt).toLocaleString() : ''}</small>
        <p>{postText(row)}</p>
        <div className="md-x-actions">
          <Btn onClick={() => openItem(row.id)}>{l('编辑','Edit')}</Btn>
          <Btn onClick={() => copy(row)}>{l('复制正文','Copy')}</Btn>
          {tab === 'inbox' ? <Btn variant="primary" onClick={() => move(row,'ready')}>{l('审核通过','Approve')}</Btn> : null}
          {tab === 'ready' && <>
            {href && <a className="md-btn is-primary" href={href} rel="noreferrer" target="_blank">{href.includes('intent') ? l('去 X 确认发送','Review on X') : l('长文请先复制，再打开 X','Copy before opening X')}</a>}
            <Btn onClick={() => move(row,'published')}>{l('我已发布','Mark published')}</Btn>
            <Btn variant="ghost" size="sm" onClick={() => move(row,'draft')}>{l('退回候选','Back to inbox')}</Btn>
          </>}
        </div>
      </article>
    }) : <div className="md-tile">{l('此处还没有帖子','No posts here yet')}</div>}
  </div>
}
