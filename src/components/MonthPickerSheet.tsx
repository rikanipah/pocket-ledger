import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { currentMonthKey } from '../lib/date'
import { Sheet } from './Sheet'

export function MonthPickerSheet({
  open,
  value,
  onClose,
  onChange,
}: {
  open: boolean

  value: string | null
  onClose: () => void
  onChange: (month: string | null) => void
}) {
  const [year, setYear] = useState(() =>
    Number((value ?? currentMonthKey()).slice(0, 4)),
  )
  const [pickingYear, setPickingYear] = useState(false)
  const [yearPageStart, setYearPageStart] = useState(
    () => Math.floor(Number((value ?? currentMonthKey()).slice(0, 4)) / 12) * 12,
  )
  const [prevSync, setPrevSync] = useState({ open, value })

  if (open && (!prevSync.open || prevSync.value !== value)) {
    const nextYear = Number((value ?? currentMonthKey()).slice(0, 4))
    setPrevSync({ open, value })
    setYear(nextYear)
    setPickingYear(false)
    setYearPageStart(Math.floor(nextYear / 12) * 12)
  } else if (prevSync.open !== open || prevSync.value !== value) {
    setPrevSync({ open, value })
  }

  const now = currentMonthKey()

  const pick = (month: string) => {
    onChange(month)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="选择月份">
      <div className="flex items-center justify-between rounded-2xl bg-canvas/70 px-2 py-1.5">
        <button
          type="button"
          aria-label="上一页"
          onClick={() =>
            pickingYear ? setYearPageStart((s) => s - 12) : setYear((y) => y - 1)
          }
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition active:bg-white"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => {
            if (!pickingYear) setYearPageStart(Math.floor(year / 12) * 12)
            setPickingYear((v) => !v)
          }}
          className="rounded-lg px-3 py-1 text-[14px] font-semibold tabular-nums text-ink transition active:bg-white"
        >
          {pickingYear ? `${yearPageStart} - ${yearPageStart + 11}` : `${year}年`}
        </button>
        <button
          type="button"
          aria-label="下一页"
          onClick={() =>
            pickingYear ? setYearPageStart((s) => s + 12) : setYear((y) => y + 1)
          }
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition active:bg-white"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {pickingYear ? (
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => {
            const y = yearPageStart + i
            const active = y === year
            return (
              <button
                key={y}
                type="button"
                onClick={() => {
                  setYear(y)
                  setPickingYear(false)
                }}
                className={`flex h-11 items-center justify-center rounded-xl text-[13px] tabular-nums transition active:scale-95 ${
                  active ? 'bg-ink font-semibold text-white' : 'bg-canvas/70 text-ink-soft'
                }`}
              >
                {y}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => {
            const key = `${year}-${String(i + 1).padStart(2, '0')}`
            const active = value === key
            const isNow = key === now
            return (
              <button
                key={key}
                type="button"
                onClick={() => pick(key)}
                className={`relative flex h-11 items-center justify-center rounded-xl text-[13px] tabular-nums transition active:scale-95 ${
                  active
                    ? 'bg-ink font-semibold text-white'
                    : isNow
                      ? 'bg-white font-medium text-ink shadow-[0_0_0_1px_#E2E6EE]'
                      : 'bg-canvas/70 text-ink-soft'
                }`}
              >
                {i + 1}月
                {isNow && !active && (
                  <span className="absolute top-1.5 right-1.5 h-1 w-1 rounded-full bg-income" />
                )}
              </button>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}
