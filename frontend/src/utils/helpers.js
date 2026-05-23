import { formatDistanceToNow, format, isAfter, isBefore, parseISO } from 'date-fns'

export const formatDate = (date) => {
  if (!date) return '—'
  return format(new Date(date), 'MMM d, yyyy')
}

export const formatDateTime = (date) => {
  if (!date) return '—'
  return format(new Date(date), 'MMM d, yyyy · h:mm a')
}

export const timeAgo = (date) => {
  if (!date) return '—'
  return formatDistanceToNow(new Date(date), { addSuffix: true })
}

export const isOverdue = (dueDate, status) => {
  if (!dueDate || status === 'done') return false
  return isBefore(new Date(dueDate), new Date())
}

export const isDueSoon = (dueDate, status) => {
  if (!dueDate || status === 'done') return false
  const threeDays = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
  return isAfter(new Date(dueDate), new Date()) && isBefore(new Date(dueDate), threeDays)
}

export const priorityConfig = {
  low: { label: 'Low', color: 'text-sky bg-sky/10', dot: 'bg-sky' },
  medium: { label: 'Medium', color: 'text-grass bg-grass/10', dot: 'bg-grass' },
  high: { label: 'High', color: 'text-amber bg-amber/10', dot: 'bg-amber' },
  critical: { label: 'Critical', color: 'text-rose bg-rose/10', dot: 'bg-rose' },
}

export const statusConfig = {
  todo: { label: 'To Do', color: 'text-ink-300 bg-ink-700', icon: '○' },
  'in-progress': { label: 'In Progress', color: 'text-sky bg-sky/10', icon: '◎' },
  'in-review': { label: 'In Review', color: 'text-amber bg-amber/10', icon: '◑' },
  done: { label: 'Done', color: 'text-grass bg-grass/10', icon: '●' },
}

export const projectStatusConfig = {
  active: { label: 'Active', color: 'text-grass bg-grass/10' },
  'on-hold': { label: 'On Hold', color: 'text-amber bg-amber/10' },
  completed: { label: 'Completed', color: 'text-sky bg-sky/10' },
  archived: { label: 'Archived', color: 'text-ink-400 bg-ink-700' },
}

export const getInitials = (name) => {
  if (!name) return '?'
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

export const avatarColors = [
  'bg-vivid', 'bg-sky', 'bg-grass', 'bg-amber', 'bg-rose',
  'bg-purple-500', 'bg-teal-500', 'bg-orange-500',
]

export const getAvatarColor = (name) => {
  if (!name) return avatarColors[0]
  const index = name.charCodeAt(0) % avatarColors.length
  return avatarColors[index]
}

export const truncate = (str, len = 60) => {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '…' : str
}
