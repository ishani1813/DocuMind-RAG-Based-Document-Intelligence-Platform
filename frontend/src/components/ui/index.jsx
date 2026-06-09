import { forwardRef } from 'react'
import { Loader2 } from 'lucide-react'
import clsx from 'clsx'

// ── Button ─────────────────────────────────────────────────────

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading, disabled, children, className, ...props },
  ref
) {
  const base = 'inline-flex items-center gap-2 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-surface-900 disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    primary:   'bg-brand-600 hover:bg-brand-500 text-white focus:ring-brand-400',
    secondary: 'bg-surface-800 hover:bg-surface-700 text-white border border-surface-700 focus:ring-brand-400',
    ghost:     'text-surface-200 hover:bg-surface-800 hover:text-white focus:ring-surface-600',
    danger:    'bg-red-600 hover:bg-red-500 text-white focus:ring-red-400',
  }

  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-5 py-2.5',
  }

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />}
      {children}
    </button>
  )
})

// ── Badge ──────────────────────────────────────────────────────

export function Badge({ variant = 'default', children, className }) {
  const variants = {
    default:  'bg-surface-700 text-surface-200',
    brand:    'bg-brand-500/20 text-brand-300',
    success:  'bg-emerald-500/20 text-emerald-300',
    warning:  'bg-yellow-500/20 text-yellow-300',
    danger:   'bg-red-500/20 text-red-300',
    info:     'bg-blue-500/20 text-blue-300',
  }

  return (
    <span className={clsx(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
      variants[variant], className
    )}>
      {children}
    </span>
  )
}

// ── Spinner ────────────────────────────────────────────────────

export function Spinner({ size = 'md', className }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8', xl: 'w-12 h-12' }
  return (
    <Loader2 className={clsx('text-brand-400 animate-spin', sizes[size], className)} />
  )
}

// ── Card ───────────────────────────────────────────────────────

export function Card({ children, className, hover = false, ...props }) {
  return (
    <div
      className={clsx(
        'bg-surface-900 border border-surface-800 rounded-xl',
        hover && 'hover:border-surface-700 transition-colors cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// ── EmptyState ─────────────────────────────────────────────────

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="text-center py-16 px-4">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-surface-800 flex items-center justify-center mx-auto mb-4">
          <Icon className="w-7 h-7 text-surface-200" />
        </div>
      )}
      <h3 className="font-semibold text-white mb-1">{title}</h3>
      {description && <p className="text-sm text-surface-200 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ── Modal ──────────────────────────────────────────────────────

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-md' }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className={clsx('card w-full p-6 animate-slide-up', maxWidth)}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-surface-200 hover:text-white p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ── Input ──────────────────────────────────────────────────────

export const Input = forwardRef(function Input({ label, error, className, ...props }, ref) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-medium text-surface-100 mb-1.5">{label}</label>}
      <input
        ref={ref}
        className={clsx('input-field', error && 'border-red-500 focus:ring-red-500', className)}
        {...props}
      />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
})

// ── ProgressBar ────────────────────────────────────────────────

export function ProgressBar({ value, max = 100, color = 'brand', label }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  const colors = {
    brand:   'bg-brand-500',
    success: 'bg-emerald-500',
    warning: 'bg-yellow-500',
    danger:  'bg-red-500',
  }

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between text-xs text-surface-200 mb-1">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div className="h-1.5 bg-surface-800 rounded-full overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all duration-300', colors[color])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ── Divider ────────────────────────────────────────────────────

export function Divider({ label }) {
  if (!label) return <hr className="border-surface-800" />
  return (
    <div className="flex items-center gap-3">
      <hr className="flex-1 border-surface-800" />
      <span className="text-xs text-surface-200">{label}</span>
      <hr className="flex-1 border-surface-800" />
    </div>
  )
}
