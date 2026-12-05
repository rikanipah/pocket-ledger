export type TransactionType = 'expense' | 'income' | 'transfer'

export type CategoryType = 'expense' | 'income'

export interface WalletGroup {
  id: string
  name: string
  sortOrder: number
}

export interface Wallet {
  id: string
  name: string

  initialBalance: number

  icon: string

  color: string
  sortOrder: number

  archived?: boolean

  parentId?: string

  groupId?: string
}

export interface CategoryGroup {
  id: string
  name: string

  type: CategoryType
  sortOrder: number
}

export interface Category {
  id: string
  name: string
  type: CategoryType
  icon: string
  color: string
  sortOrder: number

  parentId?: string

  groupId?: string
}

export interface Transaction {
  id: string
  type: TransactionType

  amount: number

  categoryId?: string

  walletId: string

  toWalletId?: string
  note: string

  timestamp: string
  createdAt: string
}

export interface LedgerBackup {
  schemaVersion: 1
  exportedAt: string
  wallets: Wallet[]

  walletGroups?: WalletGroup[]

  groups?: CategoryGroup[]
  categories: Category[]
  transactions: Transaction[]

  homeCategoryIds?: Record<CategoryType, string[]>

  homeWalletIds?: string[]
}

export interface LedgerData {
  wallets: Wallet[]
  walletGroups?: WalletGroup[]
  groups: CategoryGroup[]
  categories: Category[]
  transactions: Transaction[]

  homeCategoryIds?: Record<CategoryType, string[]>

  homeWalletIds?: string[]
}
