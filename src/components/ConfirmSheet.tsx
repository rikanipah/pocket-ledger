import type { ReactNode } from 'react'
import { Sheet } from './Sheet'
import { Button } from './ui'

export function ConfirmSheet({
  open,
  title,
  description,
  confirmText = '确认',
  cancelText = '取消',
  tone = 'danger',
  onConfirm,
  onClose,
  extra,
}: {
  open: boolean
  title: string
  description?: ReactNode
  confirmText?: string
  cancelText?: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onClose: () => void
  extra?: ReactNode
}) {
  return (
    <Sheet open={open} onClose={onClose} hideClose>
      <div className="pt-2 pb-1 text-center">
        <h2 className="text-[15.5px] font-semibold text-ink">{title}</h2>
        {description && (
          <div className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">{description}</div>
        )}
        {extra && <div className="mt-3">{extra}</div>}
      </div>
      <div className="mt-4 flex gap-2">
        <Button variant="soft" onClick={onClose} className="flex-1">
          {cancelText}
        </Button>
        <Button
          onClick={() => {
            onConfirm()
            onClose()
          }}
          className={`flex-1 ${tone === 'danger' ? '!bg-expense' : ''}`}
        >
          {confirmText}
        </Button>
      </div>
    </Sheet>
  )
}
