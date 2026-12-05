import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Search, SearchX, X } from 'lucide-react'
import type { Transaction } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { filterByMonth, totals, walletNetChange } from '../lib/calc'
import { formatAmount } from '../lib/money'
import { currentMonthKey, dayKeyOfISO, monthLabel, shiftMonth } from '../lib/date'
import { EmptyState, PageHeader, Segmented } from '../components/ui'
import { TransactionList } from '../components/TransactionList'
import { AssetsCard } from '../components/WalletCards'
import { MonthPickerSheet } from '../components/MonthPickerSheet'
import { WalletFilterSheet } from '../components/WalletFilterSheet'
import { CategoryFilterSheet } from '../components/CategoryFilterSheet'
import { DayPickerSheet, type DateRange } from '../components/DayPickerSheet'
import { TxDetailSheet } from '../components/TxDetailSheet'
import { TxEditor } from '../components/TxEditor'

type TypeFilter = 'all' | 'expense' | 'income' | 'transfer'

function formatRangeButton(range: DateRange | null): string {
  if (!range) return '全部日期'
  const sM = Number(range.start.slice(5, 7))
  const sD = Number(range.start.slice(8, 10))
  if (range.start === range.end) return `${sM}月${sD}日`
  const eM = Number(range.end.slice(5, 7))
  const eD = Number(range.end.slice(8, 10))
  return `${sM}/${sD}-${eM}/${eD}`
}

export function LedgerPage({
  walletFilter,
  setWalletFilter,
}: {
  walletFilter?: string
  setWalletFilter: (id: string | undefined) => void
}) {
  const { wallets, transactions, categoryById } = useLedger()
  const [month, setMonth] = useState<string>(currentMonthKey())
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [keyword, setKeyword] = useState('')
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const [walletPickerOpen, setWalletPickerOpen] = useState(false)
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<string[]>([])
  const [dayRange, setDayRange] = useState<DateRange | null>(null)
  const [dayPickerOpen, setDayPickerOpen] = useState(false)
  const [detailTx, setDetailTx] = useState<Transaction | null>(null)
  const [editTx, setEditTx] = useState<Transaction | null>(null)

  const walletScope = useMemo(() => {
    if (!walletFilter) return null
    const ids = new Set<string>([walletFilter])
    for (const w of wallets) {
      if (w.parentId === walletFilter) ids.add(w.id)
    }
    return ids
  }, [walletFilter, wallets])

  const filtered = useMemo(() => {
    let list = transactions
    if (dayRange) {
      list = list.filter((tx) => {
        const d = dayKeyOfISO(tx.timestamp)
        return d >= dayRange.start && d <= dayRange.end
      })
    } else {
      list = filterByMonth(list, month)
    }
    if (walletScope) {
      list = list.filter(
        (tx) => walletScope.has(tx.walletId) || (!!tx.toWalletId && walletScope.has(tx.toWalletId)),
      )
    }
    if (typeFilter !== 'all') list = list.filter((tx) => tx.type === typeFilter)
    if (categoryFilter.length > 0) {
      const picked = new Set(categoryFilter)
      list = list.filter((tx) => {
        const cat = categoryById(tx.categoryId)
        if (!cat) return false
        return picked.has(cat.id) || (!!cat.parentId && picked.has(cat.parentId))
      })
    }
    const kw = keyword.trim().toLowerCase()
    if (kw) {
      list = list.filter((tx) => {
        const categoryName = categoryById(tx.categoryId)?.name ?? ''
        return (
          tx.note.toLowerCase().includes(kw) ||
          categoryName.toLowerCase().includes(kw) ||
          String(tx.amount).includes(kw)
        )
      })
    }
    return list
  }, [transactions, month, dayRange, walletScope, typeFilter, keyword, categoryFilter, categoryById])

  const summary = useMemo(() => totals(filtered), [filtered])
  const netChange = useMemo(
    () => (walletScope ? walletNetChange(filtered, walletScope) : 0),
    [filtered, walletScope],
  )
  const walletObj = walletFilter ? wallets.find((w) => w.id === walletFilter) : undefined

  const resetFilters = () => {
    setTypeFilter('all')
    setKeyword('')
    setWalletFilter(undefined)
    setCategoryFilter([])
    setDayRange(null)
  }

  return (
    <div className="pb-4">
      <PageHeader title="明细" />

      <AssetsCard />

      <div className="mt-3 px-5">
        <div className="flex items-center rounded-full border border-line bg-white px-1 py-1">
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
      </div>

      <div className="mt-3 px-5">
        <Segmented
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: 'all', label: '全部' },
            { value: 'expense', label: '支出' },
            { value: 'income', label: '收入' },
            { value: 'transfer', label: '互转' },
          ]}
        />
      </div>

      <div className="mt-3 flex gap-2 px-5">
        <button
          type="button"
          onClick={() => setWalletPickerOpen(true)}
          className={`flex min-w-0 flex-1 items-center gap-1 rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.99] ${
            walletFilter ? 'border-ink/25 bg-white' : 'border-line bg-white'
          }`}
        >
          <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">
            {walletObj?.name ?? '全部钱包'}
          </span>
          <ChevronDown size={12} className="shrink-0 text-ink-mute" />
        </button>

        <button
          type="button"
          onClick={() => setCategoryPickerOpen(true)}
          className={`flex min-w-0 flex-1 items-center gap-1 rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.99] ${
            categoryFilter.length > 0 ? 'border-ink/25 bg-white' : 'border-line bg-white'
          }`}
        >
          <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">
            {categoryFilter.length > 0 ? `已选 ${categoryFilter.length} 个分类` : '全部分类'}
          </span>
          <ChevronDown size={12} className="shrink-0 text-ink-mute" />
        </button>

        <button
          type="button"
          onClick={() => setDayPickerOpen(true)}
          className={`flex min-w-0 flex-1 items-center gap-1 rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.99] ${
            dayRange ? 'border-ink/25 bg-white' : 'border-line bg-white'
          }`}
        >
          <span className="min-w-0 flex-1 truncate text-[12px] font-medium tabular-nums text-ink">
            {formatRangeButton(dayRange)}
          </span>
          <ChevronDown size={12} className="shrink-0 text-ink-mute" />
        </button>
      </div>

      <div className="mt-3 px-5">
        <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
          <Search size={15} className="shrink-0 text-ink-mute" />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索备注、分类或金额"
            className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-ink-mute/80"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              className="shrink-0 text-ink-mute"
              aria-label="清空搜索"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="mx-5 mt-3 rounded-2xl border border-white bg-white px-4 py-3 shadow-[0_2px_10px_-8px_rgba(15,23,42,0.25)]">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] text-ink-mute">支出合计</p>
            <p className="mt-0.5 truncate text-[15px] font-semibold tabular-nums text-expense">
              ¥{formatAmount(summary.expense)}
            </p>
          </div>
          <div className="h-8 w-px bg-line" />
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] text-ink-mute">收入合计</p>
            <p className="mt-0.5 truncate text-[15px] font-semibold tabular-nums text-income">
              ¥{formatAmount(summary.income)}
            </p>
          </div>
          {walletFilter && (
            <>
              <div className="h-8 w-px bg-line" />
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] text-ink-mute">
                  {walletObj?.name ?? '钱包'}净变动
                </p>
                <p
                  className="mt-0.5 truncate text-[15px] font-semibold tabular-nums"
                  style={{ color: netChange < 0 ? '#F43F5E' : '#10B981' }}
                >
                  {netChange >= 0 ? '+' : '-'}¥{formatAmount(Math.abs(netChange))}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-3">
        <TransactionList
          items={filtered}
          onSelect={(tx) => setDetailTx(tx)}
          walletFilter={walletFilter}
          empty={
            <EmptyState
              icon={SearchX}
              title="没有符合条件的流水"
              description="试着切换月份、钱包或清空搜索关键词"
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full bg-ink px-4 py-2 text-[12px] font-medium text-white"
                >
                  重置筛选
                </button>
              }
            />
          }
        />
      </div>

      <WalletFilterSheet
        open={walletPickerOpen}
        value={walletFilter}
        onClose={() => setWalletPickerOpen(false)}
        onChange={setWalletFilter}
      />

      <CategoryFilterSheet
        open={categoryPickerOpen}
        selected={categoryFilter}
        onClose={() => setCategoryPickerOpen(false)}
        onApply={setCategoryFilter}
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

      <MonthPickerSheet
        open={monthPickerOpen}
        value={month}
        onClose={() => setMonthPickerOpen(false)}
        onChange={(next) => {
          setDayRange(null)
          if (next) setMonth(next)
        }}
      />

      <TxDetailSheet
        tx={detailTx}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => {
          setDetailTx(null)
          setEditTx(tx)
        }}
      />

      <TxEditor tx={editTx} onClose={() => setEditTx(null)} />
    </div>
  )
}
