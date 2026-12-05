import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type {
  Category,
  CategoryGroup,
  LedgerBackup,
  LedgerData,
  Transaction,
  TransactionType,
  Wallet,
  WalletGroup,
} from '../types/ledger'
import { formatAmount, toCents } from '../lib/money'
import { formatDateTime, nowISO, fileStamp } from '../lib/date'
import { DEFAULT_GROUPS, DEFAULT_WALLET_GROUPS } from './defaultData'

const STORAGE_KEY = 'pocket-ledger:data:v1'
const LAST_WALLET_KEY = 'pocket-ledger:last-wallet'
const CAT_LAST_WALLET_KEY = 'pocket-ledger:cat-last-wallet'
export const SCHEMA_VERSION = 1 as const

export function loadData(): LedgerData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    const result = validateBackup(parsed, { requireSchemaVersion: false })
    if (!result.ok) return null
    return {
      wallets: result.data.wallets,
      walletGroups:
        result.data.walletGroups ?? DEFAULT_WALLET_GROUPS.map((g) => ({ ...g })),
      groups: result.data.groups ?? DEFAULT_GROUPS.map((g) => ({ ...g })),
      categories: result.data.categories,
      transactions: result.data.transactions,
      homeCategoryIds: result.data.homeCategoryIds,
      homeWalletIds: result.data.homeWalletIds,
    }
  } catch {
    return null
  }
}

export function saveData(data: LedgerData): void {
  try {
    const payload: LedgerBackup = {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowISO(),
      ...data,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch (err) {
    console.error('[pocket-ledger] 保存失败', err)
  }
}

export function getLastWalletId(): string | null {
  try {
    return localStorage.getItem(LAST_WALLET_KEY)
  } catch {
    return null
  }
}

export function setLastWalletId(id: string): void {
  try {
    localStorage.setItem(LAST_WALLET_KEY, id)
  } catch {

  }
}

export function getCategoryLastWalletId(categoryId: string): string | null {
  try {
    const raw = localStorage.getItem(CAT_LAST_WALLET_KEY)
    if (!raw) return null
    const map = JSON.parse(raw) as Record<string, unknown>
    return typeof map[categoryId] === 'string' ? map[categoryId] : null
  } catch {
    return null
  }
}

export function clearWalletMemories(): void {
  try {
    localStorage.removeItem(LAST_WALLET_KEY)
    localStorage.removeItem(CAT_LAST_WALLET_KEY)
  } catch {

  }
}

export function setCategoryLastWalletId(
  categoryId: string,
  walletId: string,
  rootCategoryId?: string,
): void {
  try {
    const raw = localStorage.getItem(CAT_LAST_WALLET_KEY)
    const map: Record<string, string> = raw ? (JSON.parse(raw) as Record<string, string>) : {}
    map[categoryId] = walletId
    if (rootCategoryId) map[rootCategoryId] = walletId
    localStorage.setItem(CAT_LAST_WALLET_KEY, JSON.stringify(map))
  } catch {

  }
}

type ValidationResult =
  | { ok: true; data: LedgerBackup }
  | { ok: false; error: string }

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isNonEmptyString = (v: unknown): v is string =>
  typeof v === 'string' && v.trim() !== ''

const TX_TYPES: TransactionType[] = ['expense', 'income', 'transfer']

export function validateBackup(
  raw: unknown,
  opts: { requireSchemaVersion?: boolean } = {},
): ValidationResult {
  const requireSchemaVersion = opts.requireSchemaVersion ?? true
  if (!isObject(raw)) return { ok: false, error: '文件内容不是合法的 JSON 对象' }

  if (requireSchemaVersion && raw.schemaVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      error: `schemaVersion 不兼容（期望 ${SCHEMA_VERSION}，实际 ${String(raw.schemaVersion)}）`,
    }
  }

  if (!Array.isArray(raw.wallets)) return { ok: false, error: '缺少 wallets 数组' }

  const groups: CategoryGroup[] = []
  if (raw.groups !== undefined) {
    if (!Array.isArray(raw.groups)) return { ok: false, error: 'groups 不是数组' }
    for (const [i, item] of raw.groups.entries()) {
      if (!isObject(item)) return { ok: false, error: `第 ${i + 1} 个分组格式非法` }
      if (!isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
        return { ok: false, error: `第 ${i + 1} 个分组缺少 id 或 name` }
      }
      groups.push({
        id: item.id,
        name: item.name,

        type: item.type === 'income' ? 'income' : 'expense',
        sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : i,
      })
    }
  }
  if (!Array.isArray(raw.categories)) return { ok: false, error: '缺少 categories 数组' }
  if (!Array.isArray(raw.transactions)) return { ok: false, error: '缺少 transactions 数组' }

  const walletGroups: WalletGroup[] = []
  if (raw.walletGroups !== undefined) {
    if (!Array.isArray(raw.walletGroups)) return { ok: false, error: 'walletGroups 不是数组' }
    for (const [i, item] of raw.walletGroups.entries()) {
      if (!isObject(item)) return { ok: false, error: `第 ${i + 1} 个钱包分组格式非法` }
      if (!isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
        return { ok: false, error: `第 ${i + 1} 个钱包分组缺少 id 或 name` }
      }
      walletGroups.push({
        id: item.id,
        name: item.name,
        sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : i,
      })
    }
  }

  const wallets: Wallet[] = []
  for (const [i, item] of raw.wallets.entries()) {
    if (!isObject(item)) return { ok: false, error: `第 ${i + 1} 个钱包格式非法` }
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
      return { ok: false, error: `第 ${i + 1} 个钱包缺少 id 或 name` }
    }
    const initial = Number(item.initialBalance)
    wallets.push({
      id: item.id,
      name: item.name,
      initialBalance: Number.isFinite(initial) ? initial : 0,
      icon: typeof item.icon === 'string' ? item.icon : 'Wallet',
      color: typeof item.color === 'string' ? item.color : '#6366F1',
      sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : i,
      archived: item.archived === true,
      parentId: isNonEmptyString(item.parentId) ? item.parentId : undefined,
      groupId: isNonEmptyString(item.groupId) ? item.groupId : undefined,
    })
  }

  const categories: Category[] = []
  for (const [i, item] of raw.categories.entries()) {
    if (!isObject(item)) return { ok: false, error: `第 ${i + 1} 个分类格式非法` }
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
      return { ok: false, error: `第 ${i + 1} 个分类缺少 id 或 name` }
    }
    if (item.type !== 'expense' && item.type !== 'income') {
      return { ok: false, error: `第 ${i + 1} 个分类 type 非法` }
    }
    categories.push({
      id: item.id,
      name: item.name,
      type: item.type,
      icon: typeof item.icon === 'string' ? item.icon : 'Tag',
      color: typeof item.color === 'string' ? item.color : '#64748B',
      sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : i,
      parentId: isNonEmptyString(item.parentId) ? item.parentId : undefined,
      groupId: isNonEmptyString(item.groupId) ? item.groupId : undefined,
    })
  }

  const walletIds = new Set(wallets.map((w) => w.id))
  const transactions: Transaction[] = []
  for (const [i, item] of raw.transactions.entries()) {
    if (!isObject(item)) return { ok: false, error: `第 ${i + 1} 条流水格式非法` }
    if (!isNonEmptyString(item.id)) return { ok: false, error: `第 ${i + 1} 条流水缺少 id` }
    if (!TX_TYPES.includes(item.type as TransactionType)) {
      return { ok: false, error: `第 ${i + 1} 条流水 type 非法` }
    }
    const type = item.type as TransactionType
    const amount = Number(item.amount)
    if (!Number.isFinite(amount) || toCents(amount) <= 0) {
      return { ok: false, error: `第 ${i + 1} 条流水金额必须大于 0` }
    }
    if (!isNonEmptyString(item.walletId)) {
      return { ok: false, error: `第 ${i + 1} 条流水缺少 walletId` }
    }
    if (!walletIds.has(item.walletId)) {
      return { ok: false, error: `第 ${i + 1} 条流水引用了不存在的钱包 ${item.walletId}` }
    }
    const timestamp = typeof item.timestamp === 'string' ? item.timestamp : ''
    if (!timestamp || Number.isNaN(new Date(timestamp).getTime())) {
      return { ok: false, error: `第 ${i + 1} 条流水时间格式非法` }
    }
    if (type === 'transfer') {
      if (!isNonEmptyString(item.toWalletId)) {
        return { ok: false, error: `第 ${i + 1} 条互转缺少转入钱包` }
      }
      if (!walletIds.has(item.toWalletId)) {
        return { ok: false, error: `第 ${i + 1} 条互转引用了不存在的钱包 ${item.toWalletId}` }
      }
      if (item.toWalletId === item.walletId) {
        return { ok: false, error: `第 ${i + 1} 条互转的转出与转入钱包相同` }
      }
    }
    transactions.push({
      id: item.id,
      type,
      amount,
      categoryId: isNonEmptyString(item.categoryId) ? item.categoryId : undefined,
      walletId: item.walletId,
      toWalletId: isNonEmptyString(item.toWalletId) ? item.toWalletId : undefined,
      note: typeof item.note === 'string' ? item.note : '',
      timestamp,
      createdAt:
        typeof item.createdAt === 'string' && !Number.isNaN(new Date(item.createdAt).getTime())
          ? item.createdAt
          : timestamp,
    })
  }

  let homeCategoryIds: Record<'expense' | 'income', string[]> | undefined
  if (isObject(raw.homeCategoryIds)) {
    const exp = Array.isArray(raw.homeCategoryIds.expense)
      ? raw.homeCategoryIds.expense.filter((id): id is string => isNonEmptyString(id))
      : undefined
    const inc = Array.isArray(raw.homeCategoryIds.income)
      ? raw.homeCategoryIds.income.filter((id): id is string => isNonEmptyString(id))
      : undefined
    if (exp || inc) {
      homeCategoryIds = {
        expense: exp ?? [],
        income: inc ?? [],
      }
    }
  }

  const homeWalletIds = Array.isArray(raw.homeWalletIds)
    ? raw.homeWalletIds.filter((id): id is string => isNonEmptyString(id))
    : undefined

  return {
    ok: true,
    data: {
      schemaVersion: SCHEMA_VERSION,
      exportedAt:
        typeof raw.exportedAt === 'string' ? raw.exportedAt : nowISO(),
      wallets,
      walletGroups:
        walletGroups.length > 0
          ? walletGroups
          : DEFAULT_WALLET_GROUPS.map((g) => ({ ...g })),
      groups: groups.length > 0 ? groups : DEFAULT_GROUPS.map((g) => ({ ...g })),
      categories,
      transactions,
      homeCategoryIds,
      homeWalletIds,
    },
  }
}

export function buildBackup(data: LedgerData): LedgerBackup {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowISO(),
    wallets: data.wallets,
    walletGroups: data.walletGroups,
    groups: data.groups,
    categories: data.categories,
    transactions: data.transactions,
    homeCategoryIds: data.homeCategoryIds,
    homeWalletIds: data.homeWalletIds,
  }
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: '支出',
  income: '收入',
  transfer: '互转',
}

export function buildCsv(data: LedgerData): string {
  const walletById = new Map(data.wallets.map((w) => [w.id, w]))
  const categoryById = new Map(data.categories.map((c) => [c.id, c]))

  const walletName = (id?: string) => {
    if (!id) return ''
    const w = walletById.get(id)
    if (!w) return '已删除钱包'
    const parent = w.parentId ? walletById.get(w.parentId) : undefined
    return parent ? `${parent.name}/${w.name}` : w.name
  }
  const categoryName = (id?: string) => {
    if (!id) return ''
    const c = categoryById.get(id)
    if (!c) return '未分类'
    const parent = c.parentId ? categoryById.get(c.parentId) : undefined
    return parent ? `${parent.name}/${c.name}` : c.name
  }

  const rows: string[] = ['日期时间,类型,分类,金额,钱包/转出钱包,转入钱包,备注']
  const sorted = [...data.transactions].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  )
  for (const tx of sorted) {
    const amountText = formatAmount(toCents(tx.amount)).replace(/,/g, '')
    rows.push(
      [
        formatDateTime(tx.timestamp),
        TYPE_LABEL[tx.type],
        tx.type === 'transfer' ? '' : categoryName(tx.categoryId),
        amountText,
        walletName(tx.walletId),
        tx.type === 'transfer' ? walletName(tx.toWalletId) : '',
        tx.note,
      ]
        .map((cell) => escapeCsv(cell))
        .join(','),
    )
  }
  return `\uFEFF${rows.join('\r\n')}\r\n`
}

function download(filename: string, content: string, mime: string): void {
  if (Capacitor.isNativePlatform()) {
    void Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    })
      .then((res) =>
        Share.share({
          title: filename,
          url: res.uri,
        }),
      )
      .catch(() => {})
    return
  }
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function downloadBackup(data: LedgerData): string {
  const filename = `pocket-ledger-backup-${fileStamp()}.json`
  download(filename, JSON.stringify(buildBackup(data), null, 2), 'application/json;charset=utf-8')
  return filename
}

export function downloadCsv(data: LedgerData): string {
  const filename = `pocket-ledger-${fileStamp()}.csv`
  download(filename, buildCsv(data), 'text/csv;charset=utf-8')
  return filename
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.readAsText(file, 'utf-8')
  })
}
