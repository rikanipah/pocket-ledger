import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import type { Wallet } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { formatMoney } from '../lib/money'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { useDragReorder } from '../lib/useDragReorder'
import { Sheet } from './Sheet'
import { SubPage } from './SubPage'
import { WalletOrderSubPage } from './WalletOrderSubPage'
import { ConfirmSheet } from './ConfirmSheet'
import { WalletFormSheet } from './EntityForms'
import { Button, FieldRow, IconBubble, TextInput } from './ui'

interface ConfirmState {
  title: string
  description: string
  confirmText: string
  tone: 'danger' | 'primary'
  onConfirm: () => void
}

export function WalletManageSheet({
  open,
  onClose,
  directGroup = false,
}: {
  open: boolean
  onClose: () => void

  directGroup?: boolean
}) {
  const {
    wallets,
    walletGroups,
    balanceOf,
    countTransactionsOfWallet,
    deleteWallet,
    setWalletArchived,
    moveWalletRootInGroup,
    moveChildWallet,
    addWalletGroup,
    updateWalletGroup,
    deleteWalletGroup,
    moveWalletGroup,
  } = useLedger()

  const [subView, setSubView] = useState<'order' | 'group' | null>(null)
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [openWallet, setOpenWallet] = useState<string | null>(null)
  const [groupForm, setGroupForm] = useState<{ open: boolean; id?: string; name: string }>({
    open: false,
    name: '',
  })
  const [form, setForm] = useState<{
    open: boolean
    wallet: Wallet | null
    parentId?: string
    groupId?: string
  }>({ open: false, wallet: null })
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  const roots = useMemo(() => wallets.filter((w) => !w.parentId), [wallets])
  const childrenOf = useMemo(() => {
    const map = new Map<string, Wallet[]>()
    for (const w of wallets) {
      if (!w.parentId) continue
      const list = map.get(w.parentId)
      if (list) list.push(w)
      else map.set(w.parentId, [w])
    }
    return map
  }, [wallets])

  const sections = useMemo(() => {
    const validIds = new Set(walletGroups.map((g) => g.id))
    const otherGroup = walletGroups.find((g) => g.name === '其他')
    const grouped = walletGroups.map((group) => ({
      group,
      items: roots.filter((w) => {
        if (w.groupId && validIds.has(w.groupId)) return w.groupId === group.id
        return otherGroup ? group.id === otherGroup.id : false
      }),
    }))
    const fallback = otherGroup
      ? []
      : roots.filter((w) => !w.groupId || !validIds.has(w.groupId))
    return { grouped, fallback }
  }, [roots, walletGroups])

  const activeGroupItems = useMemo(() => {
    if (!openGroup) return []
    if (openGroup === '__other__') return sections.fallback
    return sections.grouped.find((s) => s.group.id === openGroup)?.items ?? []
  }, [openGroup, sections])

  const activeChildren = useMemo(
    () => (openWallet ? (childrenOf.get(openWallet) ?? []) : []),
    [openWallet, childrenOf],
  )

  const groupDrag = useDragReorder(walletGroups.length, moveWalletGroup)
  const rootDrag = useDragReorder(activeGroupItems.length, (from, to) =>
    moveWalletRootInGroup(
      openGroup === '__other__' ? undefined : (openGroup ?? undefined),
      from,
      to,
    ),
  )
  const childDrag = useDragReorder(activeChildren.length, (from, to) => {
    if (!openWallet) return
    moveChildWallet(openWallet, from, to)
  })

  const requestRemove = (wallet: Wallet, childCount: number) => {
    const count = countTransactionsOfWallet(wallet.id)
    if (count > 0) {
      setConfirm({
        title: `归档「${wallet.name}」？`,
        description: `该钱包${childCount > 0 ? '（含子钱包）' : ''}有 ${count} 笔关联流水。归档后会从记账选择器中隐藏，历史流水与余额统计保持完整。`,
        confirmText: '归档隐藏',
        tone: 'primary',
        onConfirm: () => {
          setWalletArchived(wallet.id, true)
          toast('钱包已归档')
        },
      })
      return
    }
    const desc =
      childCount > 0
        ? `该钱包下有 ${childCount} 个子钱包，删除会一并移除它们。`
        : '该钱包没有关联流水，可以安全删除。'
    setConfirm({
      title: `删除「${wallet.name}」？`,
      description: desc,
      confirmText: '删除',
      tone: 'danger',
      onConfirm: () => {
        deleteWallet(wallet.id)
        toast('钱包已删除')
      },
    })
  }

  const toggleGroup = (key: string) => {
    setOpenGroup((prev) => (prev === key ? null : key))
    setOpenWallet(null)
  }

  const renderWalletRow = (wallet: Wallet, index: number) => {
    const dragging = rootDrag.activeIndex === index
    const kids = childrenOf.get(wallet.id) ?? []
    const isOpen = openWallet === wallet.id

    return (
      <div
        key={wallet.id}
        data-reorder-item
        style={dragging ? { transform: `translateY(${rootDrag.offset}px)` } : undefined}
        className={`${index === 0 ? '' : 'border-t border-line/60'} ${
          wallet.archived ? 'opacity-60' : ''
        } ${
          dragging ? 'relative z-10 bg-white shadow-[0_8px_22px_-10px_rgba(15,23,42,0.35)]' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 px-2 py-2.5">
          <span
            {...rootDrag.handleProps(index)}
            aria-label="拖动排序"
            className="-ml-0.5 flex h-8 w-5 shrink-0 touch-none cursor-grab items-center justify-center text-ink-mute/50 active:cursor-grabbing"
          >
            <GripVertical size={13} />
          </span>
          <button
            type="button"
            onClick={() => setOpenWallet(isOpen ? null : wallet.id)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <IconBubble icon={resolveIcon(wallet.icon)} color={wallet.color} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-[12.5px] font-medium text-ink">{wallet.name}</span>
                {wallet.archived && (
                  <span className="shrink-0 rounded-[4px] bg-canvas px-1 py-px text-[9px] text-ink-mute">
                    已归档
                  </span>
                )}
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-[10px] tabular-nums text-ink-mute">
                <span>余额 {formatMoney(balanceOf(wallet.id))}</span>
                {kids.length > 0 && <span>· {kids.length} 个子钱包</span>}
              </span>
            </span>
            {kids.length > 0 && (
              <ChevronDown
                size={13}
                className={`shrink-0 text-ink-mute transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            )}
          </button>
          <button
            type="button"
            aria-label="编辑钱包"
            onClick={() => setForm({ open: true, wallet })}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
          >
            <Pencil size={13} />
          </button>
          {wallet.archived ? (
            <button
              type="button"
              onClick={() => {
                setWalletArchived(wallet.id, false)
                toast('钱包已恢复')
              }}
              className="flex h-7 items-center rounded-full bg-canvas px-2 text-[10.5px] font-medium text-ink-soft"
            >
              恢复
            </button>
          ) : (
            <button
              type="button"
              aria-label="删除或归档钱包"
              onClick={() => requestRemove(wallet, kids.length)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>

        {isOpen && (
          <div className="border-t border-line/40 bg-canvas/50 pb-1">
            <div data-reorder-list>
              {activeChildren.map((child, childIndex) => {
                const childDragging = childDrag.activeIndex === childIndex
                return (
                  <div
                    key={child.id}
                    data-reorder-item
                    style={
                      childDragging
                        ? { transform: `translateY(${childDrag.offset}px)` }
                        : undefined
                    }
                    className={`flex items-center gap-2 py-2 pr-2 pl-7 ${
                      childIndex === 0 ? '' : 'border-t border-line/40'
                    } ${child.archived ? 'opacity-60' : ''} ${
                      childDragging
                        ? 'relative z-10 bg-white shadow-[0_6px_18px_-8px_rgba(15,23,42,0.3)]'
                        : ''
                    }`}
                  >
                    <span
                      {...childDrag.handleProps(childIndex)}
                      aria-label="拖动排序"
                      className="flex h-7 w-4 shrink-0 touch-none cursor-grab items-center justify-center text-ink-mute/45 active:cursor-grabbing"
                    >
                      <GripVertical size={12} />
                    </span>
                    <IconBubble icon={resolveIcon(child.icon)} color={child.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] text-ink-soft">{child.name}</p>
                      <p className="text-[10px] tabular-nums text-ink-mute">
                        余额 {formatMoney(balanceOf(child.id))}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="编辑子钱包"
                      onClick={() => setForm({ open: true, wallet: child })}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-ink-mute transition active:bg-white"
                    >
                      <Pencil size={12} />
                    </button>
                    {child.archived ? (
                      <button
                        type="button"
                        onClick={() => {
                          setWalletArchived(child.id, false)
                          toast('子钱包已恢复')
                        }}
                        className="rounded-full bg-white px-2 py-0.5 text-[10px] text-ink-soft"
                      >
                        恢复
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label="删除或归档子钱包"
                        onClick={() => requestRemove(child, 0)}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-ink-mute transition active:bg-white"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => setForm({ open: true, wallet: null, parentId: wallet.id })}
              className="flex w-full items-center gap-1.5 py-2 pl-12 text-[11px] font-medium text-ink-mute transition active:opacity-60"
            >
              <Plus size={12} />
              新增子钱包
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      {!directGroup && (
        <SubPage
          open={open}
          onBack={() => {
            setSubView(null)
            onClose()
          }}
          title="钱包管理"
          disableEsc={subView !== null}
          footer={
            <Button
              onClick={() => setForm({ open: true, wallet: null, parentId: undefined })}
              className="w-full"
            >
              <Plus size={15} />
              新增一级钱包
            </Button>
          }
        >
          <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
            <button
              type="button"
              onClick={() => setSubView('order')}
              className="flex w-full items-center gap-2.5 px-3.5 py-3.5 text-left transition active:bg-canvas"
            >
              <LayoutGrid size={16} className="shrink-0 text-ink-soft" />
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                钱包顺序
              </span>
              <span className="shrink-0 text-[11.5px] tabular-nums text-ink-mute">
                共 {roots.filter((w) => !w.archived).length} 个
              </span>
              <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
            </button>

            <button
              type="button"
              onClick={() => setSubView('group')}
              className="flex w-full items-center gap-2.5 border-t border-line/70 px-3.5 py-3.5 text-left transition active:bg-canvas"
            >
              <Layers size={16} className="shrink-0 text-ink-soft" />
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                分组与钱包
              </span>
              <span className="shrink-0 text-[11.5px] tabular-nums text-ink-mute">
                {walletGroups.length} 个
              </span>
              <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
            </button>
          </div>
        </SubPage>
      )}

      {!directGroup && (
        <WalletOrderSubPage open={open && subView === 'order'} onBack={() => setSubView(null)} />
      )}

      <SubPage
        open={open && (directGroup || subView === 'group')}
        onBack={() => {
          if (directGroup) onClose()
          else setSubView(null)
        }}
        title="分组与钱包"
        zIndexClass={directGroup ? 'z-30' : 'z-20'}
      >
        <div
          data-reorder-list
          className="overflow-hidden rounded-2xl border border-line/70 bg-white"
        >
          {sections.grouped.map(({ group, items }, index) => {
            const dragging = groupDrag.activeIndex === index
            const isOpen = openGroup === group.id
            return (
              <div
                key={group.id}
                data-reorder-item
                style={dragging ? { transform: `translateY(${groupDrag.offset}px)` } : undefined}
                className={`${index === 0 ? '' : 'border-t border-line/60'} ${
                  dragging
                    ? 'relative z-10 bg-white shadow-[0_8px_22px_-10px_rgba(15,23,42,0.35)]'
                    : ''
                }`}
              >
                <div className="flex items-center gap-1.5 px-2 py-2.5">
                  <span
                    {...groupDrag.handleProps(index)}
                    aria-label="拖动分组排序"
                    className="-ml-0.5 flex h-8 w-5 shrink-0 touch-none cursor-grab items-center justify-center text-ink-mute/50 active:cursor-grabbing"
                  >
                    <GripVertical size={13} />
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="min-w-0 flex-1 py-0.5 text-left transition active:opacity-70"
                  >
                    <p className="truncate text-[13px] font-medium text-ink">{group.name}</p>
                    <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                      {items.length} 个钱包
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label="重命名分组"
                    onClick={() => setGroupForm({ open: true, id: group.id, name: group.name })}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="删除分组"
                    onClick={() =>
                      setConfirm({
                        title: `删除分组「${group.name}」？`,
                        description:
                          items.length > 0
                            ? `组内有 ${items.length} 个钱包，删除后它们会归入「其他」，钱包余额和流水都不受影响。`
                            : '该分组下没有钱包，可以安全删除。',
                        confirmText: '删除',
                        tone: 'danger',
                        onConfirm: () => {
                          deleteWalletGroup(group.id)
                          toast('分组已删除')
                        },
                      })
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                  >
                    <Trash2 size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label={isOpen ? '收起分组' : '展开分组'}
                    onClick={() => toggleGroup(group.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {isOpen && (
                  <div className="border-t border-line/60 bg-canvas/40">
                    <div data-reorder-list>
                      {items.length === 0 ? (
                        <p className="py-4 text-center text-[11.5px] text-ink-mute">
                          该分组下还没有钱包
                        </p>
                      ) : (
                        items.map((wallet, idx) => renderWalletRow(wallet, idx))
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm({ open: true, wallet: null, groupId: group.id })}
                      className="flex w-full items-center gap-1.5 border-t border-line/50 py-2.5 pl-9 text-[12px] font-medium text-ink-mute transition active:opacity-60"
                    >
                      <Plus size={13} />
                      新增一级钱包
                    </button>
                  </div>
                )}
              </div>
            )
          })}

          {sections.fallback.length > 0 && (
            <div className={sections.grouped.length > 0 ? 'border-t border-line/60' : ''}>
              <div className="flex items-center gap-1.5 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => toggleGroup('__other__')}
                  className="min-w-0 flex-1 py-0.5 text-left transition active:opacity-70"
                >
                  <p className="truncate text-[13px] font-medium text-ink">其他</p>
                  <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                    {sections.fallback.length} 个钱包
                  </p>
                </button>
                <button
                  type="button"
                  aria-label={openGroup === '__other__' ? '收起分组' : '展开分组'}
                  onClick={() => toggleGroup('__other__')}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                >
                  <ChevronDown
                    size={15}
                    className={`transition-transform ${
                      openGroup === '__other__' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
              {openGroup === '__other__' && (
                <div className="border-t border-line/60 bg-canvas/40">
                  <div data-reorder-list>
                    {sections.fallback.map((wallet, idx) => renderWalletRow(wallet, idx))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ open: true, wallet: null, groupId: '' })}
                    className="flex w-full items-center gap-1.5 border-t border-line/50 py-2.5 pl-9 text-[12px] font-medium text-ink-mute transition active:opacity-60"
                  >
                    <Plus size={13} />
                    新增一级钱包
                  </button>
                </div>
              )}
            </div>
          )}

          {sections.grouped.length === 0 && sections.fallback.length === 0 && (
            <p className="py-5 text-center text-[11.5px] text-ink-mute">还没有分组</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setGroupForm({ open: true, name: '' })}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-line/70 bg-white py-2.5 text-[12px] font-medium text-ink-soft transition active:bg-canvas"
        >
          <Plus size={14} />
          新增分组
        </button>
      </SubPage>

      <WalletFormSheet
        open={form.open}
        wallet={form.wallet}
        defaultParentId={form.parentId}
        defaultGroupId={form.groupId}
        onClose={() => setForm({ open: false, wallet: null })}
      />

      <Sheet
        open={groupForm.open}
        onClose={() => setGroupForm({ open: false, name: '' })}
        title={groupForm.id ? '重命名分组' : '新增分组'}
        footer={
          <Button
            onClick={() => {
              if (!groupForm.name.trim()) {
                toast('请填写分组名称')
                return
              }
              if (groupForm.id) {
                updateWalletGroup(groupForm.id, groupForm.name)
                toast('分组已更新')
              } else {
                addWalletGroup(groupForm.name)
                toast('分组已添加')
              }
              setGroupForm({ open: false, name: '' })
            }}
            className="w-full"
          >
            {groupForm.id ? '保存' : '添加'}
          </Button>
        }
      >
        <div className="rounded-2xl bg-canvas/60 px-3.5 py-1">
          <FieldRow label="分组名称">
            <TextInput
              value={groupForm.name}
              onChange={(value) => setGroupForm((prev) => ({ ...prev, name: value }))}
              placeholder="如：银行账户、日常卡券"
              maxLength={8}
              className="!border-0 !bg-transparent !px-0 !text-right !text-[13.5px] !font-medium"
            />
          </FieldRow>
        </div>
      </Sheet>

      <ConfirmSheet
        open={!!confirm}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        confirmText={confirm?.confirmText}
        tone={confirm?.tone}
        onConfirm={() => confirm?.onConfirm()}
        onClose={() => setConfirm(null)}
      />
    </>
  )
}
