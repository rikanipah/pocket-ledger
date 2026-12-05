import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useOverlayRoot } from './overlayContext'
import { useBackHandler } from '../lib/backStack'

interface SheetProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  children: ReactNode

  footer?: ReactNode

  hideClose?: boolean

  fullHeight?: boolean
}

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  hideClose,
  fullHeight,
}: SheetProps) {
  const root = useOverlayRoot()

  useBackHandler(open, onClose)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!root || !open) return null

  return createPortal(
    <div className="pointer-events-auto absolute inset-0 z-50">
      <button
        type="button"
        aria-label="关闭"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40"
      />
      <div
        className={`absolute inset-x-0 bottom-0 flex flex-col rounded-t-[26px] bg-white shadow-[0_-10px_40px_rgba(15,23,42,0.18)] ${
          fullHeight ? 'h-[92%]' : 'max-h-[94%]'
        }`}
      >
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="h-1 w-9 rounded-full bg-line" />
        </div>
        {(title || !hideClose) && (
          <div className="flex items-start justify-between gap-3 px-5 pt-1 pb-2">
            <div className="min-w-0">
              {title && (
                <h2 className="truncate text-[15px] font-semibold text-ink">{title}</h2>
              )}
              {subtitle && (
                <p className="mt-0.5 truncate text-[12px] text-ink-mute">{subtitle}</p>
              )}
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                className="-mr-1.5 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-mute transition active:scale-95 hover:bg-canvas"
              >
                <X size={17} />
              </button>
            )}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          {children}
        </div>
        {footer && (
          <div
            className="border-t border-line/80 bg-white px-5 pt-3"
            style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    root,
  )
}
