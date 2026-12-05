import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type {
  Category,
  CategoryGroup,
  CategoryType,
  LedgerData,
  Transaction,
  Wallet,
  WalletGroup,
} from '../types/ledger'
import { computeAggregatedBalances, computeTotalAssets } from '../lib/calc'
import { toCents, toYuan } from '../lib/money'
import { nowISO } from '../lib/date'
import { createDemoData, createInitialData, DEFAULT_WALLET_GROUPS } from './defaultData'
import { clearWalletMemories, loadData, saveData } from './storage'
import {
  LedgerContext,
  type CategoryInput,
  type GroupInput,
  type LedgerContextValue,
  type TransactionInput,
  type WalletInput,
} from './useLedgerStore'

function uid(prefix: string): string {
  const rnd =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12)
  return `${prefix}-${Date.now().toString(36)}-${rnd}`
}

const HOME_LIMIT = 7
const HOME_WALLET_LIMIT = 4

function sortByOrder<T extends { sortOrder: number }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder)
}

function resolveHomeWalletIds(
  wallets: Wallet[],
  stored: string[] | undefined,
): string[] {
  const roots = wallets
    .filter((w) => !w.archived && !w.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const rootSet = new Set(roots.map((w) => w.id))
  const result: string[] = []
  const seen = new Set<string>()

  if (stored && stored.length > 0) {
    for (const id of stored) {
      if (rootSet.has(id) && !seen.has(id)) {
        result.push(id)
        seen.add(id)
        if (result.length >= HOME_WALLET_LIMIT) break
      }
    }
  }
  for (const w of roots) {
    if (result.length >= HOME_WALLET_LIMIT) break
    if (!seen.has(w.id)) {
      result.push(w.id)
      seen.add(w.id)
    }
  }
  return result
}

function resolveHomeIds(
  categories: Category[],
  stored: Record<CategoryType, string[]> | undefined,
  type: CategoryType,
): string[] {
  const roots = categories
    .filter((c) => c.type === type && !c.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const rootSet = new Set(roots.map((c) => c.id))
  const result: string[] = []
  const seen = new Set<string>()

  const saved = stored?.[type]
  if (saved && saved.length > 0) {
    for (const id of saved) {
      if (rootSet.has(id) && !seen.has(id)) {
        result.push(id)
        seen.add(id)
        if (result.length >= HOME_LIMIT) break
      }
    }
  }
  for (const c of roots) {
    if (result.length >= HOME_LIMIT) break
    if (!seen.has(c.id)) {
      result.push(c.id)
      seen.add(c.id)
    }
  }
  return result
}

export function LedgerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LedgerData>(() => loadData() ?? createInitialData())

  useEffect(() => {
    saveData(data)
  }, [data])

  const balances = useMemo(
    () => computeAggregatedBalances(data.wallets, data.transactions),
    [data.wallets, data.transactions],
  )
  const totalAssets = useMemo(
    () => computeTotalAssets(data.wallets, data.transactions),
    [data.wallets, data.transactions],
  )

  const walletById = useCallback(
    (id?: string) => (id ? data.wallets.find((w) => w.id === id) : undefined),
    [data.wallets],
  )
  const categoryById = useCallback(
    (id?: string) => (id ? data.categories.find((c) => c.id === id) : undefined),
    [data.categories],
  )
  const balanceOf = useCallback(
    (walletId: string) => balances[walletId] ?? 0,
    [balances],
  )

  const addTransaction = useCallback((input: TransactionInput) => {
    const tx: Transaction = {
      id: uid('tx'),
      type: input.type,
      amount: toYuan(toCents(input.amount)),
      categoryId: input.type === 'transfer' ? undefined : input.categoryId,
      walletId: input.walletId,
      toWalletId: input.type === 'transfer' ? input.toWalletId : undefined,
      note: input.note.trim(),
      timestamp: input.timestamp,
      createdAt: nowISO(),
    }
    setData((prev) => ({ ...prev, transactions: [...prev.transactions, tx] }))
    return tx
  }, [])

  const updateTransaction = useCallback((id: string, input: TransactionInput) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              type: input.type,
              amount: toYuan(toCents(input.amount)),
              categoryId: input.type === 'transfer' ? undefined : input.categoryId,
              walletId: input.walletId,
              toWalletId: input.type === 'transfer' ? input.toWalletId : undefined,
              note: input.note.trim(),
              timestamp: input.timestamp,
            }
          : tx,
      ),
    }))
  }, [])

  const deleteTransaction = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }))
  }, [])

  const addWallet = useCallback((input: WalletInput) => {
    const wallet: Wallet = {
      id: uid('w'),
      name: input.name.trim(),
      initialBalance: toYuan(toCents(input.initialBalance)),
      icon: input.icon,
      color: input.color,
      sortOrder: 0,
      parentId: input.parentId || undefined,
      groupId: input.parentId ? undefined : input.groupId || undefined,
    }
    setData((prev) => {
      const wGroups = prev.walletGroups ?? DEFAULT_WALLET_GROUPS
      const otherGroup = wGroups.find((g) => g.name === '其他')
      const resolvedGroupId = wallet.parentId
        ? undefined
        : wallet.groupId || otherGroup?.id || undefined
      const siblings = prev.wallets.filter(
        (w) => (w.parentId ?? null) === (wallet.parentId ?? null),
      )
      return {
        ...prev,
        wallets: [
          ...prev.wallets,
          { ...wallet, groupId: resolvedGroupId, sortOrder: siblings.length },
        ],
      }
    })
    return wallet
  }, [])

  const updateWallet = useCallback((id: string, input: WalletInput) => {
    setData((prev) => {
      const wGroups = prev.walletGroups ?? DEFAULT_WALLET_GROUPS
      const otherGroup = wGroups.find((g) => g.name === '其他')
      const hasChildren = prev.wallets.some((w) => w.parentId === id)
      const nextParentId =
        input.parentId && input.parentId !== id && !hasChildren ? input.parentId : undefined
      const canAdopt =
        !nextParentId &&
        input.adoptChildId &&
        input.adoptChildId !== id &&
        !prev.wallets.some((w) => w.parentId === input.adoptChildId)
      const adoptId = canAdopt ? input.adoptChildId : undefined
      return {
        ...prev,
        wallets: prev.wallets.map((w) => {
          if (w.id === id) {
            return {
              ...w,
              name: input.name.trim(),
              initialBalance: toYuan(toCents(input.initialBalance)),
              icon: input.icon,
              color: input.color,
              parentId: nextParentId,
              groupId: nextParentId
                ? undefined
                : input.groupId || otherGroup?.id || undefined,
            }
          }
          if (adoptId && w.id === adoptId) {
            return {
              ...w,
              parentId: id,
              groupId: undefined,
            }
          }
          return w
        }),
      }
    })
  }, [])

  const deleteWallet = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,

      wallets: prev.wallets.filter((w) => w.id !== id && w.parentId !== id),
    }))
  }, [])

  const setWalletArchived = useCallback((id: string, archived: boolean) => {
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => (w.id === id ? { ...w, archived } : w)),
    }))
  }, [])

  const moveWallet = useCallback((from: number, to: number) => {
    setData((prev) => {
      const list = [...prev.wallets].sort((a, b) => a.sortOrder - b.sortOrder)
      if (from === to) return prev
      if (from < 0 || to < 0 || from >= list.length || to >= list.length) return prev
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      return { ...prev, wallets: list.map((w, i) => ({ ...w, sortOrder: i })) }
    })
  }, [])

  const homeWallets = useCallback((): Wallet[] => {
    const ids = resolveHomeWalletIds(data.wallets, data.homeWalletIds)
    const byId = new Map(data.wallets.map((w) => [w.id, w]))
    return ids.map((id) => byId.get(id)).filter((w): w is Wallet => !!w)
  }, [data.wallets, data.homeWalletIds])

  const placeHomeWallet = useCallback((sourceId: string, targetSlotId: string) => {
    if (sourceId === targetSlotId) return
    setData((prev) => {
      const current = resolveHomeWalletIds(prev.wallets, prev.homeWalletIds)
      const targetIdx = current.indexOf(targetSlotId)
      if (targetIdx < 0) return prev
      const sourceIdx = current.indexOf(sourceId)
      if (sourceIdx >= 0) {
        ;[current[sourceIdx], current[targetIdx]] = [current[targetIdx], current[sourceIdx]]
      } else {
        current[targetIdx] = sourceId
      }
      return { ...prev, homeWalletIds: current }
    })
  }, [])

  const swapWalletInGroup = useCallback((idA: string, idB: string) => {
    if (idA === idB) return
    setData((prev) => {
      const pinned = resolveHomeWalletIds(prev.wallets, prev.homeWalletIds)
      const roots = [...prev.wallets]
        .filter((w) => !w.parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
      const idxA = roots.findIndex((w) => w.id === idA)
      const idxB = roots.findIndex((w) => w.id === idB)
      if (idxA < 0 || idxB < 0) return prev
      const next = [...roots]
      ;[next[idxA], next[idxB]] = [next[idxB], next[idxA]]
      const orderMap = new Map(next.map((w, i) => [w.id, i]))
      return {
        ...prev,
        homeWalletIds: pinned,
        wallets: prev.wallets.map((w) =>
          orderMap.has(w.id) ? { ...w, sortOrder: orderMap.get(w.id) as number } : w,
        ),
      }
    })
  }, [])

  const moveWalletRootInGroup = useCallback(
    (groupId: string | undefined, from: number, to: number) => {
      setData((prev) => {
        const pinned = resolveHomeWalletIds(prev.wallets, prev.homeWalletIds)
        const wGroups = prev.walletGroups ?? DEFAULT_WALLET_GROUPS
        const validIds = new Set(wGroups.map((g) => g.id))
        const otherId = wGroups.find((g) => g.name === '其他')?.id
        const effectiveGroup = (w: Wallet) =>
          w.groupId && validIds.has(w.groupId) ? w.groupId : otherId
        const roots = [...prev.wallets]
          .filter((w) => !w.parentId)
          .sort((a, b) => a.sortOrder - b.sortOrder)
        const inGroup = roots.filter((w) => (effectiveGroup(w) ?? null) === (groupId ?? null))
        if (from === to) return prev
        if (from < 0 || to < 0 || from >= inGroup.length || to >= inGroup.length) return prev
        const next = [...inGroup]
        const [moved] = next.splice(from, 1)
        next.splice(to, 0, moved)
        const groupSet = new Set(inGroup.map((w) => w.id))
        const rebuilt: Wallet[] = []
        let cursor = 0
        for (const w of roots) {
          rebuilt.push(groupSet.has(w.id) ? next[cursor++] : w)
        }
        const orderMap = new Map(rebuilt.map((w, i) => [w.id, i]))
        return {
          ...prev,
          homeWalletIds: pinned,
          wallets: prev.wallets.map((w) =>
            orderMap.has(w.id) && !w.parentId
              ? { ...w, sortOrder: orderMap.get(w.id) as number }
              : w,
          ),
        }
      })
    },
    [],
  )

  const moveChildWallet = useCallback((parentId: string, from: number, to: number) => {
    setData((prev) => {
      const sub = [...prev.wallets]
        .filter((w) => w.parentId === parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
      if (from === to) return prev
      if (from < 0 || to < 0 || from >= sub.length || to >= sub.length) return prev
      const [moved] = sub.splice(from, 1)
      sub.splice(to, 0, moved)
      const orderMap = new Map(sub.map((w, i) => [w.id, i]))
      return {
        ...prev,
        wallets: prev.wallets.map((w) =>
          orderMap.has(w.id) ? { ...w, sortOrder: orderMap.get(w.id) as number } : w,
        ),
      }
    })
  }, [])

  const addWalletGroup = useCallback((name: string) => {
    const group: WalletGroup = {
      id: uid('wg'),
      name: name.trim(),
      sortOrder: 0,
    }
    setData((prev) => {
      const list = prev.walletGroups ?? DEFAULT_WALLET_GROUPS.map((g) => ({ ...g }))
      return {
        ...prev,
        walletGroups: [...list, { ...group, sortOrder: list.length }],
      }
    })
    return group
  }, [])

  const updateWalletGroup = useCallback((id: string, name: string) => {
    setData((prev) => {
      const list = prev.walletGroups ?? DEFAULT_WALLET_GROUPS.map((g) => ({ ...g }))
      return {
        ...prev,
        walletGroups: list.map((g) => (g.id === id ? { ...g, name: name.trim() } : g)),
      }
    })
  }, [])

  const deleteWalletGroup = useCallback((id: string) => {
    setData((prev) => {
      const list = (prev.walletGroups ?? DEFAULT_WALLET_GROUPS.map((g) => ({ ...g }))).filter(
        (g) => g.id !== id,
      )
      const otherId = list.find((g) => g.name === '其他')?.id
      return {
        ...prev,
        walletGroups: list,
        wallets: prev.wallets.map((w) =>
          w.groupId === id ? { ...w, groupId: otherId } : w,
        ),
      }
    })
  }, [])

  const moveWalletGroup = useCallback((from: number, to: number) => {
    setData((prev) => {
      const list = [...(prev.walletGroups ?? DEFAULT_WALLET_GROUPS.map((g) => ({ ...g })))].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      )
      if (from === to) return prev
      if (from < 0 || to < 0 || from >= list.length || to >= list.length) return prev
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      return { ...prev, walletGroups: list.map((g, i) => ({ ...g, sortOrder: i })) }
    })
  }, [])

  const addGroup = useCallback((input: GroupInput) => {
    const group: CategoryGroup = {
      id: uid('g'),
      name: input.name.trim(),
      type: input.type,
      sortOrder: 0,
    }
    setData((prev) => ({
      ...prev,
      groups: [
        ...prev.groups,
        {
          ...group,
          sortOrder: prev.groups.filter((g) => g.type === input.type).length,
        },
      ],
    }))
    return group
  }, [])

  const updateGroup = useCallback((id: string, input: { name: string }) => {
    setData((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === id ? { ...g, name: input.name.trim() } : g)),
    }))
  }, [])

  const deleteGroup = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      groups: prev.groups.filter((g) => g.id !== id),
      categories: prev.categories.map((c) =>
        c.groupId === id ? { ...c, groupId: undefined } : c,
      ),
    }))
  }, [])

  const moveGroup = useCallback((type: CategoryType, from: number, to: number) => {
    setData((prev) => {
      const sorted = [...prev.groups].sort((a, b) => a.sortOrder - b.sortOrder)
      const list = sorted.filter((g) => g.type === type)
      if (from === to) return prev
      if (from < 0 || to < 0 || from >= list.length || to >= list.length) return prev
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      const orderMap = new Map(list.map((g, i) => [g.id, i]))
      return {
        ...prev,
        groups: prev.groups.map((g) =>
          orderMap.has(g.id) ? { ...g, sortOrder: orderMap.get(g.id) as number } : g,
        ),
      }
    })
  }, [])

  const addCategory = useCallback((input: CategoryInput) => {
    const category: Category = {
      id: uid('c'),
      name: input.name.trim(),
      type: input.type,
      icon: input.icon,
      color: input.color,
      sortOrder: 0,
      parentId: input.parentId || undefined,
      groupId: input.parentId ? undefined : input.groupId || undefined,
    }
    setData((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          ...category,
          sortOrder: prev.categories.filter(
            (c) => c.type === input.type && (c.parentId ?? null) === (input.parentId ?? null),
          ).length,
        },
      ],
    }))
    return category
  }, [])

  const updateCategory = useCallback((id: string, input: CategoryInput) => {
    setData((prev) => {
      const hasChildren = prev.categories.some((c) => c.parentId === id)
      const nextParentId =
        input.parentId && input.parentId !== id && !hasChildren ? input.parentId : undefined
      const canAdopt =
        !nextParentId &&
        input.adoptChildId &&
        input.adoptChildId !== id &&
        !prev.categories.some((c) => c.parentId === input.adoptChildId)
      const adoptId = canAdopt ? input.adoptChildId : undefined
      return {
        ...prev,
        categories: prev.categories.map((c) => {
          if (c.id === id) {
            return {
              ...c,
              name: input.name.trim(),
              type: input.type,
              icon: input.icon,
              color: input.color,
              parentId: nextParentId,
              groupId: nextParentId ? undefined : input.groupId || undefined,
            }
          }
          if (adoptId && c.id === adoptId) {
            return {
              ...c,
              parentId: id,
              groupId: undefined,
            }
          }
          return c
        }),
      }
    })
  }, [])

  const deleteCategory = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,

      categories: prev.categories.filter((c) => c.id !== id && c.parentId !== id),
    }))
  }, [])

  const moveCategory = useCallback(
    (type: CategoryType, parentId: string | undefined, from: number, to: number) => {
    setData((prev) => {
      const sorted = [...prev.categories].sort((a, b) => a.sortOrder - b.sortOrder)
      const sub = sorted.filter(
        (c) => c.type === type && (c.parentId ?? null) === (parentId ?? null),
      )
      if (from === to) return prev
      if (from < 0 || to < 0 || from >= sub.length || to >= sub.length) return prev
      const [moved] = sub.splice(from, 1)
      sub.splice(to, 0, moved)
      const orderMap = new Map(sub.map((c, i) => [c.id, i]))
      return {
        ...prev,
        categories: prev.categories.map((c) =>
          orderMap.has(c.id) ? { ...c, sortOrder: orderMap.get(c.id) as number } : c,
        ),
      }
    })
    },
    [],
  )

  const homeCategoriesOf = useCallback(
    (type: CategoryType): Category[] => {
      const ids = resolveHomeIds(data.categories, data.homeCategoryIds, type)
      const byId = new Map(data.categories.map((c) => [c.id, c]))
      return ids.map((id) => byId.get(id)).filter((c): c is Category => !!c)
    },
    [data.categories, data.homeCategoryIds],
  )

  const placeHomeCategory = useCallback(
    (type: CategoryType, sourceId: string, targetSlotId: string) => {
      if (sourceId === targetSlotId) return
      setData((prev) => {
        const expIds = resolveHomeIds(prev.categories, prev.homeCategoryIds, 'expense')
        const incIds = resolveHomeIds(prev.categories, prev.homeCategoryIds, 'income')
        const current = type === 'expense' ? [...expIds] : [...incIds]
        const targetIdx = current.indexOf(targetSlotId)
        if (targetIdx < 0) return prev
        const sourceIdx = current.indexOf(sourceId)
        if (sourceIdx >= 0) {
          ;[current[sourceIdx], current[targetIdx]] = [current[targetIdx], current[sourceIdx]]
        } else {
          current[targetIdx] = sourceId
        }
        return {
          ...prev,
          homeCategoryIds: {
            expense: type === 'expense' ? current : expIds,
            income: type === 'income' ? current : incIds,
          },
        }
      })
    },
    [],
  )

  const swapCategory = useCallback((type: CategoryType, idA: string, idB: string) => {
    if (idA === idB) return
    setData((prev) => {
      const pinned: Record<CategoryType, string[]> = {
        expense: resolveHomeIds(prev.categories, prev.homeCategoryIds, 'expense'),
        income: resolveHomeIds(prev.categories, prev.homeCategoryIds, 'income'),
      }
      const roots = [...prev.categories]
        .filter((c) => c.type === type && !c.parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
      const idxA = roots.findIndex((c) => c.id === idA)
      const idxB = roots.findIndex((c) => c.id === idB)
      if (idxA < 0 || idxB < 0) return prev
      const next = [...roots]
      ;[next[idxA], next[idxB]] = [next[idxB], next[idxA]]
      const orderMap = new Map(next.map((c, i) => [c.id, i]))
      return {
        ...prev,
        homeCategoryIds: pinned,
        categories: prev.categories.map((c) =>
          orderMap.has(c.id) ? { ...c, sortOrder: orderMap.get(c.id) as number } : c,
        ),
      }
    })
  }, [])

  const moveRootInGroup = useCallback(
    (type: CategoryType, groupId: string | undefined, from: number, to: number) => {
      setData((prev) => {
        const pinned: Record<CategoryType, string[]> = {
          expense: resolveHomeIds(prev.categories, prev.homeCategoryIds, 'expense'),
          income: resolveHomeIds(prev.categories, prev.homeCategoryIds, 'income'),
        }
        const roots = [...prev.categories]
          .filter((c) => c.type === type && !c.parentId)
          .sort((a, b) => a.sortOrder - b.sortOrder)
        const inGroup = roots.filter((c) => (c.groupId ?? null) === (groupId ?? null))
        if (from === to) return prev
        if (from < 0 || to < 0 || from >= inGroup.length || to >= inGroup.length) return prev

        const next = [...inGroup]
        const [moved] = next.splice(from, 1)
        next.splice(to, 0, moved)

        const groupIds = new Set(inGroup.map((c) => c.id))
        const rebuilt: Category[] = []
        let cursor = 0
        for (const c of roots) {
          rebuilt.push(groupIds.has(c.id) ? next[cursor++] : c)
        }
        const orderMap = new Map(rebuilt.map((c, i) => [c.id, i]))
        return {
          ...prev,
          homeCategoryIds: pinned,
          categories: prev.categories.map((c) =>
            orderMap.has(c.id) && c.type === type && !c.parentId
              ? { ...c, sortOrder: orderMap.get(c.id) as number }
              : c,
          ),
        }
      })
    },
    [],
  )

  const countTransactionsOfWallet = useCallback(
    (id: string) => {
      const ids = new Set([id, ...data.wallets.filter((w) => w.parentId === id).map((w) => w.id)])
      return data.transactions.filter(
        (tx) => ids.has(tx.walletId) || (tx.toWalletId !== undefined && ids.has(tx.toWalletId)),
      ).length
    },
    [data.transactions, data.wallets],
  )

  const countTransactionsOfCategory = useCallback(
    (id: string) => {
      const ids = new Set([id, ...data.categories.filter((c) => c.parentId === id).map((c) => c.id)])
      return data.transactions.filter((tx) => tx.categoryId && ids.has(tx.categoryId)).length
    },
    [data.transactions, data.categories],
  )

  const replaceAll = useCallback((next: LedgerData) => {
    setData({
      wallets: next.wallets,
      walletGroups:
        next.walletGroups && next.walletGroups.length > 0
          ? next.walletGroups
          : DEFAULT_WALLET_GROUPS.map((g) => ({ ...g })),
      groups: next.groups,
      categories: next.categories,
      transactions: next.transactions,
      homeCategoryIds: next.homeCategoryIds,
      homeWalletIds: next.homeWalletIds,
    })
  }, [])

  const clearTransactions = useCallback(() => {
    setData((prev) => ({ ...prev, transactions: [] }))
  }, [])

  const resetToDefault = useCallback(() => {
    clearWalletMemories()
    setData(createInitialData())
  }, [])

  const loadDemo = useCallback(() => {
    setData(createDemoData())
  }, [])

  const snapshot = useCallback(
    (): LedgerData => ({
      wallets: data.wallets,
      walletGroups: data.walletGroups ?? DEFAULT_WALLET_GROUPS.map((g) => ({ ...g })),
      groups: data.groups,
      categories: data.categories,
      transactions: data.transactions,
      homeCategoryIds: data.homeCategoryIds,
      homeWalletIds: data.homeWalletIds,
    }),
    [data],
  )

  const value = useMemo<LedgerContextValue>(
    () => ({
      wallets: sortByOrder(data.wallets),
      walletGroups: sortByOrder(data.walletGroups ?? DEFAULT_WALLET_GROUPS),
      groups: sortByOrder(data.groups),
      categories: sortByOrder(data.categories),
      transactions: data.transactions,
      balances,
      totalAssets,
      walletById,
      categoryById,
      balanceOf,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addWallet,
      updateWallet,
      deleteWallet,
      setWalletArchived,
      moveWallet,
      homeWallets,
      placeHomeWallet,
      swapWalletInGroup,
      moveWalletRootInGroup,
      moveChildWallet,
      addWalletGroup,
      updateWalletGroup,
      deleteWalletGroup,
      moveWalletGroup,
      addGroup,
      updateGroup,
      deleteGroup,
      moveGroup,
      addCategory,
      updateCategory,
      deleteCategory,
      moveCategory,
      homeCategoriesOf,
      placeHomeCategory,
      swapCategory,
      moveRootInGroup,
      countTransactionsOfWallet,
      countTransactionsOfCategory,
      replaceAll,
      clearTransactions,
      resetToDefault,
      loadDemo,
      snapshot,
    }),
    [
      data,
      balances,
      totalAssets,
      walletById,
      categoryById,
      balanceOf,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addWallet,
      updateWallet,
      deleteWallet,
      setWalletArchived,
      moveWallet,
      homeWallets,
      placeHomeWallet,
      swapWalletInGroup,
      moveWalletRootInGroup,
      moveChildWallet,
      addWalletGroup,
      updateWalletGroup,
      deleteWalletGroup,
      moveWalletGroup,
      addGroup,
      updateGroup,
      deleteGroup,
      moveGroup,
      addCategory,
      updateCategory,
      deleteCategory,
      moveCategory,
      homeCategoriesOf,
      placeHomeCategory,
      swapCategory,
      moveRootInGroup,
      countTransactionsOfWallet,
      countTransactionsOfCategory,
      replaceAll,
      clearTransactions,
      resetToDefault,
      loadDemo,
      snapshot,
    ],
  )

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>
}
