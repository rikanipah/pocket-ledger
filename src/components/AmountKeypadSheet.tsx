import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Delete } from 'lucide-react'
import type { CategoryType } from '../types/ledger'
import { parseYuanToCents, pressKey } from '../lib/money'
import { toast } from '../lib/toast'
import { Sheet } from './Sheet'
import { Button } from './ui'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'] as const

function groupInt(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function displayAmount(raw: string): string {
  if (!raw) return '0.00'
  const [intPart, decPart] = raw.split('.')
  const head = groupInt(intPart === '' ? '0' : intPart)
  if (decPart === undefined) return head
  return `${head}.${decPart}`
}

export function AmountKeypadSheet({
  open,
  type,
  value,
  onClose,
  onConfirm,
}: {
  open: boolean
  type: CategoryType

  value: string
  onClose: () => void
  onConfirm: (nextValue: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const [prevSync, setPrevSync] = useState({ open, value })

  if (open && (!prevSync.open || prevSync.value !== value)) {
    setPrevSync({ open, value })
    setDraft(value)
  } else if (prevSync.open !== open || prevSync.value !== value) {
    setPrevSync({ open, value })
  }

  const draftRef = useRef(draft)
  useEffect(() => {
    draftRef.current = draft
  }, [draft])

  const handleConfirm = useCallback(() => {
    const current = draftRef.current
    const cents = parseYuanToCents(current)
    if (cents === null || cents <= 0) {
      toast('请输入有效金额')
      return
    }
    onConfirm(current)
    onClose()
  }, [onConfirm, onClose])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key >= '0' && e.key <= '9') || e.key === '.') {
        e.preventDefault()
        setDraft((prev) => pressKey(prev, e.key))
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        setDraft((prev) => pressKey(prev, 'back'))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        handleConfirm()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, handleConfirm])

  const accent = type === 'expense' ? '#F43F5E' : '#10B981'
  const shown = displayAmount(draft)
  const amountSize =
    shown.length > 16
      ? 'text-[19px]'
      : shown.length > 13
        ? 'text-[24px]'
        : shown.length > 10
          ? 'text-[30px]'
          : 'text-[40px]'

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={type === 'expense' ? '输入支出金额' : '输入收入金额'}
      footer={
        <Button onClick={handleConfirm} className="w-full">
          <Check size={16} />
          确定
        </Button>
      }
    >
      <div className="flex items-baseline justify-center gap-1 py-4">
        <span className="text-[20px] font-semibold" style={{ color: accent }}>
          ¥
        </span>
        <span
          className={`${amountSize} font-bold tracking-tight tabular-nums ${
            draft ? 'text-ink' : 'text-ink-mute/50'
          }`}
        >
          {shown}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((key) => {
          const isBack = key === 'back'
          return (
            <button
              key={key}
              type="button"
              aria-label={isBack ? '删除' : key}
              onPointerDown={(e) => {
                e.preventDefault()
                setDraft((prev) => pressKey(prev, key))
              }}
              className="flex h-12 select-none touch-manipulation items-center justify-center rounded-2xl bg-canvas text-[18px] font-semibold tabular-nums text-ink active:bg-line"
            >
              {isBack ? <Delete size={19} className="text-ink-soft" /> : key}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
