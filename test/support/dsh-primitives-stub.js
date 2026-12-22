// 单元测试用的宿主基础组件桩：仅提供结构化渲染，便于在 vm + 假 React 下检查标签/文案。
// 生产构建把 @deepseek-ai/dsh-client-ui-primitives/client 作为 external 保留，不会打进产物。
import React from 'react'

const h = React.createElement

export function Button(p) {
  const attrs = { type: p.type || 'button', disabled: p.disabled, onClick: p.onClick, className: p.className, 'aria-label': p['aria-label'] }
  return p.icon != null ? h('button', attrs, p.icon, p.children) : h('button', attrs, p.children)
}

export function Checkbox(p) {
  return h('label', { className: p.className }, h('input', { type: 'checkbox', checked: Boolean(p.checked), disabled: p.disabled, onChange: e => p.onChange?.(e.target.checked) }), p.label)
}

export function Switch(p) {
  return h('button', { type: 'button', role: 'switch', 'aria-checked': Boolean(p.checked), onClick: () => p.onChange?.(!p.checked) }, p.label)
}

export function SegmentedControl(p) {
  return h('div', { role: 'tablist', 'aria-label': p.label }, (p.options || []).map(o => h('button', { key: o.value, type: 'button', role: 'tab', 'aria-selected': o.value === p.value, onClick: () => p.onChange?.(o.value) }, o.label)))
}

export function SegmentedTabs(p) {
  return h('div', null, p.children)
}

export function Input(p) {
  const { icon, className, ...rest } = p
  return h('span', { className }, h('input', { type: 'text', ...rest }))
}

export function Modal(p) {
  return p.open ? h('div', { role: 'dialog', 'aria-label': p.title }, p.children, p.footer) : null
}

export function Menu(p) {
  const items = (p.items || []).map(it => it.type === 'label'
    ? h('div', { key: it.id }, it.text)
    : h('button', { key: it.id, type: 'button', disabled: it.disabled, onClick: () => p.onSelect?.(it.id) }, it.label))
  return h('span', { className: p.className }, p.anchor, h('div', { role: 'menu' }, items))
}

export function MenuItemButton(p) {
  return h('button', { type: 'button', onClick: p.onSelect }, p.children)
}

export function MenuGroup(p) {
  return h('div', null, p.children)
}

export function MenuSurface(p) {
  return h('div', null, p.children)
}

export function Pill(p) {
  return h('button', { type: 'button', className: p.className, disabled: p.disabled, onClick: p.onClick, 'aria-label': p['aria-label'], title: p.title }, p.children)
}

export function Tag(p) {
  return h('span', { className: p.className, 'data-tone': p.tone }, p.children)
}

export function Tooltip(p) {
  return p.children
}

export function Toast(p) {
  return h('div', { role: 'status' }, p.text, (p.actions || []).map(a => h('button', { key: a.label, type: 'button', onClick: a.onClick }, a.label)))
}

export function StateDot() {
  return null
}

export function focusWithoutRing() {}

function icon(id) {
  return function Icon(p) {
    return h('svg', { width: p.size ?? 16, height: p.size ?? 16, 'data-icon': id, 'aria-hidden': 'true' })
  }
}

export const IconBranchOutlineRegular = icon('dsw-icon-branch-outline-regular')
export const IconCheckOutlineRegular = icon('dsw-icon-check-outline-regular')
export const IconChevronDownOutlineRegular = icon('dsw-icon-chevron-down-outline-regular')
export const IconChevronLeftOutlineRegular = icon('dsw-icon-chevron-left-outline-regular')
export const IconChevronRightOutlineRegular = icon('dsw-icon-chevron-right-outline-regular')
export const IconChevronUpOutlineRegular = icon('dsw-icon-chevron-up-outline-regular')
export const IconClockOutlineRegular = icon('dsw-icon-clock-outline-regular')
export const IconCloseOutlineRegular = icon('dsw-icon-close-outline-regular')
export const IconCopyOutlineRegular = icon('dsw-icon-copy-outline-regular')
export const IconDownloadOutlineRegular = icon('dsw-icon-download-outline-regular')
export const IconEditOutlineRegular = icon('dsw-icon-edit-outline-regular')
export const IconEllipsisOutlineRegular = icon('dsw-icon-ellipsis-outline-regular')
export const IconEyeOutlineRegular = icon('dsw-icon-eye-outline-regular')
export const IconFlatListOutlineRegular = icon('dsw-icon-flat-list-outline-regular')
export const IconFolderOpenOutlineRegular = icon('dsw-icon-folder-open-outline-regular')
export const IconFullscreenOutlineRegular = icon('dsw-icon-fullscreen-outline-regular')
export const IconGoalOutlineRegular = icon('dsw-icon-goal-outline-regular')
export const IconLayersOutlineRegular = icon('dsw-icon-layers-outline-regular')
export const IconLinkOutlineRegular = icon('dsw-icon-link-outline-regular')
export const IconNewChatOutlineRegular = icon('dsw-icon-new-chat-outline-regular')
export const IconPinOutlineRegular = icon('dsw-icon-pin-outline-regular')
export const IconPlanOutlineRegular = icon('dsw-icon-plan-outline-regular')
export const IconPlayOutlineRegular = icon('dsw-icon-play-outline-regular')
export const IconPlusOutlineRegular = icon('dsw-icon-plus-outline-regular')
export const IconRefreshOutlineRegular = icon('dsw-icon-refresh-outline-regular')
export const IconRightUpOutlineRegular = icon('dsw-icon-right-up-outline-regular')
export const IconSaveOutlineRegular = icon('dsw-icon-save-outline-regular')
export const IconSearchOutlineRegular = icon('dsw-icon-search-outline-regular')
export const IconSendOutlineRegular = icon('dsw-icon-send-outline-regular')
export const IconSettingsOutlineRegular = icon('dsw-icon-settings-outline-regular')
export const IconSkillOutlineRegular = icon('dsw-icon-skill-outline-regular')
export const IconSparkleRegular = icon('dsw-icon-sparkle-regular')
export const IconTrashOutlineRegular = icon('dsw-icon-trash-outline-regular')
export const IconUploadOutlineRegular = icon('dsw-icon-upload-outline-regular')
export const IconUserOutlineRegular = icon('dsw-icon-user-outline-regular')

export function LinkIconRegular(p) {
  return h('svg', { width: p.size ?? 14, height: p.size ?? 14, 'data-icon': `link-icon-${p.kind || 'other'}`, 'aria-hidden': 'true' })
}

export default {
  Button, Checkbox, Switch, SegmentedControl, SegmentedTabs, Input, Modal, Menu, MenuItemButton,
  MenuGroup, MenuSurface, Pill, Tag, Tooltip, Toast, StateDot, focusWithoutRing,
  IconBranchOutlineRegular, IconCheckOutlineRegular, IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconChevronUpOutlineRegular, IconClockOutlineRegular,
  IconCloseOutlineRegular, IconCopyOutlineRegular, IconDownloadOutlineRegular,
  IconEditOutlineRegular, IconEllipsisOutlineRegular, IconEyeOutlineRegular,
  IconFlatListOutlineRegular, IconFolderOpenOutlineRegular, IconFullscreenOutlineRegular,
  IconGoalOutlineRegular, IconLayersOutlineRegular, IconLinkOutlineRegular, IconNewChatOutlineRegular,
  IconPinOutlineRegular, IconPlanOutlineRegular, IconPlayOutlineRegular, IconPlusOutlineRegular,
  IconRefreshOutlineRegular, IconRightUpOutlineRegular, IconSaveOutlineRegular,
  IconSearchOutlineRegular, IconSendOutlineRegular, IconSettingsOutlineRegular,
  IconSkillOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular, IconUploadOutlineRegular,
  IconUserOutlineRegular, LinkIconRegular,
}
