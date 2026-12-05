import type { Category, CategoryType, Transaction, Wallet } from '../types/ledger'
import { toCents } from '../lib/money'
import { dayKeyOfISO, daysInMonth, formatDateHeader, monthKeyOfISO } from '../lib/date'

export function txCents(tx: Transaction): number {
  return toCents(tx.amount)
}

export function countsInStats(tx: Transaction): boolean {
  return tx.type === 'expense' || tx.type === 'income'
}

export function computeBalances(
  wallets: Wallet[],
  transactions: Transaction[],
): Record<string, number> {
  const balances: Record<string, number> = {}
  for (const w of wallets) {
    balances[w.id] = toCents(w.initialBalance)
  }
  for (const tx of transactions) {
    const amt = txCents(tx)
    if (tx.type === 'expense') {
      if (balances[tx.walletId] !== undefined) balances[tx.walletId] -= amt
    } else if (tx.type === 'income') {
      if (balances[tx.walletId] !== undefined) balances[tx.walletId] += amt
    } else {
      if (balances[tx.walletId] !== undefined) balances[tx.walletId] -= amt
      if (tx.toWalletId && balances[tx.toWalletId] !== undefined) {
        balances[tx.toWalletId] += amt
      }
    }
  }
  return balances
}

export function computeAggregatedBalances(
  wallets: Wallet[],
  transactions: Transaction[],
): Record<string, number> {
  const own = computeBalances(wallets, transactions)
  const totalsMap: Record<string, number> = { ...own }
  for (const w of wallets) {
    if (w.parentId && totalsMap[w.parentId] !== undefined) {
      totalsMap[w.parentId] += own[w.id] ?? 0
    }
  }
  return totalsMap
}

export function computeTotalAssets(
  wallets: Wallet[],
  transactions: Transaction[],
): number {
  const balances = computeBalances(wallets, transactions)
  return wallets.reduce((sum, w) => sum + (balances[w.id] ?? 0), 0)
}

export function filterByMonth(
  transactions: Transaction[],
  month: string | null,
): Transaction[] {
  if (!month) return transactions
  return transactions.filter((tx) => monthKeyOfISO(tx.timestamp) === month)
}

export function totals(transactions: Transaction[]): {
  expense: number
  income: number
  net: number
} {
  let expense = 0
  let income = 0
  for (const tx of transactions) {
    if (!countsInStats(tx)) continue
    if (tx.type === 'expense') expense += txCents(tx)
    else income += txCents(tx)
  }
  return { expense, income, net: income - expense }
}

export function walletNetChange(
  transactions: Transaction[],
  walletIds: string | Set<string>,
): number {
  const has = (id?: string) =>
    !!id && (typeof walletIds === 'string' ? id === walletIds : walletIds.has(id))
  let delta = 0
  for (const tx of transactions) {
    const amt = txCents(tx)
    if (tx.type === 'expense' && has(tx.walletId)) delta -= amt
    else if (tx.type === 'income' && has(tx.walletId)) delta += amt
    else if (tx.type === 'transfer') {
      if (has(tx.walletId)) delta -= amt
      if (has(tx.toWalletId)) delta += amt
    }
  }
  return delta
}

export interface CategoryTotal {
  categoryId: string
  name: string
  color: string
  icon: string
  total: number

  share: number

  children: CategoryTotal[]
}

export function categoryTotals(
  transactions: Transaction[],
  type: CategoryType,
  categories: Category[],
): CategoryTotal[] {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const rootIdOf = (id?: string): string => {
    const c = id ? byId.get(id) : undefined
    if (!c) return '__none__'
    return c.parentId && byId.has(c.parentId) ? c.parentId : c.id
  }

  const rootTotals = new Map<string, number>()
  const childTotals = new Map<string, Map<string, number>>()
  let sum = 0

  for (const tx of transactions) {
    if (tx.type !== type) continue
    const amount = txCents(tx)
    const rootId = rootIdOf(tx.categoryId)
    rootTotals.set(rootId, (rootTotals.get(rootId) ?? 0) + amount)
    sum += amount

    const category = tx.categoryId ? byId.get(tx.categoryId) : undefined
    if (category?.parentId) {
      const bucket = childTotals.get(rootId) ?? new Map<string, number>()
      bucket.set(category.id, (bucket.get(category.id) ?? 0) + amount)
      childTotals.set(rootId, bucket)
    }
  }

  const result: CategoryTotal[] = []
  for (const [rootId, total] of rootTotals) {
    const root = byId.get(rootId)
    const children: CategoryTotal[] = []
    const bucket = childTotals.get(rootId)
    if (bucket) {
      for (const [childId, childTotal] of bucket) {
        const child = byId.get(childId)
        children.push({
          categoryId: childId,
          name: child?.name ?? '未分类',
          color: child?.color ?? '#94A3B8',
          icon: child?.icon ?? 'Tag',
          total: childTotal,
          share: total > 0 ? childTotal / total : 0,
          children: [],
        })
      }
      children.sort((a, b) => b.total - a.total)
    }
    result.push({
      categoryId: rootId,
      name: root?.name ?? '未分类',
      color: root?.color ?? '#94A3B8',
      icon: root?.icon ?? 'Tag',
      total,
      share: sum > 0 ? total / sum : 0,
      children,
    })
  }

  return result.sort((a, b) => b.total - a.total)
}

export interface DailyPoint {
  day: number
  label: string
  value: number
}

export type TrendRange = 'week' | '7d' | '15d'

export interface TrendPoint {
  key: string

  label: string

  dateLabel: string

  value: number
  isToday: boolean
}

const WEEKDAY_FULL = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const WEEKDAY_SHORT = ['日', '一', '二', '三', '四', '五', '六']

function toDayKeyLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function rangeDailySeries(
  transactions: Transaction[],
  type: CategoryType,
  range: TrendRange,
  anchor: Date,
): TrendPoint[] {
  const todayStart = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())
  const todayKey = toDayKeyLocal(todayStart)

  const days: Date[] = []
  if (range === 'week') {
    const mondayOffset = (todayStart.getDay() + 6) % 7
    const monday = new Date(todayStart)
    monday.setDate(todayStart.getDate() - mondayOffset)
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      days.push(d)
    }
  } else {
    const count = range === '15d' ? 15 : 7
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(todayStart)
      d.setDate(todayStart.getDate() - i)
      days.push(d)
    }
  }

  const bucket = new Map<string, number>()
  for (const d of days) bucket.set(toDayKeyLocal(d), 0)

  for (const tx of transactions) {
    if (tx.type !== type) continue
    const key = dayKeyOfISO(tx.timestamp)
    if (bucket.has(key)) {
      bucket.set(key, (bucket.get(key) ?? 0) + txCents(tx))
    }
  }

  return days.map((d) => {
    const key = toDayKeyLocal(d)
    const wd = d.getDay()
    const isToday = key === todayKey
    return {
      key,
      label: range === '15d' ? WEEKDAY_SHORT[wd] : WEEKDAY_FULL[wd],
      dateLabel: `${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAY_FULL[wd]}`,
      value: bucket.get(key) ?? 0,
      isToday,
    }
  })
}

export function dailySeries(
  transactions: Transaction[],
  type: CategoryType,
  month: string,
): DailyPoint[] {
  const total = daysInMonth(month)
  const buckets = new Array<number>(total).fill(0)
  for (const tx of transactions) {
    if (tx.type !== type) continue
    const day = new Date(tx.timestamp).getDate()
    if (day >= 1 && day <= total) buckets[day - 1] += txCents(tx)
  }
  return buckets.map((value, i) => ({ day: i + 1, label: String(i + 1), value }))
}

export interface WalletTotal {
  walletId: string
  name: string
  color: string
  icon: string
  total: number
  share: number
}

export function walletTotals(
  transactions: Transaction[],
  type: CategoryType,
  wallets: Wallet[],
): WalletTotal[] {
  const byId = new Map(wallets.map((w) => [w.id, w]))
  const rootIdOf = (id: string): string => {
    const w = byId.get(id)
    if (!w) return id
    return w.parentId && byId.has(w.parentId) ? w.parentId : w.id
  }
  const map = new Map<string, number>()
  let sum = 0
  for (const tx of transactions) {
    if (tx.type !== type) continue
    const amt = txCents(tx)
    const rootId = rootIdOf(tx.walletId)
    map.set(rootId, (map.get(rootId) ?? 0) + amt)
    sum += amt
  }
  const result: WalletTotal[] = []
  for (const [walletId, total] of map) {
    const w = byId.get(walletId)
    result.push({
      walletId,
      name: w?.name ?? '已删除钱包',
      color: w?.color ?? '#94A3B8',
      icon: w?.icon ?? 'Wallet',
      total,
      share: sum > 0 ? total / sum : 0,
    })
  }
  return result.sort((a, b) => b.total - a.total)
}

export function sortDesc(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const diff = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    if (diff !== 0) return diff
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

export interface DayGroup {
  key: string
  label: string
  items: Transaction[]
  expense: number
  income: number
}

export function groupByDay(transactions: Transaction[]): DayGroup[] {
  const groups: DayGroup[] = []
  const index = new Map<string, DayGroup>()
  for (const tx of sortDesc(transactions)) {
    const key = dayKeyOfISO(tx.timestamp)
    let group = index.get(key)
    if (!group) {
      group = { key, label: formatDateHeader(tx.timestamp), items: [], expense: 0, income: 0 }
      index.set(key, group)
      groups.push(group)
    }
    group.items.push(tx)
    if (countsInStats(tx)) {
      if (tx.type === 'expense') group.expense += txCents(tx)
      else group.income += txCents(tx)
    }
  }
  return groups
}
