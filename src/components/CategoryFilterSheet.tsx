import { useMemo, useState } from 'react'
import { Check, ChevronDown, Settings2 } from 'lucide-react'
import type { Category, CategoryType } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { resolveIcon } from '../lib/icons'
import { Sheet } from './Sheet'
import { CategoryManageSheet } from './CategoryManageSheet'
import { Button, IconBubble, Segmented } from './ui'

export function CategoryFilterSheet({
  open,
  selected,
  onClose,
  onApply,
}: {
  open: boolean
  selected: string[]
  onClose: () => void
  onApply: (ids: string[]) => void
}) {
  const { categories, groups: allGroups } = useLedger()
  const [catType, setCatType] = useState<CategoryType>('expense')
  const [draft, setDraft] = useState<string[]>(selected)
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [openRoot, setOpenRoot] = useState<string | null>(null)
  const [manageOpen, setManageOpen] = useState(false)
  const [prevSync, setPrevSync] = useState({ open, selected })

  if (open && (!prevSync.open || prevSync.selected !== selected)) {
    setPrevSync({ open, selected })
    setDraft(selected)
  } else if (prevSync.open !== open || prevSync.selected !== selected) {
    setPrevSync({ open, selected })
  }

  const groups = useMemo(
    () => allGroups.filter((g) => g.type === catType).sort((a, b) => a.sortOrder - b.sortOrder),
    [allGroups, catType],
  )
  const roots = useMemo(
    () => categories.filter((c) => c.type === catType && !c.parentId),
    [categories, catType],
  )
  const childrenOf = useMemo(() => {
    const map = new Map<string, Category[]>()
    for (const c of categories) {
      if (!c.parentId || c.type !== catType) continue
      const list = map.get(c.parentId)
      if (list) list.push(c)
      else map.set(c.parentId, [c])
    }
    return map
  }, [categories, catType])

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

  const toggle = (id: string) =>
    setDraft((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  return (
    <>
      <Sheet
        open={open && !manageOpen}
        onClose={onClose}
        title="筛选分类"
        fullHeight
        footer={
          <div className="space-y-2">
            <div className="flex gap-2">
              <Button variant="soft" onClick={onClose} className="flex-1">
                取消
              </Button>
              <Button
                onClick={() => {
                  onApply(draft)
                  onClose()
                }}
                className="flex-1"
              >
                确定{draft.length > 0 ? `（${draft.length}）` : ''}
              </Button>
            </div>
            <button
              type="button"
              onClick={() => setManageOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 py-1 text-[12px] font-medium text-ink-mute transition active:opacity-60"
            >
              <Settings2 size={13} />
              去管理分类
            </button>
          </div>
        }
      >
        <Segmented
          value={catType}
          onChange={(next) => {
            setCatType(next)
            setOpenGroup(null)
            setOpenRoot(null)
          }}
          options={[
            { value: 'expense', label: '支出分类' },
            { value: 'income', label: '收入分类' },
          ]}
        />

        {sections.length === 0 ? (
          <p className="py-10 text-center text-[12px] text-ink-mute">还没有分类</p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-2xl border border-line/70 bg-white">
            {sections.map((section, idx) => {
              const isOpen = openGroup === section.id || (openGroup === null && idx === 0)
              return (
                <div key={section.id} className={idx === 0 ? '' : 'border-t border-line/60'}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroup((prev) =>
                        prev === section.id || (prev === null && idx === 0)
                          ? '__none__'
                          : section.id,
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
                        const rootChecked = draft.includes(root.id)
                        return (
                          <div
                            key={root.id}
                            className={rIdx === 0 ? '' : 'border-t border-line/50'}
                          >
                            <div className="flex items-center gap-2 px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => toggle(root.id)}
                                className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition active:opacity-70"
                              >
                                <Box checked={rootChecked} />
                                <IconBubble
                                  icon={resolveIcon(root.icon)}
                                  color={root.color}
                                  size="sm"
                                />
                                <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                                  {root.name}
                                </span>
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
                                  const childChecked = draft.includes(child.id)
                                  const covered = rootChecked
                                  return (
                                    <button
                                      key={child.id}
                                      type="button"
                                      onClick={() => !covered && toggle(child.id)}
                                      disabled={covered}
                                      className={`flex w-full items-center gap-2.5 py-2.5 pr-3 pl-10 text-left transition ${
                                        cIdx === 0 ? '' : 'border-t border-line/40'
                                      } ${covered ? 'opacity-45' : 'active:bg-canvas'}`}
                                    >
                                      <Box checked={childChecked || covered} small />
                                      <IconBubble
                                        icon={resolveIcon(child.icon)}
                                        color={child.color}
                                        size="sm"
                                      />
                                      <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-soft">
                                        {child.name}
                                      </span>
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
        )}

        {draft.length > 0 && (
          <button
            type="button"
            onClick={() => setDraft([])}
            className="mx-auto mt-3 block rounded-full bg-canvas px-3 py-1.5 text-[11.5px] text-ink-mute"
          >
            清空已选
          </button>
        )}
      </Sheet>

      <CategoryManageSheet
        open={manageOpen}
        initialType={catType}
        directGroup
        onClose={() => setManageOpen(false)}
      />
    </>
  )
}

function Box({ checked, small }: { checked: boolean; small?: boolean }) {
  const size = small ? 'h-4 w-4' : 'h-[18px] w-[18px]'
  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center rounded-[5px] border transition ${
        checked ? 'border-ink bg-ink text-white' : 'border-[#D5DAE3] bg-white'
      }`}
    >
      {checked && <Check size={small ? 10 : 11} strokeWidth={3.2} />}
    </span>
  )
}
