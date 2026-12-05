import { useMemo, useState } from 'react'
import { ChevronDown, GripVertical, Pencil, Settings2, Trash2 } from 'lucide-react'
import type { Category, CategoryGroup, CategoryType } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { resolveIcon } from '../lib/icons'
import { Sheet } from './Sheet'
import { ConfirmSheet } from './ConfirmSheet'
import { useDragReorder } from '../lib/useDragReorder'
import { toast } from '../lib/toast'
import { Button, FieldRow, IconBubble, TextInput } from './ui'

interface GroupBlock {
  group: CategoryGroup | null
  items: Category[]
}

export function CategoryPickerSheet({
  open,
  type,
  onClose,
  onSelect,
  onGoManage,
}: {
  open: boolean
  type: CategoryType
  onClose: () => void
  onSelect: (categoryId: string) => void
  onGoManage: () => void
}) {
  const { categories, groups: allGroups, updateGroup, deleteGroup, moveGroup } = useLedger()
  const groups = useMemo(
    () => allGroups.filter((g) => g.type === type).sort((a, b) => a.sortOrder - b.sortOrder),
    [allGroups, type],
  )
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [removing, setRemoving] = useState<{ id: string; name: string; count: number } | null>(
    null,
  )

  const drag = useDragReorder(groups.length, (from, to) => moveGroup(type, from, to))

  const blocks = useMemo<GroupBlock[]>(() => {
    const roots = categories.filter((c) => c.type === type && !c.parentId)
    const result: GroupBlock[] = groups.map((group) => ({
      group,
      items: roots.filter((c) => c.groupId === group.id),
    }))

    const ungrouped = roots.filter(
      (c) => !c.groupId || !groups.some((g) => g.id === c.groupId),
    )
    if (ungrouped.length > 0) result.push({ group: null, items: ungrouped })
    return result
  }, [categories, groups, type])

  const total = categories.filter((c) => c.type === type && !c.parentId).length

  const toggleGroup = (key: string) => {
    setOpenGroup((prev) => (prev === key ? null : key))
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="全部分类"
      subtitle={`${type === 'expense' ? '支出' : '收入'} · ${blocks.length} 组 · ${total} 个分类`}
      fullHeight
      footer={
        <Button onClick={onGoManage} className="w-full">
          <Settings2 size={15} />
          去设置
        </Button>
      }
    >
      {blocks.length === 0 ? (
        <p className="py-10 text-center text-[12.5px] text-ink-mute">
          还没有{type === 'expense' ? '支出' : '收入'}分类，去设置页添加一个吧
        </p>
      ) : (
        <div
          data-reorder-list
          className="mt-1 overflow-hidden rounded-2xl border border-line/70 bg-white"
        >
          {blocks.map((block, blockIndex) => {
            const key = block.group?.id ?? '__ungrouped__'
            const isOpen = openGroup === key
            const groupIdx = block.group ? groups.findIndex((g) => g.id === block.group!.id) : -1
            const dragging = groupIdx >= 0 && drag.activeIndex === groupIdx

            return (
              <div
                key={key}
                data-reorder-item={block.group ? '' : undefined}
                style={dragging ? { transform: `translateY(${drag.offset}px)` } : undefined}
                className={`${blockIndex === 0 ? '' : 'border-t border-line/60'} ${
                  dragging
                    ? 'relative z-10 bg-white shadow-[0_8px_22px_-10px_rgba(15,23,42,0.35)]'
                    : ''
                }`}
              >
                <div className="flex items-center gap-1.5 px-2 py-2.5">
                  {block.group ? (
                    <span
                      {...drag.handleProps(groupIdx)}
                      aria-label="拖动分组排序"
                      className="-ml-0.5 flex h-8 w-5 shrink-0 touch-none cursor-grab items-center justify-center text-ink-mute/50 active:cursor-grabbing"
                    >
                      <GripVertical size={13} />
                    </span>
                  ) : (
                    <span className="w-1.5 shrink-0" />
                  )}

                  <button
                    type="button"
                    onClick={() => toggleGroup(key)}
                    className="min-w-0 flex-1 py-0.5 text-left transition active:opacity-70"
                  >
                    <p className="truncate text-[13px] font-medium text-ink">
                      {block.group ? block.group.name : '未分组'}
                    </p>
                    <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                      {block.items.length} 个分类
                    </p>
                  </button>

                  {block.group && (
                    <>
                      <button
                        type="button"
                        aria-label="重命名分组"
                        onClick={() =>
                          setEditing({ id: block.group!.id, name: block.group!.name })
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="删除分组"
                        onClick={() =>
                          setRemoving({
                            id: block.group!.id,
                            name: block.group!.name,
                            count: block.items.length,
                          })
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                      >
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    aria-label={isOpen ? '收起分组' : '展开分组'}
                    onClick={() => toggleGroup(key)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {isOpen && (
                  <div className="border-t border-line/60 bg-canvas/40 px-2.5 py-2.5">
                    {block.items.length === 0 ? (
                      <p className="py-3 text-center text-[11.5px] text-ink-mute">
                        该分组下还没有分类
                      </p>
                    ) : (
                      <div className="grid grid-cols-4 gap-1.5">
                        {block.items.map((category) => {
                          const Icon = resolveIcon(category.icon)
                          return (
                            <button
                              key={category.id}
                              type="button"
                              onClick={() => onSelect(category.id)}
                              className="flex flex-col items-center gap-1.5 rounded-xl py-2 transition active:scale-95 active:bg-white"
                            >
                              <IconBubble icon={Icon} color={category.color} />
                              <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                                {category.name}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Sheet
        open={!!editing}
        onClose={() => setEditing(null)}
        title="重命名分组"
        footer={
          <Button
            onClick={() => {
              if (!editing) return
              if (!editing.name.trim()) {
                toast('请填写分组名称')
                return
              }
              updateGroup(editing.id, { name: editing.name })
              toast('分组已更新')
              setEditing(null)
            }}
            className="w-full"
          >
            保存
          </Button>
        }
      >
        <div className="rounded-2xl bg-canvas/60 px-3.5 py-1">
          <FieldRow label="分组名称">
            <TextInput
              value={editing?.name ?? ''}
              onChange={(value) => setEditing((prev) => (prev ? { ...prev, name: value } : prev))}
              placeholder="如：日常开销"
              maxLength={8}
              className="!border-0 !bg-transparent !px-0 !text-right !text-[13.5px] !font-medium"
            />
          </FieldRow>
        </div>
      </Sheet>

      <ConfirmSheet
        open={!!removing}
        title={`删除分组「${removing?.name ?? ''}」？`}
        description={
          (removing?.count ?? 0) > 0
            ? `组内有 ${removing?.count} 个分类，删除后它们会变成「未分组」，分类本身和流水都不受影响。`
            : '该分组下没有分类，可以安全删除。'
        }
        confirmText="删除"
        tone="danger"
        onConfirm={() => {
          if (!removing) return
          deleteGroup(removing.id)
          toast('分组已删除')
        }}
        onClose={() => setRemoving(null)}
      />
    </Sheet>
  )
}
