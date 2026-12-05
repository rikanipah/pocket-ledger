import { useMemo } from 'react'
import type { TrendPoint } from '../lib/calc'
import { formatAmount, toYuan } from '../lib/money'

export interface Slice {
  name: string
  value: number
  color: string
}

function compactYuan(cents: number): string {
  const yuan = toYuan(cents)
  if (yuan >= 10000) return `${(yuan / 10000).toFixed(1).replace(/\.0$/, '')}万`
  if (Number.isInteger(yuan)) return String(yuan)
  if (yuan < 1) return yuan.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')
  return yuan.toFixed(yuan >= 100 ? 0 : 1).replace(/\.0$/, '')
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
  size = 168,
  thickness = 13,
}: {
  data: Slice[]
  centerLabel: string
  centerValue: string
  size?: number
  thickness?: number
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const radius = 42
  const circumference = 2 * Math.PI * radius

  const ratios = data.map((item) => (total > 0 ? item.value / total : 0))
  const arcs = data.map((item, index) => {
    const length = ratios[index] * circumference
    const gap = data.length > 1 && length > 3 ? 1.6 : 0
    const drawn = Math.max(length - gap, 0)
    const before = ratios.slice(0, index).reduce((sum, r) => sum + r, 0)
    return {
      key: item.name,
      color: item.color,
      dash: `${drawn} ${circumference - drawn}`,
      offset: -before * circumference,
    }
  })

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#F1F3F7"
          strokeWidth={thickness}
        />
        {total > 0 &&
          arcs.map((arc) => (
            <circle
              key={arc.key}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={thickness}
              strokeDasharray={arc.dash}
              strokeDashoffset={arc.offset}
              strokeLinecap="butt"
            />
          ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] text-ink-mute">{centerLabel}</span>
        <span className="mt-0.5 max-w-[76%] truncate text-[15px] font-semibold tabular-nums text-ink">
          {centerValue}
        </span>
      </div>
    </div>
  )
}

export function BarChart({
  data,
  color,
  accentColor,
  height = 136,
  selectedKey,
  onSelect,
}: {
  data: TrendPoint[]
  color: string
  accentColor: string
  height?: number
  selectedKey?: string | null
  onSelect?: (point: TrendPoint) => void
}) {
  const max = useMemo(() => Math.max(...data.map((d) => d.value), 1), [data])
  const dense = data.length > 10

  return (
    <div>
      <div className="relative flex items-end pt-5" style={{ height }}>
        <div className="pointer-events-none absolute inset-x-0 top-5 border-t border-dashed border-line/80" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-line" />
        <div className={`flex h-full w-full items-end ${dense ? 'gap-1' : 'gap-2'} px-0.5`}>
          {data.map((point) => {
            const ratio = point.value / max
            const isActive = selectedKey ? selectedKey === point.key : point.isToday
            const barHeightPct = point.value > 0 ? Math.max(ratio * 100, 8) : 2
            return (
              <button
                key={point.key}
                type="button"
                onClick={() => onSelect?.(point)}
                className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                title={`${point.dateLabel} ¥${formatAmount(point.value)}`}
              >
                {point.value > 0 && (
                  <span
                    className={`mb-1 max-w-full truncate tabular-nums leading-none ${
                      dense ? 'text-[8.5px]' : 'text-[10px]'
                    } ${isActive ? 'font-semibold text-ink' : 'font-medium text-ink-soft'}`}
                  >
                    {compactYuan(point.value)}
                  </span>
                )}
                <div
                  className={`w-full transition-all duration-300 ${
                    dense ? 'max-w-[14px] rounded-t-[4px]' : 'max-w-[26px] rounded-t-[6px]'
                  }`}
                  style={{
                    height: `${barHeightPct}%`,
                    backgroundColor:
                      point.value > 0 ? (isActive ? accentColor : color) : '#EDEFF4',
                  }}
                />
              </button>
            )
          })}
        </div>
      </div>

      <div className={`mt-2 flex ${dense ? 'gap-1' : 'gap-2'} px-0.5`}>
        {data.map((point) => {
          const isActive = selectedKey ? selectedKey === point.key : point.isToday
          return (
            <button
              key={point.key}
              type="button"
              onClick={() => onSelect?.(point)}
              className="min-w-0 flex-1 text-center"
            >
              <span
                className={`block truncate tabular-nums ${
                  dense ? 'text-[9.5px]' : 'text-[10.5px]'
                } ${isActive ? 'font-semibold text-ink' : 'text-ink-mute'}`}
              >
                {point.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function RankBar({
  name,
  value,
  share,
  color,
  max,
}: {
  name: string
  value: string
  share: number
  color: string
  max: number
}) {
  const width = max > 0 ? Math.max((share / max) * 100, 3) : 0
  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[12.5px] text-ink-soft">{name}</span>
        <span className="shrink-0 text-[12px] font-medium tabular-nums text-ink">
          ¥{value}
          <span className="ml-1.5 text-[10.5px] font-normal text-ink-mute">
            {(share * 100).toFixed(1)}%
          </span>
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#F1F3F7]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${width}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}
