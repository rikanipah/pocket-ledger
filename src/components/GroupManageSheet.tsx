import { useState } from 'react'
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import type { CategoryGroup, CategoryType } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { toast } from '../lib/toast'
import { useDragReorder } from '../lib/useDragReorder'
import { Sheet } from './Sheet'
import { ConfirmSheet } from './ConfirmSheet'
import { Button, FieldRow, TextInput } from './ui'

interface ConfirmState {
  title: string
  description: string
  confirmText: string
  tone: 'danger' | 'primary'
  onConfirm: () => void
}

export function GroupManageSheet({
  open,
  onClose,
  type = 'expense',
}: {
  open: boolean
  onClose: () => void
  type?: CategoryType
}) {
  const { groups: allGroups, categories, addGroup, updateGroup, deleteGroup, moveGroup } =
    useLedger()
  const groups = allGroups.filter((g) => g.type === type)
  const [editing, setEditing] = useState<{ open: boolean; group: CategoryGroup | null }>({
    open: false,
    group: null,
  })
  const [name, setName] = useState('')
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  const drag = useDragReorder(groups.length, (from, to) => moveGroup(type, from, to))

  const countOf = (id: string) =>
    categories.filter((c) => c.groupId === id && !c.parentId).length

  const openForm = (group: CategoryGroup | null) => {
    setName(group?.name ?? '')
    setEditing({ open: true, group })
  }

  const save = () => {
    if (!name.trim()) {
      toast('请填写分组名称')
      return
    }
    if (editing.group) {
      updateGroup(editing.group.id, { name })
      toast('分组已更新')
    } else {
      addGroup({ name, type })
      toast('分组已添加')
    }
    setEditing({ open: false, group: null })
  }

  const requestRemove = (group: CategoryGroup) => {
    const count = countOf(group.id)
    setConfirm({
      title: `删除分组「${group.name}」？`,
      description:
        count > 0
          ? `组内有 ${count} 个分类，删除分组后它们会变成「未分组」，分类本身和流水都不受影响。`
          : '该分组下没有分类，可以安全删除。',
      confirmText: '删除',
      tone: 'danger',
      onConfirm: () => {
        deleteGroup(group.id)
        toast('分组已删除')
      },
    })
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title="分组管理"
        footer={
          <Button onClick={() => openForm(null)} className="w-full">
            <Plus size={15} />
            新增分组
          </Button>
        }
      >
        <div
          data-reorder-list
          className="overflow-hidden rounded-2xl border border-line/70 bg-white"
        >
          {groups.map((group, index) => {
            const dragging = drag.activeIndex === index
            return (
              <div
                key={group.id}
                data-reorder-item
                style={dragging ? { transform: `translateY(${drag.offset}px)` } : undefined}
                className={`flex items-center gap-2 px-2 py-3 ${
                  index === 0 ? '' : 'border-t border-line/70'
                } ${
                  dragging ? 'relative z-10 bg-white shadow-[0_8px_22px_-10px_rgba(15,23,42,0.4)]' : ''
                }`}
              >
                <span
                  {...drag.handleProps(index)}
                  aria-label="拖动排序"
                  className="-ml-0.5 flex h-9 w-6 shrink-0 touch-none cursor-grab items-center justify-center text-ink-mute/60 active:cursor-grabbing"
                >
                  <GripVertical size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink">{group.name}</p>
                  <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                    {countOf(group.id)} 个分类
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="重命名分组"
                  onClick={() => openForm(group)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  aria-label="删除分组"
                  onClick={() => requestRemove(group)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-mute transition active:bg-canvas"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )
          })}
          {groups.length === 0 && (
            <p className="py-6 text-center text-[12px] text-ink-mute">还没有分组</p>
          )}
        </div>
      </Sheet>

      <Sheet
        open={editing.open}
        onClose={() => setEditing({ open: false, group: null })}
        title={editing.group ? '重命名分组' : '新增分组'}
        footer={
          <Button onClick={save} className="w-full">
            {editing.group ? '保存' : '添加'}
          </Button>
        }
      >
        <div className="rounded-2xl bg-canvas/60 px-3.5 py-1">
          <FieldRow label="分组名称">
            <TextInput
              value={name}
              onChange={setName}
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
