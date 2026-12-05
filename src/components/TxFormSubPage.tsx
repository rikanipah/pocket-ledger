import { useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Settings2,
  Wallet as WalletIcon,
} from 'lucide-react'
import type { Category, CategoryType, Transaction } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import type { TransactionInput } from '../store/useLedgerStore'
import { centsToInput, formatAmount, parseYuanToCents, toCents, toYuan } from '../lib/money'
import { formatDateTime, nowISO } from '../lib/date'
import {
  getCategoryLastWalletId,
  getLastWalletId,
  setCategoryLastWalletId,
  setLastWalletId,
} from '../store/storage'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { SubPage } from './SubPage'
import { Sheet } from './Sheet'
import { AmountKeypadSheet } from './AmountKeypadSheet'
import { WalletSelectSheet } from './WalletSelectSheet'
import { CategoryManageSheet } from './CategoryManageSheet'
import { DateTimePickerSheet } from './DateTimePickerSheet'
import { Button, IconBubble, Segmented } from './ui'

function formatDisplayYuan(raw: string): string {
  const cents = parseYuanToCents(raw)
  if (cents === null || cents <= 0) return '0.00'
  return formatAmount(cents)
}

export function TxFormSubPage({
  open,
  mode,
  initialCategoryId,
  editing,
  onClose,
  onSubmit,
}: {
  open: boolean
  mode: CategoryType
  initialCategoryId?: string
  editing?: Transaction | null
  onClose: () => void
  onSubmit: (input: TransactionInput) => void
}) {
  const {
    categories,
    groups: allGroups,
    wallets,
    homeWallets,
    walletById,
    categoryById,
    balanceOf,
  } = useLedger()

  const activeWallets = useMemo(() => wallets.filter((w) => !w.archived), [wallets])

  const [type, setType] = useState<CategoryType>(() =>
    editing ? (editing.type === 'income' ? 'income' : 'expense') : mode,
  )
  const [amount, setAmount] = useState(() =>
    editing ? centsToInput(toCents(editing.amount)) : '',
  )
  const [categoryId, setCategoryId] = useState(() =>
    editing ? (editing.categoryId ?? '') : (initialCategoryId ?? ''),
  )
  const [walletId, setWalletId] = useState(() => {
    if (editing) return editing.walletId
    const remembered = initialCategoryId
      ? getCategoryLastWalletId(initialCategoryId)
      : getLastWalletId()
    const firstOrdered = homeWallets()[0]?.id
    return (
      activeWallets.find((w) => w.id === remembered)?.id ??
      firstOrdered ??
      activeWallets[0]?.id ??
      ''
    )
  })
  const [note, setNote] = useState(() => (editing ? editing.note : ''))
  const [timeMode, setTimeMode] = useState<'now' | 'custom'>(() => (editing ? 'custom' : 'now'))
  const [customISO, setCustomISO] = useState(() => (editing ? editing.timestamp : nowISO()))

  const [keypadOpen, setKeypadOpen] = useState(false)
  const [catPickerOpen, setCatPickerOpen] = useState(false)
  const [walletPickerOpen, setWalletPickerOpen] = useState(false)
  const [timePickerOpen, setTimePickerOpen] = useState(false)

  const [prevSync, setPrevSync] = useState({
    open,
    editingId: editing?.id,
    initialCategoryId,
    mode,
  })

  const syncChanged =
    prevSync.open !== open ||
    prevSync.editingId !== editing?.id ||
    prevSync.initialCategoryId !== initialCategoryId ||
    prevSync.mode !== mode

  if (syncChanged) {
    setPrevSync({ open, editingId: editing?.id, initialCategoryId, mode })
    if (open) {
      setKeypadOpen(false)
      setCatPickerOpen(false)
      setWalletPickerOpen(false)
      setTimePickerOpen(false)

      if (editing) {
        setType(editing.type === 'income' ? 'income' : 'expense')
        setAmount(centsToInput(toCents(editing.amount)))
        setCategoryId(editing.categoryId ?? '')
        setWalletId(editing.walletId)
        setNote(editing.note)
        setTimeMode('custom')
        setCustomISO(editing.timestamp)
      } else {
        setType(mode)
        setAmount('')
        setCategoryId(initialCategoryId ?? '')

        const remembered = initialCategoryId
          ? getCategoryLastWalletId(initialCategoryId)
          : getLastWalletId()
        const firstOrdered = homeWallets()[0]?.id
        const fallback =
          activeWallets.find((w) => w.id === remembered)?.id ??
          firstOrdered ??
          activeWallets[0]?.id ??
          ''
        setWalletId(fallback)
        setNote('')
        setTimeMode('now')
        setCustomISO(nowISO())
      }
    }
  }

  const selectedCat = categoryId ? categoryById(categoryId) : undefined
  const rootCat = selectedCat?.parentId ? categoryById(selectedCat.parentId) : selectedCat
  const subCategories = useMemo(
    () => (rootCat ? categories.filter((c) => c.parentId === rootCat.id) : []),
    [categories, rootCat],
  )
  const selectedWallet = walletById(walletId)
  const rootWallet = selectedWallet?.parentId
    ? walletById(selectedWallet.parentId)
    : selectedWallet
  const subWallets = useMemo(
    () => (rootWallet ? activeWallets.filter((w) => w.parentId === rootWallet.id) : []),
    [activeWallets, rootWallet],
  )

  const handleTypeChange = (nextType: CategoryType) => {
    if (nextType === type) return
    setType(nextType)
    if (!categoryId) return
    const first = categories.find((c) => c.type === nextType && !c.parentId)
    setCategoryId(first?.id ?? '')
  }

  const save = () => {
    const cents = parseYuanToCents(amount)
    if (cents === null || cents <= 0) {
      toast('请点击金额输入有效数字')
      return
    }
    if (!walletId) {
      toast('请选择钱包')
      return
    }
    if (!categoryId) {
      toast('请选择分类')
      return
    }
    if (!editing) {
      if (initialCategoryId) {
        setCategoryLastWalletId(categoryId, walletId, rootCat?.id)
      } else {
        setLastWalletId(walletId)
      }
    }
    onSubmit({
      type,
      amount: toYuan(cents),
      categoryId,
      walletId,
      note: note.trim(),
      timestamp: timeMode === 'now' ? nowISO() : customISO,
    })
  }

  const catLabel = selectedCat
    ? selectedCat.parentId && rootCat
      ? `${rootCat.name} · ${selectedCat.name}`
      : selectedCat.name
    : '选择分类'

  const anySheetOpen = keypadOpen || catPickerOpen || walletPickerOpen || timePickerOpen
  const accent = type === 'expense' ? '#F43F5E' : '#10B981'

  return (
    <>
      <SubPage
        open={open}
        onBack={onClose}
        title={editing ? '编辑流水' : type === 'expense' ? '记一笔支出' : '记一笔收入'}
        zIndexClass="z-20"
        disableEsc={anySheetOpen}
        footer={
          <div className="flex gap-2">
            <Button variant="soft" onClick={onClose} className="flex-1">
              取消
            </Button>
            <Button onClick={save} className="flex-1">
              {editing ? '保存修改' : '确认记账'}
            </Button>
          </div>
        }
      >
        <Segmented
          value={type}
          onChange={handleTypeChange}
          activeColor={accent}
          options={[
            { value: 'expense', label: '支出' },
            { value: 'income', label: '收入' },
          ]}
        />

        <button
          type="button"
          onClick={() => setKeypadOpen(true)}
          className="mt-3 block w-full rounded-2xl border border-line/70 bg-white px-4 py-4 text-left transition active:scale-[0.99] active:bg-canvas/50"
        >
          <p className="text-[11px] font-medium text-ink-mute">金额</p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-[20px] font-semibold" style={{ color: accent }}>
              {type === 'expense' ? '-¥' : '+¥'}
            </span>
            <span
              className={`text-[32px] font-bold tracking-tight tabular-nums ${
                amount ? 'text-ink' : 'text-ink-mute/50'
              }`}
            >
              {formatDisplayYuan(amount)}
            </span>
          </div>
        </button>

        <div className="mt-3 overflow-hidden rounded-2xl border border-line/70 bg-white">

          <button
            type="button"
            onClick={() => setCatPickerOpen(true)}
            className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="w-11 shrink-0 text-[12.5px] text-ink-mute">分类</span>
            <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
              {selectedCat && (
                <IconBubble
                  icon={resolveIcon(selectedCat.icon)}
                  color={selectedCat.color}
                  size="sm"
                />
              )}
              <span className="truncate text-[13.5px] font-medium text-ink">{catLabel}</span>
            </span>
            <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
          </button>

          {rootCat && subCategories.length > 0 && (
            <div className="border-t border-line/60 bg-canvas/40 px-3.5 py-2.5">
              <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setCategoryId(rootCat.id)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-95 ${
                    categoryId === rootCat.id
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-white text-ink-soft'
                  }`}
                >
                  不分类
                </button>
                {subCategories.map((sub) => {
                  const active = categoryId === sub.id
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setCategoryId(sub.id)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-95 ${
                        active
                          ? 'border-ink bg-ink text-white'
                          : 'border-line bg-white text-ink-soft'
                      }`}
                    >
                      {sub.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setWalletPickerOpen(true)}
            className="flex w-full items-center gap-3 border-t border-line/60 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="w-11 shrink-0 text-[12.5px] text-ink-mute">钱包</span>
            <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
              {selectedWallet ? (
                <>
                  <IconBubble
                    icon={resolveIcon(selectedWallet.icon)}
                    color={selectedWallet.color}
                    size="sm"
                  />
                  <span className="truncate text-[13.5px] font-medium text-ink">
                    {selectedWallet.name}
                  </span>
                  <span className="shrink-0 text-[11.5px] tabular-nums text-ink-mute">
                    ¥{formatAmount(balanceOf(selectedWallet.id))}
                  </span>
                </>
              ) : (
                <>
                  <WalletIcon size={15} className="text-ink-mute" />
                  <span className="text-[13.5px] text-ink-mute">选择钱包</span>
                </>
              )}
            </span>
            <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
          </button>

          {rootWallet && subWallets.length > 0 && (
            <div className="border-t border-line/60 bg-canvas/40 px-3.5 py-2.5">
              <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setWalletId(rootWallet.id)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-95 ${
                    walletId === rootWallet.id
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-white text-ink-soft'
                  }`}
                >
                  {rootWallet.name}
                </button>
                {subWallets.map((sub) => {
                  const active = walletId === sub.id
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setWalletId(sub.id)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-95 ${
                        active
                          ? 'border-ink bg-ink text-white'
                          : 'border-line bg-white text-ink-soft'
                      }`}
                    >
                      {sub.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setTimePickerOpen(true)}
            className="flex w-full items-center gap-3 border-t border-line/60 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="w-11 shrink-0 text-[12.5px] text-ink-mute">时间</span>
            <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-[13px] font-medium tabular-nums text-ink">
              <Clock size={14} className="shrink-0 text-ink-mute" />
              {timeMode === 'now' ? '现在' : formatDateTime(customISO)}
            </span>
            <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
          </button>

          <div className="flex items-center gap-3 border-t border-line/60 px-3.5 py-3">
            <span className="w-11 shrink-0 text-[12.5px] text-ink-mute">备注</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="添加备注（可选）"
              maxLength={40}
              className="min-w-0 flex-1 bg-transparent text-right text-[13.5px] text-ink outline-none placeholder:text-ink-mute"
            />
          </div>
        </div>
      </SubPage>

      <AmountKeypadSheet
        open={keypadOpen}
        type={type}
        value={amount}
        onClose={() => setKeypadOpen(false)}
        onConfirm={(next) => setAmount(next)}
      />

      <FormCategorySelectSheet
        open={catPickerOpen}
        type={type}
        value={categoryId}
        groups={allGroups}
        categories={categories}
        onClose={() => setCatPickerOpen(false)}
        onSelect={(id) => {
          setCategoryId(id)
          setCatPickerOpen(false)
        }}
      />

      <WalletSelectSheet
        open={walletPickerOpen}
        value={walletId}
        onClose={() => setWalletPickerOpen(false)}
        onSelect={(id) => setWalletId(id)}
      />

      <DateTimePickerSheet
        open={timePickerOpen}
        value={customISO}
        onClose={() => setTimePickerOpen(false)}
        onChange={(iso) => {
          setCustomISO(iso)
          setTimeMode('custom')
        }}
      />
    </>
  )
}

function FormCategorySelectSheet({
  open,
  type,
  value,
  groups: allGroups,
  categories,
  onClose,
  onSelect,
}: {
  open: boolean
  type: CategoryType
  value: string
  groups: { id: string; name: string; type: CategoryType; sortOrder: number }[]
  categories: Category[]
  onClose: () => void
  onSelect: (id: string) => void
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [openRoot, setOpenRoot] = useState<string | null>(null)
  const [manageOpen, setManageOpen] = useState(false)

  const groups = useMemo(
    () => allGroups.filter((g) => g.type === type).sort((a, b) => a.sortOrder - b.sortOrder),
    [allGroups, type],
  )
  const roots = useMemo(
    () => categories.filter((c) => c.type === type && !c.parentId),
    [categories, type],
  )
  const childrenOf = useMemo(() => {
    const map = new Map<string, Category[]>()
    for (const c of categories) {
      if (!c.parentId || c.type !== type) continue
      const list = map.get(c.parentId)
      if (list) list.push(c)
      else map.set(c.parentId, [c])
    }
    return map
  }, [categories, type])

  const sections = useMemo(() => {
    const validIds = new Set(groups.map((g) => g.id))
    const otherGroup = groups.find((g) => g.name === '其他' || g.name === '其他收入')
    const grouped = groups
      .map((g) => ({
        id: g.id,
        name: g.name,
        items: roots.filter((c) => {
          if (c.groupId && validIds.has(c.groupId)) return c.groupId === g.id
          return otherGroup ? g.id === otherGroup.id : false
        }),
      }))
      .filter((s) => s.items.length > 0)
    if (!otherGroup) {
      const rest = roots.filter((c) => !c.groupId || !validIds.has(c.groupId))
      if (rest.length > 0) grouped.push({ id: '__other__', name: '其他', items: rest })
    }
    return grouped
  }, [groups, roots])

  return (
    <>
      <Sheet
        open={open && !manageOpen}
        onClose={onClose}
        title="选择分类"
        fullHeight
        footer={
          <Button variant="soft" onClick={() => setManageOpen(true)} className="w-full">
            <Settings2 size={15} />
            去管理分类
          </Button>
        }
      >
      <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
        {sections.map((section, idx) => {
          const isOpen = openGroup === section.id || (openGroup === null && idx === 0)
          return (
            <div key={section.id} className={idx === 0 ? '' : 'border-t border-line/60'}>
              <button
                type="button"
                onClick={() =>
                  setOpenGroup((prev) =>
                    prev === section.id || (prev === null && idx === 0) ? '__none__' : section.id,
                  )
                }
                className="flex w-full items-center gap-2 px-3.5 py-3 text-left transition active:bg-canvas"
              >
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                  {section.name}
                </span>
                <span className="shrink-0 text-[10.5px] tabular-nums text-ink-mute">
                  {section.items.length} 个分类
                </span>
                <ChevronDown
                  size={15}
                  className={`shrink-0 text-ink-mute transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-line/60 bg-canvas/40">
                  {section.items.map((root, rIdx) => {
                    const kids = childrenOf.get(root.id) ?? []
                    const isRootOpen = openRoot === root.id
                    const selected = value === root.id
                    return (
                      <div key={root.id} className={rIdx === 0 ? '' : 'border-t border-line/50'}>
                        <div className="flex items-center gap-2 px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => onSelect(root.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition active:opacity-70"
                          >
                            <IconBubble
                              icon={resolveIcon(root.icon)}
                              color={root.color}
                              size="sm"
                            />
                            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                              {root.name}
                            </span>
                            {selected && <Check size={15} className="shrink-0 text-ink" />}
                          </button>
                          {kids.length > 0 && (
                            <button
                              type="button"
                              aria-label="展开小类"
                              onClick={() =>
                                setOpenRoot((prev) => (prev === root.id ? null : root.id))
                              }
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-mute transition active:bg-white"
                            >
                              <ChevronDown
                                size={14}
                                className={`transition-transform ${
                                  isRootOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {kids.length > 0 && isRootOpen && (
                          <div className="border-t border-line/40 bg-white/60">
                            {kids.map((child, cIdx) => {
                              const childSelected = value === child.id
                              return (
                                <button
                                  key={child.id}
                                  type="button"
                                  onClick={() => onSelect(child.id)}
                                  className={`flex w-full items-center gap-2.5 py-2.5 pr-3 pl-10 text-left transition active:bg-canvas ${
                                    cIdx === 0 ? '' : 'border-t border-line/40'
                                  }`}
                                >
                                  <IconBubble
                                    icon={resolveIcon(child.icon)}
                                    color={child.color}
                                    size="sm"
                                  />
                                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-soft">
                                    {child.name}
                                  </span>
                                  {childSelected && (
                                    <Check size={14} className="shrink-0 text-ink" />
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
      </Sheet>

      <CategoryManageSheet
        open={manageOpen}
        initialType={type}
        directGroup
        onClose={() => setManageOpen(false)}
      />
    </>
  )
}
