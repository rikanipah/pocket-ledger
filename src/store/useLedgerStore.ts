import { createContext, useContext } from 'react'
import type {
  Category,
  CategoryGroup,
  CategoryType,
  LedgerData,
  Transaction,
  TransactionType,
  Wallet,
  WalletGroup,
} from '../types/ledger'

export interface TransactionInput {
  type: TransactionType

  amount: number
  categoryId?: string
  walletId: string
  toWalletId?: string
  note: string

  timestamp: string
}

export interface WalletInput {
  name: string

  initialBalance: number
  icon: string
  color: string

  parentId?: string

  groupId?: string

  adoptChildId?: string
}

export interface CategoryInput {
  name: string
  type: CategoryType
  icon: string
  color: string

  parentId?: string

  groupId?: string

  adoptChildId?: string
}

export interface GroupInput {
  name: string
  type: CategoryType
}

export interface LedgerContextValue {
  wallets: Wallet[]
  walletGroups: WalletGroup[]
  groups: CategoryGroup[]
  categories: Category[]
  transactions: Transaction[]

  balances: Record<string, number>

  totalAssets: number
  walletById: (id?: string) => Wallet | undefined
  categoryById: (id?: string) => Category | undefined
  balanceOf: (walletId: string) => number
  addTransaction: (input: TransactionInput) => Transaction
  updateTransaction: (id: string, input: TransactionInput) => void
  deleteTransaction: (id: string) => void
  addWallet: (input: WalletInput) => Wallet
  updateWallet: (id: string, input: WalletInput) => void
  deleteWallet: (id: string) => void
  setWalletArchived: (id: string, archived: boolean) => void
  moveWallet: (from: number, to: number) => void

  homeWallets: () => Wallet[]

  placeHomeWallet: (sourceId: string, targetSlotId: string) => void

  swapWalletInGroup: (idA: string, idB: string) => void

  moveWalletRootInGroup: (groupId: string | undefined, from: number, to: number) => void

  moveChildWallet: (parentId: string, from: number, to: number) => void
  addWalletGroup: (name: string) => WalletGroup
  updateWalletGroup: (id: string, name: string) => void
  deleteWalletGroup: (id: string) => void
  moveWalletGroup: (from: number, to: number) => void
  addGroup: (input: GroupInput) => CategoryGroup
  updateGroup: (id: string, input: { name: string }) => void
  deleteGroup: (id: string) => void
  moveGroup: (type: CategoryType, from: number, to: number) => void
  addCategory: (input: CategoryInput) => Category
  updateCategory: (id: string, input: CategoryInput) => void
  deleteCategory: (id: string) => void
  moveCategory: (
    type: CategoryType,
    parentId: string | undefined,
    from: number,
    to: number,
  ) => void

  homeCategoriesOf: (type: CategoryType) => Category[]

  placeHomeCategory: (type: CategoryType, sourceId: string, targetSlotId: string) => void

  swapCategory: (type: CategoryType, idA: string, idB: string) => void

  moveRootInGroup: (
    type: CategoryType,
    groupId: string | undefined,
    from: number,
    to: number,
  ) => void
  countTransactionsOfWallet: (id: string) => number
  countTransactionsOfCategory: (id: string) => number
  replaceAll: (data: LedgerData) => void
  clearTransactions: () => void
  resetToDefault: () => void
  loadDemo: () => void
  snapshot: () => LedgerData
}

export const LedgerContext = createContext<LedgerContextValue | null>(null)

export function useLedger(): LedgerContextValue {
  const ctx = useContext(LedgerContext)
  if (!ctx) throw new Error('useLedger 必须在 LedgerProvider 内使用')
  return ctx
}
