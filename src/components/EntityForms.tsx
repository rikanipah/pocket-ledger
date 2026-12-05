import { useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Plus } from 'lucide-react'
import type { Category, CategoryType, Wallet } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { parseYuanToCents, centsToInput, formatMoney, toCents, toYuan } from '../lib/money'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { Sheet } from './Sheet'
import { Button, FieldRow, IconBubble, TextInput } from './ui'
import { IconColorPicker } from './IconPicker'

interface GroupOption {
  id: string
  name: string
  count: number
}

function GroupPickerSheet({
  open,
  title,
  unitLabel,
  options,
  allowUngrouped,
  ungroupedCount = 0,
  selectedId,
  onSelect,
  onCreateGroup,
  onClose,
}: {
  open: boolean
  title: string
  unitLabel: string
  options: GroupOption[]
  allowUngrouped?: boolean
  ungroupedCount?: number
  selectedId: string
  onSelect: (id: string) => void
  onCreateGroup: (name: string) => string | null
  onClose: () => void
}) {
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [prevOpen, setPrevOpen] = useState(open)

  if (prevOpen !== open) {
    setPrevOpen(open)
    if (!open) {
      setCreating(false)
      setNewName('')
    }
  }

  const submitCreate = () => {
    const trimmed = newName.trim()
    if (!trimmed) {
      toast('请填写分组名称')
      return
    }
    const createdId = onCreateGroup(trimmed)
    if (createdId) {
      onSelect(createdId)
      setCreating(false)
      setNewName('')
      onClose()
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
        {options.map((group, idx) => {
          const active = selectedId === group.id
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => {
                onSelect(group.id)
                onClose()
              }}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left active:bg-canvas ${
                idx === 0 ? '' : 'border-t border-line/60'
              } ${active ? 'bg-canvas/70' : ''}`}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium text-ink">{group.name}</p>
                <p className="mt-0.5 text-[11px] text-ink-mute">
                  {group.count} 个{unitLabel}
                </p>
              </div>
              {active && <Check size={16} strokeWidth={2.4} className="shrink-0 text-ink" />}
            </button>
          )
        })}

        {allowUngrouped && (
          <button
            type="button"
            onClick={() => {
              onSelect('')
              onClose()
            }}
            className={`flex w-full items-center gap-3 px-4 py-3 text-left active:bg-canvas ${
              options.length > 0 ? 'border-t border-line/60' : ''
            } ${selectedId === '' ? 'bg-canvas/70' : ''}`}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium text-ink">未分组</p>
              <p className="mt-0.5 text-[11px] text-ink-mute">
                {ungroupedCount} 个{unitLabel}
              </p>
            </div>
            {selectedId === '' && (
              <Check size={16} strokeWidth={2.4} className="shrink-0 text-ink" />
            )}
          </button>
        )}
      </div>

      {!creating ? (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-line/70 bg-white py-3 text-[13px] font-medium text-ink-soft active:bg-canvas"
        >
          <Plus size={15} />
          新增分组
        </button>
      ) : (
        <div className="mt-3 rounded-2xl border border-line/70 bg-white p-3">
          <div className="flex items-center gap-2">
            <TextInput
              value={newName}
              onChange={setNewName}
              placeholder="输入新分组名称"
              maxLength={10}
              className="flex-1"
            />
            <Button onClick={submitCreate} className="shrink-0 !px-3.5 !py-2 !text-[12.5px]">
              确定
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}

interface HierarchyNode {
  id: string
  name: string
  icon: string
  color: string
  parentId?: string
  groupId?: string
  subtitle?: string
}

interface HierarchySection {
  id: string
  name: string
  roots: HierarchyNode[]
}

function HierarchyPickerSheet({
  open,
  title,
  unitLabel,
  currentId,
  currentHasChildren,
  sections,
  childrenMap,
  onPickChildOf,
  onPickSiblingOf,
  onPickParentOf,
  onClose,
}: {
  open: boolean
  title: string
  unitLabel: string
  currentId: string
  currentHasChildren: boolean
  sections: HierarchySection[]
  childrenMap: Map<string, HierarchyNode[]>
  onPickChildOf: (target: HierarchyNode) => void
  onPickSiblingOf: (target: HierarchyNode) => void
  onPickParentOf: (target: HierarchyNode | null) => void
  onClose: () => void
}) {
  const [openGroupId, setOpenGroupId] = useState<string | null>(null)
  const [expandedRootId, setExpandedRootId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [prevOpen, setPrevOpen] = useState(open)

  if (prevOpen !== open) {
    setPrevOpen(open)
    if (open) {
      setOpenGroupId(sections[0]?.id ?? null)
      setExpandedRootId(null)
      setSelectedId(null)
    }
  }

  const allNodes = useMemo(() => {
    const map = new Map<string, HierarchyNode>()
    for (const sec of sections) {
      for (const root of sec.roots) {
        map.set(root.id, root)
        for (const kid of childrenMap.get(root.id) ?? []) {
          map.set(kid.id, kid)
        }
      }
    }
    return map
  }, [sections, childrenMap])

  const selected = selectedId ? (allNodes.get(selectedId) ?? null) : null
  const selectedHasChildren = selected ? (childrenMap.get(selected.id)?.length ?? 0) > 0 : false

  const handleAsChild = () => {
    if (!selected) {
      toast(`请先选择一个目标${unitLabel}`)
      return
    }
    if (currentHasChildren) {
      toast(`当前${unitLabel}已有子级，无法降为子级`)
      return
    }
    onPickChildOf(selected)
    onClose()
  }

  const handleAsSibling = () => {
    if (!selected) {
      toast(`请先选择一个目标${unitLabel}`)
      return
    }
    if (selected.parentId && currentHasChildren) {
      toast(`当前${unitLabel}已有子级，无法移入子级列表`)
      return
    }
    onPickSiblingOf(selected)
    onClose()
  }

  const handleAsParent = () => {
    if (selected && selectedHasChildren) {
      toast(`目标${unitLabel}已有子级，无法作为其父级`)
      return
    }
    onPickParentOf(selected)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      fullHeight
      footer={
        <div className="grid grid-cols-3 gap-2">
          <Button
            variant="soft"
            onClick={handleAsChild}
            disabled={!selected || currentHasChildren}
            className="w-full !px-2 !py-2.5 !text-[12.5px]"
          >
            作为子级
          </Button>
          <Button
            variant="soft"
            onClick={handleAsSibling}
            disabled={!selected || (Boolean(selected?.parentId) && currentHasChildren)}
            className="w-full !px-2 !py-2.5 !text-[12.5px]"
          >
            作为同级
          </Button>
          <Button
            onClick={handleAsParent}
            disabled={Boolean(selected && selectedHasChildren)}
            className="w-full !px-2 !py-2.5 !text-[12.5px]"
          >
            作为父级
          </Button>
        </div>
      }
    >
      <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
        {sections.map((section, sIdx) => {
          const isOpen = openGroupId === section.id
          const visibleRoots = section.roots.filter((r) => r.id !== currentId)
          return (
            <div key={section.id} className={sIdx === 0 ? '' : 'border-t border-line/60'}>
              <button
                type="button"
                onClick={() => {
                  setOpenGroupId((prev) => (prev === section.id ? null : section.id))
                  setExpandedRootId(null)
                }}
                className="flex w-full items-center justify-between px-4 py-3 text-left active:bg-canvas"
              >
                <span className="text-[13px] font-medium text-ink">{section.name}</span>
                <span className="flex items-center gap-1.5 text-[11px] text-ink-mute">
                  {visibleRoots.length} 个{unitLabel}
                  <ChevronDown
                    size={14}
                    className={isOpen ? 'rotate-180' : ''}
                  />
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-line/50">
                  {visibleRoots.length === 0 ? (
                    <p className="px-4 py-3 text-[12px] text-ink-mute">该分组暂无可选{unitLabel}</p>
                  ) : (
                    visibleRoots.map((root, rIdx) => {
                      const kids = (childrenMap.get(root.id) ?? []).filter(
                        (k) => k.id !== currentId,
                      )
                      const isRootSelected = selectedId === root.id
                      const isRootExpanded = expandedRootId === root.id
                      return (
                        <div
                          key={root.id}
                          className={rIdx === 0 ? '' : 'border-t border-line/40'}
                        >
                          <div
                            className={`flex items-center gap-2 px-3.5 py-2.5 ${
                              isRootSelected ? 'bg-canvas' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedId((prev) => (prev === root.id ? null : root.id))
                              }
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <IconBubble
                                icon={resolveIcon(root.icon)}
                                color={root.color}
                                size="sm"
                              />
                              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                                {root.name}
                              </span>
                              {root.subtitle && (
                                <span className="shrink-0 text-[11.5px] tabular-nums text-ink-mute">
                                  {root.subtitle}
                                </span>
                              )}
                              {isRootSelected && (
                                <Check
                                  size={15}
                                  strokeWidth={2.5}
                                  className="shrink-0 text-ink"
                                />
                              )}
                            </button>
                            {kids.length > 0 && (
                              <button
                                type="button"
                                aria-label="展开子级"
                                onClick={() =>
                                  setExpandedRootId((prev) =>
                                    prev === root.id ? null : root.id,
                                  )
                                }
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-mute active:bg-canvas"
                              >
                                <ChevronDown
                                  size={14}
                                  className={isRootExpanded ? 'rotate-180' : ''}
                                />
                              </button>
                            )}
                          </div>

                          {kids.length > 0 && isRootExpanded && (
                            <div className="border-t border-line/40 bg-canvas/35 pl-8">
                              {kids.map((kid, kIdx) => {
                                const isKidSelected = selectedId === kid.id
                                return (
                                  <button
                                    key={kid.id}
                                    type="button"
                                    onClick={() =>
                                      setSelectedId((prev) => (prev === kid.id ? null : kid.id))
                                    }
                                    className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left ${
                                      kIdx === 0 ? '' : 'border-t border-line/40'
                                    } ${isKidSelected ? 'bg-canvas' : ''}`}
                                  >
                                    <IconBubble
                                      icon={resolveIcon(kid.icon)}
                                      color={kid.color}
                                      size="sm"
                                    />
                                    <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">
                                      {kid.name}
                                    </span>
                                    {kid.subtitle && (
                                      <span className="shrink-0 text-[11px] tabular-nums text-ink-mute">
                                        {kid.subtitle}
                                      </span>
                                    )}
                                    {isKidSelected && (
                                      <Check
                                        size={14}
                                        strokeWidth={2.5}
                                        className="shrink-0 text-ink"
                                      />
                                    )}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

export function WalletFormSheet({
  open,
  wallet,
  defaultParentId,
  defaultGroupId,
  onClose,
}: {
  open: boolean
  wallet?: Wallet | null

  defaultParentId?: string

  defaultGroupId?: string
  onClose: () => void
}) {
  const {
    wallets,
    addWallet,
    updateWallet,
    addWalletGroup,
    balanceOf,
    countTransactionsOfWallet,
    walletGroups,
  } = useLedger()
  const [name, setName] = useState('')
  const [balance, setBalance] = useState('0')
  const [icon, setIcon] = useState('Wallet')
  const [color, setColor] = useState('#6366F1')
  const [groupId, setGroupId] = useState('')
  const [parentId, setParentId] = useState('')
  const [adoptChildId, setAdoptChildId] = useState('')
  const [groupPickerOpen, setGroupPickerOpen] = useState(false)
  const [hierarchyPickerOpen, setHierarchyPickerOpen] = useState(false)
  const [prevSync, setPrevSync] = useState({
    open,
    walletId: wallet?.id,
    defaultParentId,
    defaultGroupId,
  })

  const syncChanged =
    prevSync.open !== open ||
    prevSync.walletId !== wallet?.id ||
    prevSync.defaultParentId !== defaultParentId ||
    prevSync.defaultGroupId !== defaultGroupId

  if (syncChanged) {
    setPrevSync({ open, walletId: wallet?.id, defaultParentId, defaultGroupId })
    if (open) {
      const otherGroup = walletGroups.find((g) => g.name === '其他')
      setGroupPickerOpen(false)
      setHierarchyPickerOpen(false)
      setAdoptChildId('')
      if (wallet) {
        setName(wallet.name)
        setBalance(centsToInput(balanceOf(wallet.id)))
        setIcon(wallet.icon)
        setColor(wallet.color)
        setParentId(wallet.parentId ?? '')
        setGroupId(wallet.groupId ?? otherGroup?.id ?? '')
      } else {
        setName('')
        setBalance('0')
        setIcon('Wallet')
        setColor('#6366F1')
        setParentId(defaultParentId ?? '')
        setGroupId(
          defaultGroupId !== undefined
            ? defaultGroupId
            : (otherGroup?.id ?? walletGroups[0]?.id ?? ''),
        )
      }
    }
  }

  const activeWallets = useMemo(() => wallets.filter((w) => !w.archived), [wallets])
  const hasChildren = useMemo(
    () => (wallet ? activeWallets.some((w) => w.parentId === wallet.id) : false),
    [wallet, activeWallets],
  )

  const walletChildrenMap = useMemo(() => {
    const map = new Map<string, HierarchyNode[]>()
    for (const w of activeWallets) {
      if (!w.parentId) continue
      const node: HierarchyNode = {
        id: w.id,
        name: w.name,
        icon: w.icon,
        color: w.color,
        parentId: w.parentId,
        groupId: w.groupId,
        subtitle: formatMoney(balanceOf(w.id)),
      }
      const list = map.get(w.parentId)
      if (list) list.push(node)
      else map.set(w.parentId, [node])
    }
    return map
  }, [activeWallets, balanceOf])

  const walletSections = useMemo<HierarchySection[]>(() => {
    const roots = activeWallets.filter((w) => !w.parentId)
    const validIds = new Set(walletGroups.map((g) => g.id))
    const otherGroup = walletGroups.find((g) => g.name === '其他')
    const toNode = (w: Wallet): HierarchyNode => ({
      id: w.id,
      name: w.name,
      icon: w.icon,
      color: w.color,
      groupId: w.groupId,
      subtitle: formatMoney(balanceOf(w.id)),
    })
    return walletGroups.map((group) => ({
      id: group.id,
      name: group.name,
      roots: roots
        .filter((w) => {
          if (w.groupId && validIds.has(w.groupId)) return w.groupId === group.id
          return otherGroup ? group.id === otherGroup.id : false
        })
        .map(toNode),
    }))
  }, [activeWallets, walletGroups, balanceOf])

  const groupOptions = useMemo<GroupOption[]>(() => {
    return walletSections.map((sec) => ({
      id: sec.id,
      name: sec.name,
      count: sec.roots.length,
    }))
  }, [walletSections])

  const resolvedParentId = parentId || undefined
  const showHierarchyRow = Boolean(wallet)
  const showGroupRow = !resolvedParentId && (Boolean(wallet) || defaultGroupId === undefined)

  const currentParent = resolvedParentId
    ? activeWallets.find((w) => w.id === resolvedParentId)
    : undefined
  const adoptedTarget = adoptChildId
    ? activeWallets.find((w) => w.id === adoptChildId)
    : undefined
  const currentGroupName =
    walletGroups.find((g) => g.id === groupId)?.name ??
    walletGroups.find((g) => g.name === '其他')?.name ??
    '未分组'

  const hierarchyLabel = currentParent
    ? `${currentParent.name} · 子级`
    : adoptedTarget
      ? `一级钱包 · 含 ${adoptedTarget.name}`
      : '一级钱包'

  const save = () => {
    if (!name.trim()) {
      toast('请填写钱包名称')
      return
    }
    const desired = parseYuanToCents(balance || '0')
    if (desired === null) {
      toast('余额格式不正确')
      return
    }
    const nextInitial = wallet
      ? toYuan(toCents(wallet.initialBalance) + (desired - balanceOf(wallet.id)))
      : toYuan(desired)
    const payload = {
      name,
      initialBalance: nextInitial,
      icon,
      color,
      parentId: resolvedParentId,
      groupId: resolvedParentId ? undefined : groupId || undefined,
      adoptChildId: resolvedParentId ? undefined : adoptChildId || undefined,
    }
    if (wallet) {
      updateWallet(wallet.id, payload)
      toast('钱包已更新')
    } else {
      addWallet(payload)
      toast(resolvedParentId ? '子钱包已添加' : '钱包已添加')
    }
    onClose()
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title={wallet ? '编辑钱包' : resolvedParentId ? '新增子钱包' : '新增一级钱包'}
        footer={
          <Button onClick={save} className="w-full">
            {wallet ? '保存修改' : '添加'}
          </Button>
        }
      >
        <div className="rounded-2xl bg-canvas/60 px-3.5 py-1">
          <FieldRow label="钱包名称">
            <TextInput
              value={name}
              onChange={setName}
              placeholder={resolvedParentId ? '如：招行卡、食堂副卡' : '如：银行卡、饭卡'}
              maxLength={12}
              className="!border-0 !bg-transparent !px-0 !text-right !text-[13.5px] !font-medium"
            />
          </FieldRow>
          <FieldRow label="余额">
            <div className="flex items-center justify-end gap-1">
              <span className="text-[13px] text-ink-mute">¥</span>
              <input
                value={balance}
                onChange={(e) => {
                  const next = e.target.value.replace(/[^\d.-]/g, '')
                  if (/^-?\d*(\.\d{0,6})?$/.test(next)) setBalance(next)
                }}
                inputMode="decimal"
                className="w-32 bg-transparent text-right text-[13.5px] font-medium tabular-nums outline-none"
              />
            </div>
          </FieldRow>
          {showHierarchyRow && (
            <FieldRow label="所属层级">
              <button
                type="button"
                onClick={() => setHierarchyPickerOpen(true)}
                className="flex w-full items-center justify-end gap-1.5 text-[13.5px] font-medium text-ink"
              >
                <span className="truncate">{hierarchyLabel}</span>
                <ChevronRight size={15} className="shrink-0 text-ink-mute" />
              </button>
            </FieldRow>
          )}
          {showGroupRow && walletGroups.length > 0 && (
            <FieldRow label="所属分组">
              <button
                type="button"
                onClick={() => setGroupPickerOpen(true)}
                className="flex w-full items-center justify-end gap-1.5 text-[13.5px] font-medium text-ink"
              >
                <span className="truncate">{currentGroupName}</span>
                <ChevronRight size={15} className="shrink-0 text-ink-mute" />
              </button>
            </FieldRow>
          )}
        </div>

        {wallet && countTransactionsOfWallet(wallet.id) > 0 && (
          <p className="mt-2 px-1 text-[11px] leading-relaxed text-ink-mute">
            该钱包有 {countTransactionsOfWallet(wallet.id)} 笔流水，修改余额或调整层级时历史流水会自动保留。
          </p>
        )}

        <div className="mt-3">
          <IconColorPicker icon={icon} color={color} onIcon={setIcon} onColor={setColor} />
        </div>
      </Sheet>

      <GroupPickerSheet
        open={open && groupPickerOpen}
        title="选择钱包分组"
        unitLabel="钱包"
        options={groupOptions}
        selectedId={groupId}
        onSelect={setGroupId}
        onCreateGroup={(groupName) => {
          const created = addWalletGroup(groupName)
          toast('分组已添加')
          return created.id
        }}
        onClose={() => setGroupPickerOpen(false)}
      />

      {wallet && (
        <HierarchyPickerSheet
          open={open && hierarchyPickerOpen}
          title="选择钱包层级"
          unitLabel="钱包"
          currentId={wallet.id}
          currentHasChildren={hasChildren}
          sections={walletSections}
          childrenMap={walletChildrenMap}
          onPickChildOf={(target) => {
            setParentId(target.parentId ?? target.id)
            setAdoptChildId('')
          }}
          onPickSiblingOf={(target) => {
            if (target.parentId) {
              setParentId(target.parentId)
              setAdoptChildId('')
            } else {
              setParentId('')
              setAdoptChildId('')
              if (target.groupId) setGroupId(target.groupId)
            }
          }}
          onPickParentOf={(target) => {
            setParentId('')
            if (target) {
              const targetRoot = target.parentId
                ? activeWallets.find((w) => w.id === target.parentId)
                : target
              if (targetRoot?.groupId) setGroupId(targetRoot.groupId)
              setAdoptChildId(target.id)
            } else {
              setAdoptChildId('')
            }
          }}
          onClose={() => setHierarchyPickerOpen(false)}
        />
      )}
    </>
  )
}

export function CategoryFormSheet({
  open,
  category,
  type,
  defaultParentId,
  defaultGroupId,
  onClose,
}: {
  open: boolean
  category?: Category | null
  type: CategoryType

  defaultParentId?: string

  defaultGroupId?: string
  onClose: () => void
}) {
  const { categories, addCategory, updateCategory, addGroup, groups: allGroups } = useLedger()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('Tag')
  const [color, setColor] = useState('#64748B')
  const [groupId, setGroupId] = useState('')
  const [parentId, setParentId] = useState('')
  const [adoptChildId, setAdoptChildId] = useState('')
  const [groupPickerOpen, setGroupPickerOpen] = useState(false)
  const [hierarchyPickerOpen, setHierarchyPickerOpen] = useState(false)
  const [prevSync, setPrevSync] = useState({
    open,
    categoryId: category?.id,
    type,
    defaultParentId,
    defaultGroupId,
  })

  const syncChanged =
    prevSync.open !== open ||
    prevSync.categoryId !== category?.id ||
    prevSync.type !== type ||
    prevSync.defaultParentId !== defaultParentId ||
    prevSync.defaultGroupId !== defaultGroupId

  if (syncChanged) {
    setPrevSync({ open, categoryId: category?.id, type, defaultParentId, defaultGroupId })
    if (open) {
      setGroupPickerOpen(false)
      setHierarchyPickerOpen(false)
      setAdoptChildId('')
      if (category) {
        setName(category.name)
        setIcon(category.icon)
        setColor(category.color)
        setParentId(category.parentId ?? '')
        setGroupId(category.groupId ?? '')
      } else {
        setName('')
        setIcon(type === 'expense' ? 'ShoppingBag' : 'Coins')
        setColor(type === 'expense' ? '#F97316' : '#10B981')
        setParentId(defaultParentId ?? '')
        setGroupId(
          defaultGroupId !== undefined
            ? defaultGroupId
            : (allGroups.find((g) => g.type === type)?.id ?? ''),
        )
      }
    }
  }

  const typeGroups = useMemo(
    () => allGroups.filter((g) => g.type === type).sort((a, b) => a.sortOrder - b.sortOrder),
    [allGroups, type],
  )
  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  )
  const hasChildren = useMemo(
    () => (category ? typeCategories.some((c) => c.parentId === category.id) : false),
    [category, typeCategories],
  )

  const categoryChildrenMap = useMemo(() => {
    const map = new Map<string, HierarchyNode[]>()
    for (const c of typeCategories) {
      if (!c.parentId) continue
      const node: HierarchyNode = {
        id: c.id,
        name: c.name,
        icon: c.icon,
        color: c.color,
        parentId: c.parentId,
        groupId: c.groupId,
      }
      const list = map.get(c.parentId)
      if (list) list.push(node)
      else map.set(c.parentId, [node])
    }
    return map
  }, [typeCategories])

  const categorySections = useMemo<HierarchySection[]>(() => {
    const roots = typeCategories.filter((c) => !c.parentId)
    const validIds = new Set(typeGroups.map((g) => g.id))
    const toNode = (c: Category): HierarchyNode => ({
      id: c.id,
      name: c.name,
      icon: c.icon,
      color: c.color,
      groupId: c.groupId,
    })
    const result: HierarchySection[] = typeGroups.map((group) => ({
      id: group.id,
      name: group.name,
      roots: roots.filter((c) => c.groupId === group.id).map(toNode),
    }))
    const ungrouped = roots
      .filter((c) => !c.groupId || !validIds.has(c.groupId))
      .map(toNode)
    if (ungrouped.length > 0) {
      result.push({ id: '__ungrouped__', name: '未分组', roots: ungrouped })
    }
    return result
  }, [typeCategories, typeGroups])

  const groupOptions = useMemo<GroupOption[]>(() => {
    const roots = typeCategories.filter((c) => !c.parentId)
    return typeGroups.map((g) => ({
      id: g.id,
      name: g.name,
      count: roots.filter((c) => c.groupId === g.id).length,
    }))
  }, [typeGroups, typeCategories])

  const ungroupedCount = useMemo(() => {
    const validIds = new Set(typeGroups.map((g) => g.id))
    return typeCategories.filter((c) => !c.parentId && (!c.groupId || !validIds.has(c.groupId)))
      .length
  }, [typeGroups, typeCategories])

  const resolvedParentId = parentId || undefined
  const showHierarchyRow = Boolean(category)
  const showGroupRow = !resolvedParentId && (Boolean(category) || defaultGroupId === undefined)

  const currentParent = resolvedParentId
    ? typeCategories.find((c) => c.id === resolvedParentId)
    : undefined
  const adoptedTarget = adoptChildId
    ? typeCategories.find((c) => c.id === adoptChildId)
    : undefined
  const currentGroupName = typeGroups.find((g) => g.id === groupId)?.name ?? '未分组'

  const hierarchyLabel = currentParent
    ? `${currentParent.name} · 子级`
    : adoptedTarget
      ? `一级分类 · 含 ${adoptedTarget.name}`
      : '一级分类'

  const save = () => {
    if (!name.trim()) {
      toast('请填写分类名称')
      return
    }
    const payload = {
      name,
      type,
      icon,
      color,
      parentId: resolvedParentId,
      groupId: resolvedParentId ? undefined : groupId || undefined,
      adoptChildId: resolvedParentId ? undefined : adoptChildId || undefined,
    }
    if (category) {
      updateCategory(category.id, payload)
      toast('分类已更新')
    } else {
      addCategory(payload)
      toast(resolvedParentId ? '小类已添加' : '分类已添加')
    }
    onClose()
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title={category ? '编辑分类' : resolvedParentId ? '新增小类' : '新增一级分类'}
        footer={
          <Button onClick={save} className="w-full">
            {category ? '保存修改' : '添加'}
          </Button>
        }
      >
        <div className="rounded-2xl bg-canvas/60 px-3.5 py-1">
          <FieldRow label="分类名称">
            <TextInput
              value={name}
              onChange={setName}
              placeholder={
                resolvedParentId
                  ? '如：Claude、早餐'
                  : type === 'expense'
                    ? '如：餐饮、房租'
                    : '如：工资、奖金'
              }
              maxLength={10}
              className="!border-0 !bg-transparent !px-0 !text-right !text-[13.5px] !font-medium"
            />
          </FieldRow>
          {showHierarchyRow && (
            <FieldRow label="所属层级">
              <button
                type="button"
                onClick={() => setHierarchyPickerOpen(true)}
                className="flex w-full items-center justify-end gap-1.5 text-[13.5px] font-medium text-ink"
              >
                <span className="truncate">{hierarchyLabel}</span>
                <ChevronRight size={15} className="shrink-0 text-ink-mute" />
              </button>
            </FieldRow>
          )}
          {showGroupRow && (
            <FieldRow label="所属分组">
              <button
                type="button"
                onClick={() => setGroupPickerOpen(true)}
                className="flex w-full items-center justify-end gap-1.5 text-[13.5px] font-medium text-ink"
              >
                <span className="truncate">{currentGroupName}</span>
                <ChevronRight size={15} className="shrink-0 text-ink-mute" />
              </button>
            </FieldRow>
          )}
        </div>

        <div className="mt-3">
          <IconColorPicker icon={icon} color={color} onIcon={setIcon} onColor={setColor} />
        </div>
      </Sheet>

      <GroupPickerSheet
        open={open && groupPickerOpen}
        title="选择分类分组"
        unitLabel="分类"
        options={groupOptions}
        allowUngrouped
        ungroupedCount={ungroupedCount}
        selectedId={groupId}
        onSelect={setGroupId}
        onCreateGroup={(groupName) => {
          const created = addGroup({ name: groupName, type })
          toast('分组已添加')
          return created.id
        }}
        onClose={() => setGroupPickerOpen(false)}
      />

      {category && (
        <HierarchyPickerSheet
          open={open && hierarchyPickerOpen}
          title="选择分类层级"
          unitLabel="分类"
          currentId={category.id}
          currentHasChildren={hasChildren}
          sections={categorySections}
          childrenMap={categoryChildrenMap}
          onPickChildOf={(target) => {
            setParentId(target.parentId ?? target.id)
            setAdoptChildId('')
          }}
          onPickSiblingOf={(target) => {
            if (target.parentId) {
              setParentId(target.parentId)
              setAdoptChildId('')
            } else {
              setParentId('')
              setAdoptChildId('')
              setGroupId(target.groupId ?? '')
            }
          }}
          onPickParentOf={(target) => {
            setParentId('')
            if (target) {
              const targetRoot = target.parentId
                ? typeCategories.find((c) => c.id === target.parentId)
                : target
              setGroupId(targetRoot?.groupId ?? '')
              setAdoptChildId(target.id)
            } else {
              setAdoptChildId('')
            }
          }}
          onClose={() => setHierarchyPickerOpen(false)}
        />
      )}
    </>
  )
}
