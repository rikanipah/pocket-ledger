import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react'
import { daysInMonth, dayKey, monthKey, monthLabel, shiftMonth } from '../lib/date'
import { Sheet } from './Sheet'
import { Button } from './ui'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

type PickerMode = 'day' | 'month' | 'year'

export function DateTimePickerSheet({
  open,
  value,
  onClose,
  onChange,
}: {
  open: boolean

  value: string
  onClose: () => void
  onChange: (iso: string) => void
}) {
  const [todayKey] = useState(() => dayKey(new Date()))
  const [viewMonth, setViewMonth] = useState(() => monthKey(new Date(value)))
  const [mode, setMode] = useState<PickerMode>('day')
  const [yearPageStart, setYearPageStart] = useState(
    () => Math.floor(new Date(value).getFullYear() / 12) * 12,
  )
  const [pickedDay, setPickedDay] = useState(() => dayKey(new Date(value)))
  const [hour, setHour] = useState(() => new Date(value).getHours())
  const [minute, setMinute] = useState(() => new Date(value).getMinutes())
  const [prevSync, setPrevSync] = useState({ open, value })

  if (open && (!prevSync.open || prevSync.value !== value)) {
    const d = new Date(value)
    setPrevSync({ open, value })
    setViewMonth(monthKey(d))
    setMode('day')
    setYearPageStart(Math.floor(d.getFullYear() / 12) * 12)
    setPickedDay(dayKey(d))
    setHour(d.getHours())
    setMinute(d.getMinutes())
  } else if (prevSync.open !== open || prevSync.value !== value) {
    setPrevSync({ open, value })
  }

  const viewYear = Number(viewMonth.slice(0, 4))
  const viewMon = Number(viewMonth.slice(5, 7))

  const cells = useMemo(() => {
    const [y, m] = viewMonth.split('-').map(Number)
    const first = new Date(y, m - 1, 1)
    const offset = (first.getDay() + 6) % 7
    const total = daysInMonth(viewMonth)
    const list: (number | null)[] = Array.from({ length: offset }, () => null)
    for (let i = 1; i <= total; i++) list.push(i)
    while (list.length < 42) list.push(null)
    return list
  }, [viewMonth])

  const stepMinute = (delta: number) => {
    const next = minute + delta
    if (next >= 60) {
      setMinute(next - 60)
      setHour((h) => (h + 1) % 24)
    } else if (next < 0) {
      setMinute(next + 60)
      setHour((h) => (h + 23) % 24)
    } else {
      setMinute(next)
    }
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

  const apply = () => {
    const [y, m, d] = pickedDay.split('-').map(Number)
    const dt = new Date(y, m - 1, d, hour, minute, 0, 0)
    onChange(dt.toISOString())
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="选择时间"
      footer={
        <Button onClick={apply} className="w-full">
          <Check size={15} />
          确定
        </Button>
      }
    >

      <div className="mt-1 rounded-2xl bg-canvas/60 p-2.5">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <button
            type="button"
            aria-label="上一页"
            onClick={stepPrev}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition active:bg-white"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={onHeaderTitleClick}
            className="rounded-lg px-2.5 py-0.5 text-[12.5px] font-semibold tabular-nums text-ink transition active:bg-white"
          >
            {headerTitle}
          </button>
          <button
            type="button"
            aria-label="下一页"
            onClick={stepNext}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition active:bg-white"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="h-[236px]">
          {mode === 'day' && (
            <div className="grid grid-cols-7 gap-y-1">
              {WEEKDAYS.map((w) => (
                <span key={w} className="py-1 text-center text-[10px] text-ink-mute">
                  {w}
                </span>
              ))}
              {cells.map((day, index) => {
                if (day === null) {
                  return (
                    <span key={`empty-${index}`} className="flex h-8 items-center justify-center" />
                  )
                }
                const key = `${viewMonth}-${String(day).padStart(2, '0')}`
                const active = key === pickedDay
                const isToday = key === todayKey
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPickedDay(key)}
                    className="flex items-center justify-center py-0.5"
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] tabular-nums transition ${
                        active
                          ? 'bg-ink font-semibold text-white'
                          : isToday
                            ? 'bg-white font-medium text-ink shadow-[0_0_0_1px_#E2E6EE]'
                            : 'text-ink-soft active:bg-white'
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
            <div className="grid h-full grid-cols-3 content-center gap-2 py-1">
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
                    className={`flex h-11 items-center justify-center rounded-xl text-[13px] tabular-nums transition active:scale-95 ${
                      active ? 'bg-ink font-semibold text-white' : 'bg-white text-ink-soft'
                    }`}
                  >
                    {m}月
                  </button>
                )
              })}
            </div>
          )}

          {mode === 'year' && (
            <div className="grid h-full grid-cols-3 content-center gap-2 py-1">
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
                    className={`flex h-11 items-center justify-center rounded-xl text-[13px] tabular-nums transition active:scale-95 ${
                      active ? 'bg-ink font-semibold text-white' : 'bg-white text-ink-soft'
                    }`}
                  >
                    {y}年
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-white px-3 py-2.5">
        <span className="text-[12.5px] text-ink-soft">时间</span>
        <div className="flex items-center gap-1.5">
          <Stepper
            value={hour}
            onChange={(v) => setHour(((v % 24) + 24) % 24)}
            onStep={(delta) => setHour((h) => (h + delta + 24) % 24)}
            label="小时"
          />
          <span className="text-[15px] font-semibold text-ink-mute">:</span>
          <Stepper
            value={minute}
            onChange={(v) => setMinute(((v % 60) + 60) % 60)}
            onStep={(delta) => stepMinute(delta)}
            label="分钟"
            pad
          />
        </div>
      </div>
    </Sheet>
  )
}

function Stepper({
  value,
  onChange,
  onStep,
  label,
  pad,
}: {
  value: number
  onChange: (value: number) => void
  onStep: (delta: number) => void
  label: string
  pad?: boolean
}) {
  const text = pad ? String(value).padStart(2, '0') : String(value)
  return (
    <div className="flex items-center rounded-lg bg-canvas">
      <button
        type="button"
        aria-label={`${label}减少`}
        onClick={() => onStep(-1)}
        className="flex h-7 w-6 items-center justify-center text-ink-mute transition active:scale-90"
      >
        <Minus size={12} />
      </button>
      <input
        value={text}
        onChange={(e) => {
          const next = Number(e.target.value.replace(/\D/g, ''))
          if (Number.isFinite(next)) onChange(next)
        }}
        inputMode="numeric"
        className="w-8 bg-transparent text-center text-[13px] font-semibold tabular-nums text-ink outline-none"
      />
      <button
        type="button"
        aria-label={`${label}增加`}
        onClick={() => onStep(1)}
        className="flex h-7 w-6 items-center justify-center text-ink-mute transition active:scale-90"
      >
        <Plus size={12} />
      </button>
    </div>
  )
}
