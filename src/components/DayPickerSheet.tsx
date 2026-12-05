import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { dayKey, daysInMonth, monthKey, monthLabel, shiftMonth } from '../lib/date'
import { Sheet } from './Sheet'
import { Button } from './ui'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

export interface DateRange {

  start: string

  end: string
}

type PickerMode = 'day' | 'month' | 'year'

function shortDate(key: string): string {
  return `${Number(key.slice(5, 7))}月${Number(key.slice(8, 10))}日`
}

export function DayPickerSheet({
  open,
  value,
  onClose,
  onChange,
}: {
  open: boolean
  value: DateRange | null
  onClose: () => void
  onChange: (range: DateRange | null) => void
}) {
  const [todayKey] = useState(() => dayKey(new Date()))
  const [viewMonth, setViewMonth] = useState(() =>
    value ? value.start.slice(0, 7) : monthKey(new Date()),
  )
  const [mode, setMode] = useState<PickerMode>('day')
  const [yearPageStart, setYearPageStart] = useState(
    () => Math.floor(Number((value ? value.start : dayKey(new Date())).slice(0, 4)) / 12) * 12,
  )
  const [draftStart, setDraftStart] = useState<string | null>(() => value?.start ?? null)
  const [draftEnd, setDraftEnd] = useState<string | null>(() => value?.end ?? null)
  const [prevSync, setPrevSync] = useState({ open, value })

  if (open && (!prevSync.open || prevSync.value !== value)) {
    const nextMonth = value ? value.start.slice(0, 7) : todayKey.slice(0, 7)
    setPrevSync({ open, value })
    setViewMonth(nextMonth)
    setMode('day')
    setYearPageStart(Math.floor(Number(nextMonth.slice(0, 4)) / 12) * 12)
    setDraftStart(value?.start ?? null)
    setDraftEnd(value?.end ?? null)
  } else if (prevSync.open !== open || prevSync.value !== value) {
    setPrevSync({ open, value })
  }

  const viewYear = Number(viewMonth.slice(0, 4))
  const viewMon = Number(viewMonth.slice(5, 7))

  const cells = useMemo(() => {
    const [y, m] = viewMonth.split('-').map(Number)
    const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7
    const total = daysInMonth(viewMonth)
    const list: (number | null)[] = Array.from({ length: offset }, () => null)
    for (let i = 1; i <= total; i++) list.push(i)
    while (list.length < 42) list.push(null)
    return list
  }, [viewMonth])

  const pickDay = (key: string) => {
    if (draftStart && draftEnd && draftStart !== draftEnd) {
      if (key === draftStart) {
        setDraftStart(draftEnd)
        setDraftEnd(draftEnd)
        return
      }
      if (key === draftEnd) {
        setDraftEnd(draftStart)
        return
      }
      setDraftStart(key)
      setDraftEnd(key)
      return
    }
    if (draftStart === key && draftEnd === key) {
      setDraftStart(null)
      setDraftEnd(null)
      return
    }
    if (!draftStart) {
      setDraftStart(key)
      setDraftEnd(key)
      return
    }
    if (key < draftStart) {
      setDraftEnd(draftStart)
      setDraftStart(key)
    } else {
      setDraftEnd(key)
    }
  }

  const apply = () => {
    if (!draftStart) {
      onChange(null)
    } else {
      onChange({ start: draftStart, end: draftEnd ?? draftStart })
    }
    onClose()
  }

  const stepPrev = () => {
    if (mode === 'day') setViewMonth(shiftMonth(viewMonth, -1))
    else if (mode === 'month') setViewMonth(`${viewYear - 1}-${String(viewMon).padStart(2, '0')}`)
    else setYearPageStart((s) => s - 12)
  }

  const stepNext = () => {
    if (mode === 'day') setViewMonth(shiftMonth(viewMonth, 1))
    else if (mode === 'month') setViewMonth(`${viewYear + 1}-${String(viewMon).padStart(2, '0')}`)
    else setYearPageStart((s) => s + 12)
  }

  const headerTitle =
    mode === 'day'
      ? monthLabel(viewMonth)
      : mode === 'month'
        ? `${viewYear}年`
        : `${yearPageStart} - ${yearPageStart + 11}`

  const onHeaderTitleClick = () => {
    if (mode === 'day') setMode('month')
    else if (mode === 'month') {
      setYearPageStart(Math.floor(viewYear / 12) * 12)
      setMode('year')
    } else {
      setMode('day')
    }
  }

  const rangeSummary = draftStart
    ? draftEnd && draftEnd !== draftStart
      ? `${shortDate(draftStart)} – ${shortDate(draftEnd)}`
      : shortDate(draftStart)
    : '未选择日期'

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="选择日期"
      footer={
        <div className="flex gap-2">
          <Button
            variant="soft"
            onClick={() => {
              onChange(null)
              onClose()
            }}
            className="flex-1"
          >
            <RotateCcw size={14} />
            清除
          </Button>
          <Button
            variant="soft"
            onClick={() => {
              onChange({ start: todayKey, end: todayKey })
              onClose()
            }}
            className="flex-1"
          >
            今天
          </Button>
          <Button onClick={apply} className="flex-1">
            <Check size={14} />
            确定
          </Button>
        </div>
      }
    >

      <div className="mb-2.5 flex items-center justify-between rounded-xl bg-canvas/70 px-3 py-2 text-[12px]">
        <span className="text-ink-mute">已选范围</span>
        <span className="font-medium tabular-nums text-ink">{rangeSummary}</span>
      </div>

      <div className="flex items-center justify-between rounded-2xl bg-canvas/70 px-2 py-1.5">
        <button
          type="button"
          aria-label="上一页"
          onClick={stepPrev}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition active:bg-white"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={onHeaderTitleClick}
          className="rounded-lg px-3 py-1 text-[13.5px] font-semibold tabular-nums text-ink transition active:bg-white"
        >
          {headerTitle}
        </button>
        <button
          type="button"
          aria-label="下一页"
          onClick={stepNext}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition active:bg-white"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="mt-2 h-[268px]">
        {mode === 'day' && (
          <div className="grid grid-cols-7 gap-y-1">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1 text-center text-[10px] text-ink-mute">
                {w}
              </span>
            ))}
            {cells.map((day, index) => {
              if (day === null) {
                return <span key={`e-${index}`} className="flex h-9 items-center justify-center" />
              }
              const key = `${viewMonth}-${String(day).padStart(2, '0')}`
              const isStart = draftStart === key
              const isEnd = (draftEnd ?? draftStart) === key
              const isEdge = isStart || isEnd
              const inRange = Boolean(
                draftStart && draftEnd && key > draftStart && key < draftEnd,
              )
              const isToday = key === todayKey
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => pickDay(key)}
                  className={`flex items-center justify-center py-0.5 ${
                    inRange ? 'bg-ink/[0.08]' : ''
                  } ${
                    isStart && draftEnd && draftEnd !== draftStart
                      ? 'rounded-l-full bg-ink/[0.08]'
                      : ''
                  } ${
                    isEnd && draftStart && draftEnd !== draftStart
                      ? 'rounded-r-full bg-ink/[0.08]'
                      : ''
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[12.5px] tabular-nums transition ${
                      isEdge
                        ? 'bg-ink font-semibold text-white'
                        : isToday
                          ? 'bg-canvas font-medium text-ink shadow-[0_0_0_1px_#E2E6EE]'
                          : 'text-ink-soft active:bg-canvas'
                    }`}
                  >
                    {day}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {mode === 'month' && (
          <div className="grid h-full grid-cols-3 content-center gap-2.5 py-2">
            {Array.from({ length: 12 }, (_, i) => {
              const m = i + 1
              const active = m === viewMon
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setViewMonth(`${viewYear}-${String(m).padStart(2, '0')}`)
                    setMode('day')
                  }}
                  className={`flex h-12 items-center justify-center rounded-xl text-[13.5px] tabular-nums transition active:scale-95 ${
                    active ? 'bg-ink font-semibold text-white' : 'bg-canvas/70 text-ink-soft'
                  }`}
                >
                  {m}月
                </button>
              )
            })}
          </div>
        )}

        {mode === 'year' && (
          <div className="grid h-full grid-cols-3 content-center gap-2.5 py-2">
            {Array.from({ length: 12 }, (_, i) => {
              const y = yearPageStart + i
              const active = y === viewYear
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setViewMonth(`${y}-${String(viewMon).padStart(2, '0')}`)
                    setMode('month')
                  }}
                  className={`flex h-12 items-center justify-center rounded-xl text-[13.5px] tabular-nums transition active:scale-95 ${
                    active ? 'bg-ink font-semibold text-white' : 'bg-canvas/70 text-ink-soft'
                  }`}
                >
                  {y}年
                </button>
              )
            })}
          </div>
        )}
      </div>
    </Sheet>
  )
}
