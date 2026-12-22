// 通用小组件：图标、按钮、对话框、下拉、提示。
// 基础控件全部取自宿主 @deepseek-ai/dsh-client-ui-primitives，保证与 DSH 视觉一致。
import React from 'react'
import { setDesk, undo, useDesk } from './desk.js'
import { t } from './i18n.js'
import {
  Button as DshButton,
  Checkbox as DshCheckbox,
  IconBranchOutlineRegular,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconChevronUpOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconCopyOutlineRegular,
  IconDownloadOutlineRegular,
  IconEditOutlineRegular,
  IconEllipsisOutlineRegular,
  IconEyeOutlineRegular,
  IconFlatListOutlineRegular,
  IconFolderOpenOutlineRegular,
  IconFullscreenOutlineRegular,
  IconGoalOutlineRegular,
  IconLayersOutlineRegular,
  IconLinkOutlineRegular,
  IconNewChatOutlineRegular,
  IconPinOutlineRegular,
  IconPlanOutlineRegular,
  IconPlayOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconSaveOutlineRegular,
  IconSearchOutlineRegular,
  IconSendOutlineRegular,
  IconSettingsOutlineRegular,
  IconSkillOutlineRegular,
  IconSparkleRegular,
  IconTrashOutlineRegular,
  IconUploadOutlineRegular,
  IconUserOutlineRegular,
  LinkIconRegular,
  Input as DshInput,
  Menu,
  Modal,
  SegmentedControl,
  Switch as DshSwitch,
  Tag as DshTag,
  Toast as DshToast,
} from './dsh.js'

// 供各页面直接引用宿主基础组件
export { Checkbox, Switch, Tag, Pill, Input } from './dsh.js'

function ImageIcon({ size = 16, className }) {
  return <LinkIconRegular kind="image" size={size} className={className} />
}

// 宿主 ZoomControls 的缩小图形，产品图标集没有单独的减号。
function ZoomOutIcon({ size = 16, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M2 8h12" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

// 宿主产品图标集没有撤销图形。按 Regular 描边画左向回转箭头，避免误用刷新。
function UndoIcon({ size = 16, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M6 3.5L2.5 7 6 10.5" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.5 7h7a3.5 3.5 0 0 1 0 7H7" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// 宿主 Regular 产品图标。名称与现有 Icon name 对齐，尺寸仍由调用方传入。
const OFFICIAL = {
  plus: IconPlusOutlineRegular,
  close: IconCloseOutlineRegular,
  send: IconSendOutlineRegular,
  check: IconCheckOutlineRegular,
  chevL: IconChevronLeftOutlineRegular,
  chevR: IconChevronRightOutlineRegular,
  chevD: IconChevronDownOutlineRegular,
  chevU: IconChevronUpOutlineRegular,
  search: IconSearchOutlineRegular,
  chat: IconNewChatOutlineRegular,
  scatter: IconLayersOutlineRegular,
  wall: IconFlatListOutlineRegular,
  list: IconFlatListOutlineRegular,
  user: IconUserOutlineRegular,
  spark: IconSparkleRegular,
  pen: IconEditOutlineRegular,
  film: IconPlayOutlineRegular,
  branch: IconBranchOutlineRegular,
  trash: IconTrashOutlineRegular,
  pin: IconPinOutlineRegular,
  link: IconLinkOutlineRegular,
  copy: IconCopyOutlineRegular,
  upload: IconUploadOutlineRegular,
  calendar: IconPlanOutlineRegular,
  zoomIn: IconPlusOutlineRegular,
  zoomOut: ZoomOutIcon,
  target: IconGoalOutlineRegular,
  play: IconPlayOutlineRegular,
  undo: UndoIcon,
  bolt: IconSkillOutlineRegular,
  refresh: IconRefreshOutlineRegular,
  edit: IconEditOutlineRegular,
  eye: IconEyeOutlineRegular,
  upRight: IconRightUpOutlineRegular,
  image: ImageIcon,
  clock: IconClockOutlineRegular,
  expand: IconFullscreenOutlineRegular,
  save: IconSaveOutlineRegular,
  download: IconDownloadOutlineRegular,
  folder: IconFolderOpenOutlineRegular,
  more: IconEllipsisOutlineRegular,
  gear: IconSettingsOutlineRegular,
}

export function Icon({ name, size = 16 }) {
  const Official = OFFICIAL[name]
  return Official ? <Official size={size} /> : null
}

/** 宿主 Button 的轻包装：variant 映射到 primary/outline/ghost，支持 danger 与 sm 尺寸。 */
export function Btn({ variant = 'outline', size = 'md', icon, className = '', children, ...rest }) {
  const v = variant === 'primary' ? 'primary' : variant === 'ghost' ? 'ghost' : 'outline'
  const cls = [variant === 'danger' ? 'md-btn-danger' : '', className].filter(Boolean).join(' ')
  return (
    <DshButton variant={v} size={size} icon={icon} className={cls} {...rest}>
      {children}
    </DshButton>
  )
}

export function IconButton({ icon, label, onClick, active, tone, size = 16, btnSize = 'sm', className = '', ...rest }) {
  return (
    <DshButton variant="ghost" size={btnSize} className={`md-icon-btn ${active ? 'is-active' : ''} ${tone ? `is-${tone}` : ''} ${className}`.trim()} aria-label={label} title={label} onClick={onClick} {...rest}>
      <Icon name={icon} size={size} />
    </DshButton>
  )
}

/** 分段控件，基于宿主 SegmentedControl；沿用原有 options 结构（含 icon/title）。 */
export function Segmented({ value, options, onChange, label, disabled = false, className }) {
  const id = (React.useId ?? (() => 'md-seg'))()
  const items = options.map(option => ({
    value: option.value,
    title: option.title,
    disabled: option.disabled,
    label: (option.icon || option.label)
      ? (
        <span className="md-seg-item">
          {option.icon ? <Icon name={option.icon} size={15} /> : null}
          {option.label ? <span>{option.label}</span> : null}
          {!option.label && option.title ? <span className="md-sr">{option.title}</span> : null}
        </span>
        )
      : option.value,
  }))
  return <SegmentedControl id={id} label={label} value={String(value)} onChange={next => {
    const match = options.find(option => String(option.value) === String(next))
    onChange(match ? match.value : next)
  }} options={items.map(item => ({ ...item, value: String(item.value) }))} disabled={disabled} className={['md-seg-control', className].filter(Boolean).join(' ')} />
}

/**
 * 下拉选择，基于宿主 Menu primitives。
 * options: [{ value, label, disabled? }]；value 与原生 select 一样为字符串。
 */
export function Select({ value, onChange, options = [], disabled = false, placeholder, label, id, className = '' }) {
  const [open, setOpen] = React.useState(false)
  const current = options.find(option => option.type !== 'label' && String(option.value) === String(value))
  const items = options.map((option, index) => option.type === 'label'
    ? { type: 'label', id: `md-select-group-${index}`, text: option.label }
    : { id: String(option.value), label: option.label, disabled: option.disabled })
  return (
    <Menu
      className={['md-select', className].filter(Boolean).join(' ')}
      open={open}
      items={items}
      selectedId={String(value)}
      onSelect={(next) => { setOpen(false); if (String(next) !== String(value)) onChange(next) }}
      onClose={() => setOpen(false)}
      portal
      minWidthFromAnchor
      listClassName="md-select-list"
      anchor={(
        <button type="button" id={id} className="md-select-trigger" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => setOpen(o => !o)}>
          <span className="md-select-value">{current ? current.label : (placeholder ?? '')}</span>
          <span className="md-select-chevron" aria-hidden="true"><Icon name="chevD" size={14} /></span>
        </button>
      )}
    />
  )
}

/** 弹窗，基于宿主 Modal：带遮罩模糊、Esc 关闭、焦点陷阱与返回焦点。footer 走宿主底栏，不随内容滚动。 */
export function Dialog({ title, onClose, children, footer, width = 440 }) {
  return (
    <Modal open onClose={onClose} title={title} closeLabel={t('关闭')} className={`md-dialog-w-${width}`} contentClassName="md-dialog-content" footer={footer != null ? <div className="md-root md-dialog-actions">{footer}</div> : undefined}>
      <div className="md-root md-dialog-scope">{children}</div>
    </Modal>
  )
}

/** 字段驱动的通用编辑框，风格、规则和数据都用它。 */
export function FormDialog() {
  const dialog = useDesk(s => s.dialog)
  const [values, setValues] = React.useState({})
  const [error, setError] = React.useState('')
  React.useEffect(() => {
    if (dialog) { setValues(dialog.initial ?? {}); setError('') }
  }, [dialog])
  if (!dialog) return null
  const close = () => setDesk({ dialog: null })
  const submit = (event) => {
    event.preventDefault()
    const missing = dialog.fields.find(field => field.required && field.type === 'select' && !values[field.name])
    if (missing) { setError(t('请填写{field}', { field: missing.label })); return }
    dialog.onSubmit(values)
    close()
  }
  return (
    <Dialog title={dialog.title} onClose={close} footer={
      <>
        {dialog.onDelete ? <Btn variant="danger" onClick={() => { dialog.onDelete(); close() }}>{t('删除')}</Btn> : null}
        <span style={{ flex: 1 }} />
        <Btn onClick={close}>{t('取消')}</Btn>
        <Btn variant="primary" type="submit" form="md-dialog-form">{dialog.submitLabel ?? t('保存')}</Btn>
      </>
    }>
      <form id="md-dialog-form" onSubmit={submit} className="md-form">
        {dialog.fields.map((field) => {
          if (field.type === 'hidden') return <p key={field.name} className="md-muted">{field.label}</p>
          if (field.type === 'checkbox') {
            return (
              <DshCheckbox key={field.name} checked={Boolean(values[field.name])} onChange={next => setValues(v => ({ ...v, [field.name]: next }))} label={field.label} />
            )
          }
          return (
            <label key={field.name} className="md-field">
              <span>{field.label}</span>
              {field.type === 'textarea' ? (
                <textarea rows={field.rows ?? 3} value={values[field.name] ?? ''} placeholder={field.placeholder} required={field.required} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} />
              ) : field.type === 'select' ? (
                <Select
                  value={values[field.name] ?? ''}
                  onChange={next => setValues(v => ({ ...v, [field.name]: next }))}
                  options={field.options}
                  placeholder={field.placeholder}
                  label={field.label}
                />
              ) : (
                <DshInput type={field.type ?? 'text'} value={values[field.name] ?? ''} placeholder={field.placeholder} required={field.required} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} />
              )}
              {field.hint ? <small>{field.hint}</small> : null}
            </label>
          )
        })}
        {error ? <p className="md-form-error">{error}</p> : null}
      </form>
    </Dialog>
  )
}

/** 顶部提示条，基于宿主 Toast（自动淡出，onDone 清空状态）。 */
export function Toast() {
  const toast = useDesk(s => s.toast)
  if (!toast) return null
  return (
    <DshToast
      key={toast.key}
      text={toast.text}
      tone={toast.undo && !toast.error ? 'success' : undefined}
      holdMs={toast.undo ? 6000 : 3000}
      actions={toast.undo ? [{ label: t('撤销'), onClick: () => { undo(); setDesk({ toast: null }) } }] : undefined}
      onDone={() => setDesk({ toast: null })}
    />
  )
}

export function Empty({ title, hint, action }) {
  return (
    <div className="md-empty">
      <p className="md-empty-title">{title}</p>
      {hint ? <p>{hint}</p> : null}
      {action}
    </div>
  )
}
