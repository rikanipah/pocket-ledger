import { useMemo, useState } from 'react'
import { CalendarRange, ChevronLeft, ChevronRight, MoreHorizontal, PieChart } from 'lucide-react'
import { useLedger } from '../store/useLedgerStore'
import {
  categoryTotals,
  filterByMonth,
  rangeDailySeries,
  totals,
  walletTotals,
  type TrendRange,
} from '../lib/calc'
import { formatAmount } from '../lib/money'
import { currentMonthKey, dayKeyOfISO, monthLabel, shiftMonth } from '../lib/date'
import { resolveIcon } from '../lib/icons'
import { withAlpha } from '../lib/color'
import { EmptyState, PageHeader, Segmented } from '../components/ui'
import { Sheet } from '../components/Sheet'
import { BarChart, DonutChart, RankBar } from '../components/Charts'
import { MonthPickerSheet } from '../components/MonthPickerSheet'
import { DayPickerSheet, type DateRange } from '../components/DayPickerSheet'
import type { Slice } from '../components/Charts'

type View = 'expense' | 'income'

const RANGE_TITLE: Record<TrendRange, string> = {
  week: '本周',
  '7d': '最近7日',
  '15d': '最近15天',
}

function formatRangeShort(range: DateRange): string {
  const sM = Number(range.start.slice(5, 7))
  const sD = Number(range.start.slice(8, 10))
  if (range.start === range.end) return `${sM}月${sD}日`
  const eM = Number(range.end.slice(5, 7))
  const eD = Number(range.end.slice(8, 10))
  return `${sM}/${sD}-${eM}/${eD}`
}

export function StatsPage() {
  const { transactions, categories, wallets } = useLedger()
  const [month, setMonth] = useState(currentMonthKey())
  const [dayRange, setDayRange] = useState<DateRange | null>(null)
  const [view, setView] = useState<View>('expense')
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const [dayPickerOpen, setDayPickerOpen] = useState(false)

  const [trendType, setTrendType] = useState<View>('expense')
  const [trendRange, setTrendRange] = useState<TrendRange>('7d')
  const [trendSettingOpen, setTrendSettingOpen] = useState(false)
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)
  const [anchorDate] = useState(() => new Date())

  const periodTx = useMemo(() => {
    if (dayRange) {
      return transactions.filter((tx) => {
        const d = dayKeyOfISO(tx.timestamp)
        return d >= dayRange.start && d <= dayRange.end
      })
    }
    return filterByMonth(transactions, month)
  }, [transactions, month, dayRange])

  const summary = useMemo(() => totals(periodTx), [periodTx])
  const catData = useMemo(
    () => categoryTotals(periodTx, view, categories),
    [periodTx, view, categories],
  )
  const trendData = useMemo(
    () => rangeDailySeries(transactions, trendType, trendRange, anchorDate),
    [transactions, trendType, trendRange, anchorDate],
  )
  const trendTotal = useMemo(
    () => trendData.reduce((sum, d) => sum + d.value, 0),
    [trendData],
  )
  const selectedDay = useMemo(
    () => (selectedDayKey ? trendData.find((d) => d.key === selectedDayKey) : undefined),
    [trendData, selectedDayKey],
  )

  const walletData = useMemo(
    () => walletTotals(periodTx, view, wallets),
    [periodTx, view, wallets],
  )

  const viewTotal = view === 'expense' ? summary.expense : summary.income
  const slices: Slice[] = useMemo(() => {
    const top = catData.slice(0, 6).map((item) => ({
      name: item.name,
      value: item.total,
      color: item.color,
    }))
    const rest = catData.slice(6)
    if (rest.length > 0) {
      top.push({
        name: '其他',
        value: rest.reduce((sum, item) => sum + item.total, 0),
        color: '#CBD5E1',
      })
    }
    return top
  }, [catData])

  const empty = viewTotal === 0 && catData.length === 0
  const trendTitle = `${RANGE_TITLE[trendRange]}${trendType === 'expense' ? '支出' : '收入'}`
  const periodLabel = dayRange ? formatRangeShort(dayRange) : monthLabel(month)
  const periodPrefix = dayRange ? '区间' : '本月'

  return (
    <div className="pb-4">
      <PageHeader
        title="统计"
        right={
          <span className="text-[12.5px] font-medium tabular-nums text-ink-mute">
            {periodLabel}
          </span>
        }
      />

      <div className="flex items-center gap-2 px-5">
        <div className="flex flex-1 items-center rounded-full border border-line bg-white px-1 py-1">
          <button
            type="button"
            aria-label="上个月"
            onClick={() => {
              setDayRange(null)
              setMonth(shiftMonth(month, -1))
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition active:bg-canvas"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setMonthPickerOpen(true)}
            className="flex flex-1 items-center justify-center text-center text-[13px] font-medium tabular-nums text-ink"
          >
            {monthLabel(month)}
          </button>
          <button
            type="button"
            aria-label="下个月"
            onClick={() => {
              setDayRange(null)
              setMonth(shiftMonth(month, 1))
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition active:bg-canvas"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDayPickerOpen(true)}
          className={`flex shrink-0 items-center gap-1 rounded-full border px-3 py-2 text-[11.5px] font-medium tabular-nums transition active:scale-95 ${
            dayRange
              ? 'border-ink bg-ink text-white'
              : 'border-line bg-white text-ink-soft'
          }`}
        >
          <CalendarRange size={13} />
          {dayRange ? formatRangeShort(dayRange) : '日期范围'}
        </button>
      </div>

      <div className="mx-5 mt-3 rounded-2xl border border-white bg-white px-4 py-3.5 shadow-[0_2px_10px_-8px_rgba(15,23,42,0.25)]">
        <div className="flex items-stretch">
          <div className="min-w-0 flex-1 pr-2">
            <p className="text-[10.5px] text-ink-mute">{periodPrefix}支出</p>
            <p className="mt-1 truncate text-[16px] font-semibold tabular-nums text-expense">
              ¥{formatAmount(summary.expense)}
            </p>
          </div>
          <div className="mx-1 w-px bg-line" />
          <div className="min-w-0 flex-1 px-2">
            <p className="text-[10.5px] text-ink-mute">{periodPrefix}收入</p>
            <p className="mt-1 truncate text-[16px] font-semibold tabular-nums text-income">
              ¥{formatAmount(summary.income)}
            </p>
          </div>
          <div className="mx-1 w-px bg-line" />
          <div className="min-w-0 flex-1 pl-2">
            <p className="text-[10.5px] text-ink-mute">{periodPrefix}结余</p>
            <p
              className="mt-1 truncate text-[16px] font-semibold tabular-nums"
              style={{ color: summary.net < 0 ? '#F43F5E' : '#0F172A' }}
            >
              {summary.net < 0 ? '-' : ''}¥{formatAmount(Math.abs(summary.net))}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 px-5">
        <Segmented
          value={view}
          onChange={setView}
          activeColor={view === 'expense' ? '#F43F5E' : '#10B981'}
          options={[
            { value: 'expense', label: '支出分析' },
            { value: 'income', label: '收入分析' },
          ]}
        />
      </div>

      <div className="mx-5 mt-3 rounded-2xl border border-white bg-white p-4 shadow-[0_2px_10px_-8px_rgba(15,23,42,0.25)]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-[13.5px] font-semibold text-ink">{trendTitle}</h2>
              <span className="text-[12px] font-medium tabular-nums text-ink-soft">
                总计：¥{formatAmount(trendTotal)}
              </span>
            </div>
            {selectedDay && (
              <p className="mt-0.5 text-[11px] tabular-nums text-ink-mute">
                {selectedDay.dateLabel} · ¥{formatAmount(selectedDay.value)}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="图表设置"
            onClick={() => setTrendSettingOpen(true)}
            className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
          >
            <MoreHorizontal size={16} />
          </button>
        </div>
        <div className="mt-2">
          <BarChart
            data={trendData}
            color={trendType === 'expense' ? '#FDA4AF' : '#6EE7B7'}
            accentColor={trendType === 'expense' ? '#F43F5E' : '#10B981'}
            selectedKey={selectedDayKey}
            onSelect={(pt) =>
              setSelectedDayKey((prev) => (prev === pt.key ? null : pt.key))
            }
          />
        </div>
      </div>

      {empty ? (
        <EmptyState
          icon={PieChart}
          title={`${periodPrefix}还没有${view === 'expense' ? '支出' : '收入'}数据`}
          description="记几笔账，这里就会出现分类占比与钱包分布"
        />
      ) : (
        <>

          <div className="mx-5 mt-3 rounded-2xl border border-white bg-white p-4 shadow-[0_2px_10px_-8px_rgba(15,23,42,0.25)]">
            <h2 className="text-[13px] font-semibold text-ink-soft">分类占比</h2>
            <div className="mt-3 flex justify-center">
              <DonutChart
                data={slices}
                centerLabel={view === 'expense' ? '总支出' : '总收入'}
                centerValue={`¥${formatAmount(viewTotal)}`}
              />
            </div>
            <div className="mt-3 border-t border-line/70 pt-1">
              {catData.map((item) => (
                <div key={item.categoryId}>
                  <RankBar
                    name={item.name}
                    value={formatAmount(item.total)}
                    share={item.share}
                    color={item.color}
                    max={catData[0]?.share ?? 1}
                  />
                  {item.children.length > 0 && (
                    <div className="mb-1 space-y-1 pl-1">
                      {item.children.map((child) => (
                        <div
                          key={child.categoryId}
                          className="flex items-center justify-between gap-2 pl-2"
                        >
                          <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink-mute">
                            <span className="h-[3px] w-3 shrink-0 rounded-full bg-line" />
                            <span className="truncate">{child.name}</span>
                          </span>
                          <span className="shrink-0 text-[11px] tabular-nums text-ink-soft">
                            ¥{formatAmount(child.total)}
                            <span className="ml-1 text-[10px] text-ink-mute">
                              {(child.share * 100).toFixed(0)}%
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mx-5 mt-3 rounded-2xl border border-white bg-white p-4 shadow-[0_2px_10px_-8px_rgba(15,23,42,0.25)]">
            <h2 className="text-[13px] font-semibold text-ink-soft">
              {view === 'expense' ? '各钱包支出分布' : '各钱包收入分布'}
            </h2>
            {walletData.length === 0 ? (
              <p className="py-4 text-center text-[12px] text-ink-mute">{periodPrefix}暂无记录</p>
            ) : (
              <div className="mt-2 space-y-2">
                {walletData.map((item) => {
                  const Icon = resolveIcon(item.icon)
                  return (
                    <div
                      key={item.walletId}
                      className="flex items-center gap-2.5 rounded-xl bg-canvas/60 px-3 py-2.5"
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px]"
                        style={{
                          backgroundColor: withAlpha(item.color, 0.14),
                          color: item.color,
                        }}
                      >
                        <Icon size={14} strokeWidth={2.2} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[12.5px] text-ink-soft">
                            {item.name}
                          </span>
                          <span className="shrink-0 text-[12.5px] font-medium tabular-nums text-ink">
                            ¥{formatAmount(item.total)}
                          </span>
                        </div>
                        <div className="mt-1 h-1 overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(item.share * 100, 3)}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      </div>
                      <span className="w-9 shrink-0 text-right text-[10.5px] tabular-nums text-ink-mute">
                        {(item.share * 100).toFixed(0)}%
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}

      <MonthPickerSheet
        open={monthPickerOpen}
        value={month}
        onClose={() => setMonthPickerOpen(false)}
        onChange={(next) => {
          setDayRange(null)
          setMonth(next ?? currentMonthKey())
        }}
      />

      <DayPickerSheet
        open={dayPickerOpen}
        value={dayRange}
        onClose={() => setDayPickerOpen(false)}
        onChange={(next) => {
          setDayRange(next)
          if (next) setMonth(next.start.slice(0, 7))
        }}
      />

      <Sheet
        open={trendSettingOpen}
        onClose={() => setTrendSettingOpen(false)}
        title="图表设置"
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 px-1 text-[11.5px] font-medium text-ink-mute">数据类型</p>
            <Segmented
              value={trendType}
              onChange={(next) => {
                setTrendType(next)
                setSelectedDayKey(null)
              }}
              activeColor={trendType === 'expense' ? '#F43F5E' : '#10B981'}
              options={[
                { value: 'expense', label: '支出' },
                { value: 'income', label: '收入' },
              ]}
            />
          </div>

          <div>
            <p className="mb-2 px-1 text-[11.5px] font-medium text-ink-mute">日期范围</p>
            <Segmented
              value={trendRange}
              onChange={(next) => {
                setTrendRange(next)
                setSelectedDayKey(null)
              }}
              options={[
                { value: 'week', label: '本周' },
                { value: '7d', label: '7日' },
                { value: '15d', label: '15天' },
              ]}
            />
          </div>
        </div>
      </Sheet>
    </div>
  )
}
