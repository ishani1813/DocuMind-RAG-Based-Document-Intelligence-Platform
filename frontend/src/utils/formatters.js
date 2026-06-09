import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns'

export function formatBytes(bytes) {
  if (bytes === 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function formatRelative(dateStr) {
  const date = new Date(dateStr)
  if (isToday(date)) return `Today at ${format(date, 'h:mm a')}`
  if (isYesterday(date)) return `Yesterday at ${format(date, 'h:mm a')}`
  return formatDistanceToNow(date, { addSuffix: true })
}

export function formatDate(dateStr, fmt = 'MMM d, yyyy') {
  return format(new Date(dateStr), fmt)
}

export function formatScore(score) {
  return `${(score * 100).toFixed(1)}%`
}

export function truncate(str, maxLen = 120) {
  if (!str) return ''
  return str.length <= maxLen ? str : str.slice(0, maxLen).trimEnd() + '…'
}

export function slugify(str) {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '')
}

export function initials(fullName = '') {
  return fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('')
}

export function scoreColor(score) {
  if (score >= 0.8) return 'text-emerald-400'
  if (score >= 0.6) return 'text-yellow-400'
  if (score >= 0.4) return 'text-orange-400'
  return 'text-surface-200'
}

export function scoreBarColor(score) {
  if (score >= 0.8) return 'bg-emerald-500'
  if (score >= 0.6) return 'bg-yellow-500'
  if (score >= 0.4) return 'bg-orange-500'
  return 'bg-surface-600'
}

export function statusVariant(status) {
  const map = {
    ready:      'success',
    processing: 'info',
    pending:    'warning',
    failed:     'danger',
  }
  return map[status] || 'default'
}
