import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useOverlayRoot } from './overlayContext'
import { useBackHandler } from '../lib/backStack'

interface SubPageProps {
  open: boolean
  onBack: () => void
  title: string
  children: ReactNode

  footer?: ReactNode

  right?: ReactNode

  zIndexClass?: string

  disableEsc?: boolean
}

export function SubPage({
  open,
  onBack,
  title,
  children,
  footer,
  right,
  zIndexClass = 'z-10',
  disableEsc = false,
}: SubPageProps) {
  const root = useOverlayRoot()

  useBackHandler(open, onBack)

  useEffect(() => {
    if (!open || disableEsc) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, disableEsc, onBack])

  if (!root || !open) return null

  return createPortal(
    <div
      className={`pointer-events-auto absolute inset-0 ${zIndexClass} flex flex-col bg-canvas`}
    >
      <header
        className="flex shrink-0 items-center justify-between gap-2 px-3 pt-4 pb-2.5"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}
      >
        <button
          type="button"
          aria-label="返回"
          onClick={onBack}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink transition active:bg-white"
        >
          <ChevronLeft size={20} strokeWidth={2.2} />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-center text-[16px] font-semibold tracking-tight text-ink">
          {title}
        </h2>
        <div className="flex h-9 w-9 shrink-0 items-center justify-end">{right}</div>
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-6">
        {children}
      </div>

      {footer && (
        <div
          className="shrink-0 border-t border-line/80 bg-white px-5 py-3"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
        >
          {footer}
        </div>
      )}
    </div>,
    root,
  )
}
