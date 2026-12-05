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
import type { Category, CategoryType } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { useDragReorder } from '../lib/useDragReorder'
import { Sheet } from './Sheet'
import { SubPage } from './SubPage'
import { CategoryOrderSubPage } from './CategoryOrderSubPage'
import { ConfirmSheet } from './ConfirmSheet'
import { CategoryFormSheet } from './EntityForms'
import { Button, FieldRow, IconBubble, Segmented, TextInput } from './ui'

interface ConfirmState {
  title: string
  description: string
  confirmText: string
  tone: 'danger' | 'primary'
  onConfirm: () => void
}

export function CategoryManageSheet({
  open,
  onClose,
  initialType = 'expense',
  directGroup = false,
}: {
  open: boolean
  onClose: () => void
  initialType?: CategoryType

  directGroup?: boolean
}) {
  const {
    categories,
    groups: allGroups,
    countTransactionsOfCategory,
    deleteCategory,
    moveCategory,
    moveRootInGroup,
    addGroup,
    updateGroup,
    deleteGroup,
    moveGroup,
  } = useLedger()

  const [catType, setCatType] = useState<CategoryType>(initialType)
  const [prevTypeSync, setPrevTypeSync] = useState({ open, initialType })
  if (open && (!prevTypeSync.open || prevTypeSync.initialType !== initialType)) {
    setPrevTypeSync({ open, initialType })
    setCatType(initialType)
  } else if (prevTypeSync.open !== open || prevTypeSync.initialType !== initialType) {
    setPrevTypeSync({ open, initialType })
  }
  const [subView, setSubView] = useState<'order' | 'group' | null>(null)
  const [groupForm, setGroupForm] = useState<{ open: boolean; id?: string; name: string }>({
    open: false,
    name: '',
  })
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [openCategory, setOpenCategory] = useState<string | null>(null)
  const [form, setForm] = useState<{
    open: boolean
    category: Category | null
    parentId?: string
    groupId?: string
  }>({ open: false, category: null })
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  const groups = useMemo(
    () => allGroups.filter((g) => g.type === catType),
    [allGroups, catType],
  )

  const roots = useMemo(
    () => categories.filter((c) => c.type === catType && !c.parentId),
    [categories, catType],
  )
  const childrenOf = useMemo(() => {
    const map = new Map<string, Category[]>()
    for (const c of categories) {
      if (!c.parentId) continue
      const list = map.get(c.parentId)
      if (list) list.push(c)
      else map.set(c.parentId, [c])
    }
    return map
  }, [categories])

  const blocks = useMemo(() => {
    const sorted = [...groups].sort((a, b) => a.sortOrder - b.sortOrder)
    const grouped = sorted.map((group) => ({
      group,
      items: roots.filter((c) => c.groupId === group.id),
    }))
    const ungrouped = roots.filter((c) => !c.groupId || !sorted.some((g) => g.id === c.groupId))
    return { grouped, ungrouped }
  }, [roots, groups])

  const activeGroupItems = useMemo(() => {
    if (!openGroup) return []
    if (openGroup === '__ungrouped__') return blocks.ungrouped
    return blocks.grouped.find((b) => b.group.id === openGroup)?.items ?? []
  }, [openGroup, blocks])

  const activeChildren = useMemo(
    () => (openCategory ? (childrenOf.get(openCategory) ?? []) : []),
    [openCategory, childrenOf],
  )

  const rootDrag = useDragReorder(activeGroupItems.length, (from, to) =>
    moveRootInGroup(
      catType,
      openGroup === '__ungrouped__' ? undefined : (openGroup ?? undefined),
      from,
      to,
    ),
  )
  const childDrag = useDragReorder(activeChildren.length, (from, to) =>
    moveCategory(catType, openCategory ?? undefined, from, to),
  )
  const groupDrag = useDragReorder(groups.length, (from, to) => moveGroup(catType, from, to))

  const requestRemove = (category: Category, childCount: number) => {
    const count = countTransactionsOfCategory(category.id)
    const parts = [`该分类下有 ${count} 笔流水（含小类）`]
    if (childCount > 0) parts.push(`以及 ${childCount} 个小类，会一并删除`)
    setConfirm({
      title: `删除分类「${category.name}」？`,
      description: `${parts.join('，')}。删除后相关流水会显示为「未分类」，金额、钱包余额与统计总额都不受影响。`,
      confirmText: '删除',
      tone: 'danger',
      onConfirm: () => {
        deleteCategory(category.id)
        toast('分类已删除')
      },
    })
  }

  const renderCategoryRow = (category: Category, index: number) => {
    const kids = childrenOf.get(category.id) ?? []
    const isOpen = openCategory === category.id
    const dragging = rootDrag.activeIndex === index
    const used = countTransactionsOfCategory(category.id)
    return (
      <div key={category.id} className={index === 0 ? '' : 'border-t border-line/50'}>
        <div
          data-reorder-item
          style={dragging ? { transform: `translateY(${rootDrag.offset}px)` } : undefined}
          className={`flex items-center gap-2 py-2.5 pr-2 pl-2 ${
            dragging ? 'relative z-10 bg-white shadow-[0_8px_22px_-10px_rgba(15,23,42,0.35)]' : ''
          }`}
        >
          <span
            {...rootDrag.handleProps(index)}
            aria-label="拖动排序"
            className="-ml-0.5 flex h-8 w-5 shrink-0 touch-none cursor-grab items-center justify-center text-ink-mute/50 active:cursor-grabbing"
          >
            <GripVertical size={13} />
          </span>
          <button
            type="button"
            onClick={() => setOpenCategory(isOpen ? null : category.id)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <IconBubble icon={resolveIcon(category.icon)} color={category.color} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium text-ink">
                {category.name}
              </span>
              {(kids.length > 0 || used > 0) && (
                <span className="mt-0.5 flex items-center gap-1 text-[10px] text-ink-mute">
                  {kids.length > 0 && <span>{kids.length} 个小类</span>}
                  {used > 0 && <span className="truncate">{used} 笔</span>}
                </span>
              )}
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
            aria-label="编辑分类"
            onClick={() => setForm({ open: true, category })}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            aria-label="删除分类"
            onClick={() => requestRemove(category, kids.length)}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
          >
            <Trash2 size={13} />
          </button>
        </div>

        {isOpen && (
          <div className="border-t border-line/40 bg-canvas/50 pb-1">
            <div data-reorder-list>
              {activeChildren.map((child, childIndex) => {
                const childDragging = childDrag.activeIndex === childIndex
                const childUsed = countTransactionsOfCategory(child.id)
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
                    } ${
                      childDragging
                        ? 'relative z-10 bg-white shadow-[0_8px_22px_-10px_rgba(15,23,42,0.3)]'
                        : ''
                    }`}
                  >
                    <span
                      {...childDrag.handleProps(childIndex)}
                      aria-label="拖动小类排序"
                      className="-ml-1 flex h-7 w-4 shrink-0 touch-none cursor-grab items-center justify-center text-ink-mute/40 active:cursor-grabbing"
                    >
                      <GripVertical size={11} />
                    </span>
                    <IconBubble icon={resolveIcon(child.icon)} color={child.color} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-ink-soft">
                      {child.name}
                      {childUsed > 0 && (
                        <span className="ml-1 text-[10px] text-ink-mute">{childUsed} 笔</span>
                      )}
                    </span>
                    <button
                      type="button"
                      aria-label="编辑小类"
                      onClick={() => setForm({ open: true, category: child })}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-ink-mute transition active:bg-white"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      aria-label="删除小类"
                      onClick={() => requestRemove(child, 0)}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-ink-mute transition active:bg-white"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => setForm({ open: true, category: null, parentId: category.id })}
              className="flex w-full items-center gap-1.5 py-2 pl-12 text-[11px] font-medium text-ink-mute transition active:opacity-60"
            >
              <Plus size={12} />
              新增小类
            </button>
          </div>
        )}
      </div>
    )
  }

  const toggleGroup = (key: string) => {
    setOpenGroup((prev) => (prev === key ? null : key))
    setOpenCategory(null)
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
          title="分类管理"
          disableEsc={subView !== null}
          footer={
            <Button
              onClick={() => setForm({ open: true, category: null, parentId: undefined })}
              className="w-full"
            >
              <Plus size={15} />
              新增一级分类
            </Button>
          }
        >
          <Segmented
            value={catType}
            onChange={(next) => {
              setCatType(next)
              setOpenGroup(null)
              setOpenCategory(null)
            }}
            options={[
              { value: 'expense', label: '支出分类' },
              { value: 'income', label: '收入分类' },
            ]}
          />

          <div className="mt-3 overflow-hidden rounded-2xl border border-line/70 bg-white">
            <button
              type="button"
              onClick={() => setSubView('order')}
              className="flex w-full items-center gap-2.5 px-3.5 py-3.5 text-left transition active:bg-canvas"
            >
              <LayoutGrid size={16} className="shrink-0 text-ink-soft" />
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                记账顺序
              </span>
              <span className="shrink-0 text-[11.5px] tabular-nums text-ink-mute">
                共 {roots.length} 个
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
                分组与分类
              </span>
              <span className="shrink-0 text-[11.5px] tabular-nums text-ink-mute">
                {groups.length} 个
              </span>
              <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
            </button>
          </div>
        </SubPage>
      )}

      {!directGroup && (
        <CategoryOrderSubPage
          open={open && subView === 'order'}
          catType={catType}
          onBack={() => setSubView(null)}
        />
      )}

      <SubPage
        open={open && (directGroup || subView === 'group')}
        onBack={() => {
          if (directGroup) onClose()
          else setSubView(null)
        }}
        title={catType === 'expense' ? '支出分组与分类' : '收入分组与分类'}
        zIndexClass={directGroup ? 'z-30' : 'z-20'}
      >
        <div
          data-reorder-list
          className="overflow-hidden rounded-2xl border border-line/70 bg-white"
        >
          {groups.map((group, index) => {
            const dragging = groupDrag.activeIndex === index
            const items = roots.filter((c) => c.groupId === group.id)
            const count = items.length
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
                    <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">{count} 个分类</p>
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
                          count > 0
                            ? `组内有 ${count} 个分类，删除后它们会变成「未分组」，分类本身和流水都不受影响。`
                            : '该分组下没有分类，可以安全删除。',
                        confirmText: '删除',
                        tone: 'danger',
                        onConfirm: () => {
                          deleteGroup(group.id)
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
                          该分组下还没有分类
                        </p>
                      ) : (
                        items.map((category, idx) => renderCategoryRow(category, idx))
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm({ open: true, category: null, groupId: group.id })}
                      className="flex w-full items-center gap-1.5 border-t border-line/50 py-2.5 pl-9 text-[12px] font-medium text-ink-mute transition active:opacity-60"
                    >
                      <Plus size={13} />
                      新增一级分类
                    </button>
                  </div>
                )}
              </div>
            )
          })}

          {blocks.ungrouped.length > 0 && (
            <div className={groups.length > 0 ? 'border-t border-line/60' : ''}>
              <div className="flex items-center gap-1.5 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => toggleGroup('__ungrouped__')}
                  className="min-w-0 flex-1 py-0.5 text-left transition active:opacity-70"
                >
                  <p className="truncate text-[13px] font-medium text-ink">未分组</p>
                  <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                    {blocks.ungrouped.length} 个分类
                  </p>
                </button>
                <button
                  type="button"
                  aria-label={openGroup === '__ungrouped__' ? '收起分组' : '展开分组'}
                  onClick={() => toggleGroup('__ungrouped__')}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                >
                  <ChevronDown
                    size={15}
                    className={`transition-transform ${
                      openGroup === '__ungrouped__' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
              {openGroup === '__ungrouped__' && (
                <div className="border-t border-line/60 bg-canvas/40">
                  <div data-reorder-list>
                    {blocks.ungrouped.map((category, idx) => renderCategoryRow(category, idx))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ open: true, category: null, groupId: '' })}
                    className="flex w-full items-center gap-1.5 border-t border-line/50 py-2.5 pl-9 text-[12px] font-medium text-ink-mute transition active:opacity-60"
                  >
                    <Plus size={13} />
                    新增一级分类
                  </button>
                </div>
              )}
            </div>
          )}

          {groups.length === 0 && blocks.ungrouped.length === 0 && (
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

      <CategoryFormSheet
        open={form.open}
        category={form.category}
        type={form.category?.type ?? catType}
        defaultParentId={form.parentId}
        defaultGroupId={form.groupId}
        onClose={() => setForm({ open: false, category: null })}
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
                updateGroup(groupForm.id, { name: groupForm.name })
                toast('分组已更新')
              } else {
                addGroup({ name: groupForm.name, type: catType })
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
              placeholder="如：日常开销"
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
