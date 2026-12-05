import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ChevronRight } from 'lucide-react'
import { withAlpha } from '../lib/color'

export function IconBubble({
  icon: Icon,
  color,
  size = 'md',
  className = '',
}: {
  icon: LucideIcon
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const box =
    size === 'sm' ? 'h-8 w-8 rounded-[10px]' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-[13px]'
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 22 : 18
  return (
    <span
      className={`flex shrink-0 items-center justify-center ${box} ${className}`}
      style={{ backgroundColor: withAlpha(color, 0.12), color }}
    >
      <Icon size={iconSize} strokeWidth={2.1} />
    </span>
  )
}

interface SegmentedOption<T extends string> {
  value: T
  label: string
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  activeColor,
  className = '',
}: {
  value: T
  options: SegmentedOption<T>[]
  onChange: (value: T) => void
  activeColor?: string
  className?: string
}) {
  return (
    <div
      className={`flex items-center gap-0.5 rounded-full bg-[#EFF1F6] p-[3px] ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`flex-1 rounded-full px-3 py-[7px] text-[12.5px] font-medium transition-all duration-200 ${
              active
                ? 'bg-white shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)]'
                : 'text-ink-mute hover:text-ink-soft'
            }`}
            style={active ? { color: activeColor ?? '#0F172A' } : undefined}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string
  subtitle?: string
  right?: ReactNode
}) {
  return (
    <div className="flex items-end justify-between gap-3 px-5 pt-5 pb-3">
      <div className="min-w-0">
        <h1 className="truncate text-[21px] font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 truncate text-[12px] text-ink-mute">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="flex items-center justify-between px-5 pt-5 pb-2">
      <h2 className="text-[13px] font-semibold tracking-wide text-ink-soft">{title}</h2>
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="flex items-center gap-0.5 text-[12px] font-medium text-ink-mute transition active:opacity-60"
        >
          {action}
          <ChevronRight size={13} />
        </button>
      )}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3F7] text-ink-mute">
        <Icon size={24} strokeWidth={1.8} />
      </div>
      <p className="mt-3 text-[13.5px] font-medium text-ink-soft">{title}</p>
      {description && (
        <p className="mt-1 max-w-[240px] text-[12px] leading-relaxed text-ink-mute">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className = '',
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'danger' | 'soft'
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
}) {
  const styles: Record<string, string> = {
    primary: 'bg-ink text-white shadow-[0_8px_20px_-10px_rgba(15,23,42,0.7)]',
    soft: 'bg-[#F1F3F7] text-ink-soft',
    ghost: 'bg-transparent text-ink-soft',
    danger: 'bg-expense/10 text-expense',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-[13.5px] font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function FieldRow({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/70 py-3 last:border-0">
      <div className="shrink-0">
        <span className="text-[13px] text-ink-soft">{label}</span>
        {hint && <p className="mt-0.5 text-[11px] text-ink-mute">{hint}</p>}
      </div>
      <div className="min-w-0 flex-1 text-right">{children}</div>
    </div>
  )
}

export function TextInput({
  value,
  onChange,
  placeholder,
  className = '',
  autoFocus,
  maxLength,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
  maxLength?: number
}) {
  return (
    <input
      value={value}
      autoFocus={autoFocus}
      maxLength={maxLength}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full rounded-xl border border-line bg-canvas/60 px-3 py-2 text-[13.5px] text-ink outline-none transition placeholder:text-ink-mute/80 focus:border-ink/25 focus:bg-white ${className}`}
    />
  )
}
