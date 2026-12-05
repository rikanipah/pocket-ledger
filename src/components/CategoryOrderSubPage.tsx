import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Plus } from 'lucide-react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Category, CategoryType } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { SubPage } from './SubPage'
import { Sheet } from './Sheet'
import { IconBubble } from './ui'

const LONG_PRESS_MS = 240
const MOUSE_DRAG_PX = 5
const TOUCH_CANCEL_PX = 8

interface DragState {
  sourceId: string
  origin: 'top' | 'bottom'
  originGroupId?: string
  x: number
  y: number
}

interface PendingPress {
  sourceId: string
  origin: 'top' | 'bottom'
  originGroupId?: string
  pointerType: string
  startX: number
  startY: number
  x: number
  y: number
  timer: number | null
}

interface HoverTarget {
  zone: 'top' | 'bottom'
  id: string
}

export function CategoryOrderSubPage({
  open,
  catType,
  onBack,
}: {
  open: boolean
  catType: CategoryType
  onBack: () => void
}) {
  const { categories, groups: allGroups, homeCategoriesOf, placeHomeCategory, swapCategory } =
    useLedger()
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [sheetOpenGroup, setSheetOpenGroup] = useState<string | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [hover, setHover] = useState<HoverTarget | null>(null)
  const [replaceSlotId, setReplaceSlotId] = useState<string | null>(null)
  const [placeCatId, setPlaceCatId] = useState<string | null>(null)

  const pendingRef = useRef<PendingPress | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const topGridRef = useRef<HTMLDivElement>(null)
  const bottomListRef = useRef<HTMLDivElement>(null)
  const actionsRef = useRef({ catType, placeHomeCategory, swapCategory })

  useEffect(() => {
    actionsRef.current = { catType, placeHomeCategory, swapCategory }
  }, [catType, placeHomeCategory, swapCategory])

  const roots = useMemo(
    () => categories.filter((c) => c.type === catType && !c.parentId),
    [categories, catType],
  )
  const topSlots = useMemo(() => homeCategoriesOf(catType), [homeCategoriesOf, catType])
  const topSlotIds = useMemo(() => new Set(topSlots.map((c) => c.id)), [topSlots])

  const groups = useMemo(
    () => allGroups.filter((g) => g.type === catType).sort((a, b) => a.sortOrder - b.sortOrder),
    [allGroups, catType],
  )

  const sections = useMemo(() => {
    const validIds = new Set(groups.map((g) => g.id))
    const otherGroup = groups.find((g) => g.name === '其他' || g.name === '其他收入')
    const grouped = groups.map((g) => ({
      id: g.id,
      name: g.name,
      items: roots.filter((c) => {
        if (c.groupId && validIds.has(c.groupId)) return c.groupId === g.id
        return otherGroup ? g.id === otherGroup.id : false
      }),
    }))
    if (!otherGroup) {
      const rest = roots.filter((c) => !c.groupId || !validIds.has(c.groupId))
      if (rest.length > 0) grouped.push({ id: '__other__', name: '其他', items: rest })
    }
    return grouped
  }, [roots, groups])

  const draggingCategory: Category | undefined = drag
    ? roots.find((c) => c.id === drag.sourceId)
    : undefined

  const replaceSlotCat = replaceSlotId ? roots.find((c) => c.id === replaceSlotId) : undefined
  const placeCat = placeCatId ? roots.find((c) => c.id === placeCatId) : undefined

  const hitTest = (
    clientX: number,
    clientY: number,
    currentDrag: DragState,
  ): HoverTarget | null => {
    const topEl = topGridRef.current
    if (topEl) {
      const slots = topEl.querySelectorAll<HTMLElement>('[data-order-slot]')
      for (const el of slots) {
        const rect = el.getBoundingClientRect()
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          const id = el.dataset.orderSlot
          if (id) return { zone: 'top', id }
        }
      }
    }

    if (currentDrag.origin === 'bottom' && currentDrag.originGroupId && bottomListRef.current) {
      const tiles = bottomListRef.current.querySelectorAll<HTMLElement>('[data-group-tile]')
      for (const el of tiles) {
        if (el.dataset.groupId !== currentDrag.originGroupId) continue
        const rect = el.getBoundingClientRect()
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          const id = el.dataset.groupTile
          if (id) return { zone: 'bottom', id }
        }
      }
    }

    return null
  }

  useEffect(() => {
    const clearPending = () => {
      const p = pendingRef.current
      if (p?.timer !== null && p?.timer !== undefined) window.clearTimeout(p.timer)
      pendingRef.current = null
    }

    const onTouchMove = (e: TouchEvent) => {
      if (dragRef.current) e.preventDefault()
    }

    const onMove = (e: PointerEvent) => {
      if (dragRef.current) {
        const next: DragState = { ...dragRef.current, x: e.clientX, y: e.clientY }
        dragRef.current = next
        setDrag(next)
        setHover(hitTest(e.clientX, e.clientY, next))
        return
      }

      const p = pendingRef.current
      if (!p) return
      p.x = e.clientX
      p.y = e.clientY
      const dist = Math.hypot(e.clientX - p.startX, e.clientY - p.startY)

      if (p.pointerType === 'mouse') {
        if (dist > MOUSE_DRAG_PX) {
          clearPending()
          const started: DragState = {
            sourceId: p.sourceId,
            origin: p.origin,
            originGroupId: p.originGroupId,
            x: e.clientX,
            y: e.clientY,
          }
          dragRef.current = started
          setDrag(started)
          setHover(hitTest(e.clientX, e.clientY, started))
        }
      } else if (dist > TOUCH_CANCEL_PX) {
        clearPending()
      }
    }

    const onUp = (e: PointerEvent) => {
      if (dragRef.current) {
        const activeDrag = dragRef.current
        dragRef.current = null
        const target = hitTest(e.clientX, e.clientY, activeDrag)
        if (target && target.id !== activeDrag.sourceId) {
          const { catType: currentType, placeHomeCategory: placeFn, swapCategory: swapFn } =
            actionsRef.current
          if (target.zone === 'top') {
            placeFn(currentType, activeDrag.sourceId, target.id)
            toast('已更新首页顺序')
          } else {
            swapFn(currentType, activeDrag.sourceId, target.id)
            toast('已调整组内顺序')
          }
        }
        setDrag(null)
        setHover(null)
        return
      }

      const p = pendingRef.current
      if (!p) return
      clearPending()
      if (p.origin === 'top') {
        setSheetOpenGroup(null)
        setReplaceSlotId(p.sourceId)
      } else {
        setPlaceCatId(p.sourceId)
      }
    }

    const onCancel = () => {
      clearPending()
      if (dragRef.current) {
        dragRef.current = null
        setDrag(null)
        setHover(null)
      }
    }

    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      clearPending()
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
  }, [])

  const onTilePointerDown = (
    categoryId: string,
    origin: 'top' | 'bottom',
    e: ReactPointerEvent<HTMLElement>,
    originGroupId?: string,
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (pendingRef.current?.timer) window.clearTimeout(pendingRef.current.timer)

    const startX = e.clientX
    const startY = e.clientY
    const timer =
      e.pointerType === 'mouse'
        ? null
        : window.setTimeout(() => {
            const current = pendingRef.current
            if (!current) return
            pendingRef.current = null
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate(15)
            }
            const started: DragState = {
              sourceId: current.sourceId,
              origin: current.origin,
              originGroupId: current.originGroupId,
              x: current.x,
              y: current.y,
            }
            dragRef.current = started
            setDrag(started)
            setHover(hitTest(current.x, current.y, started))
          }, LONG_PRESS_MS)

    pendingRef.current = {
      sourceId: categoryId,
      origin,
      originGroupId,
      pointerType: e.pointerType,
      startX,
      startY,
      x: startX,
      y: startY,
      timer,
    }
  }

  const toggleGroup = (id: string) => {
    setOpenGroup((prev) => (prev === id ? null : id))
  }

  return (
    <>
      <SubPage
        open={open}
        onBack={onBack}
        title={catType === 'expense' ? '支出记账顺序' : '收入记账顺序'}
        zIndexClass="z-20"
        disableEsc={Boolean(replaceSlotId || placeCatId)}
      >

        <div className="sticky top-0 z-10 -mx-5 bg-canvas px-5 pt-0.5 pb-3">
          <div
            ref={topGridRef}
            className="rounded-2xl border border-line/70 bg-white p-3 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.14)]"
          >
            <div className="grid grid-cols-4 gap-x-1 gap-y-2">
              {topSlots.map((category) => {
                const isSource = drag?.origin === 'top' && drag.sourceId === category.id
                const isHover =
                  Boolean(drag) &&
                  hover?.zone === 'top' &&
                  hover.id === category.id &&
                  drag?.sourceId !== category.id
                return (
                  <div
                    key={category.id}
                    data-order-slot={category.id}
                    onPointerDown={(e) => onTilePointerDown(category.id, 'top', e)}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`flex select-none cursor-grab flex-col items-center gap-1.5 rounded-xl py-1 transition active:cursor-grabbing ${
                      isSource
                        ? 'scale-95 opacity-30'
                        : isHover
                          ? 'scale-[1.04] bg-ink/[0.06] ring-2 ring-ink/35'
                          : ''
                    }`}
                  >
                    <IconBubble icon={resolveIcon(category.icon)} color={category.color} />
                    <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                      {category.name}
                    </span>
                  </div>
                )
              })}
              <div className="flex select-none flex-col items-center gap-1.5 rounded-xl py-1">
                <span className="flex h-10 w-10 items-center justify-center rounded-[13px] border border-dashed border-[#D9DEE7] text-ink-mute">
                  <Plus size={18} strokeWidth={2.2} />
                </span>
                <span className="w-full truncate text-center text-[10.5px] leading-tight text-ink-mute">
                  记账
                </span>
              </div>
            </div>
          </div>
        </div>

        <div ref={bottomListRef} className="mt-1">
          {sections.length === 0 ? (
            <p className="py-10 text-center text-[12px] text-ink-mute">还没有分类</p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
              {sections.map((section, index) => {
                const isOpen = openGroup === section.id
                return (
                  <div
                    key={section.id}
                    className={index === 0 ? '' : 'border-t border-line/60'}
                  >
                    <div className="flex items-center gap-2 px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleGroup(section.id)}
                        className="min-w-0 flex-1 py-0.5 text-left transition active:opacity-70"
                      >
                        <p className="truncate text-[13px] font-medium text-ink">{section.name}</p>
                        <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                          {section.items.length} 个分类
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={isOpen ? '收起分组' : '展开分组'}
                        onClick={() => toggleGroup(section.id)}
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
                        {section.items.length === 0 ? (
                          <p className="py-3 text-center text-[11.5px] text-ink-mute">
                            该分组下还没有分类
                          </p>
                        ) : (
                          <div className="grid grid-cols-4 gap-x-1 gap-y-2.5">
                            {section.items.map((category) => {
                              const inTop = topSlotIds.has(category.id)
                              const isSource =
                                drag?.origin === 'bottom' && drag.sourceId === category.id
                              const isHover =
                                Boolean(drag) &&
                                hover?.zone === 'bottom' &&
                                hover.id === category.id &&
                                drag?.sourceId !== category.id
                              return (
                                <div
                                  key={category.id}
                                  data-group-tile={category.id}
                                  data-group-id={section.id}
                                  onPointerDown={(e) =>
                                    onTilePointerDown(category.id, 'bottom', e, section.id)
                                  }
                                  onContextMenu={(e) => e.preventDefault()}
                                  className={`relative flex select-none cursor-grab flex-col items-center gap-1.5 rounded-xl py-1 transition active:cursor-grabbing ${
                                    isSource
                                      ? 'scale-95 opacity-30'
                                      : isHover
                                        ? 'scale-[1.04] bg-ink/[0.06] ring-2 ring-ink/35'
                                        : ''
                                  }`}
                                >
                                  <div className="relative">
                                    <IconBubble
                                      icon={resolveIcon(category.icon)}
                                      color={category.color}
                                    />
                                    {inTop && (
                                      <span
                                        aria-label="已在首页"
                                        className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-ink"
                                      />
                                    )}
                                  </div>
                                  <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                                    {category.name}
                                  </span>
                                </div>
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
        </div>
      </SubPage>

      <Sheet
        open={Boolean(replaceSlotCat)}
        onClose={() => setReplaceSlotId(null)}
        title={replaceSlotCat ? `更换「${replaceSlotCat.name}」` : '更换分类'}
        fullHeight
      >
        <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
          {sections.map((section, index) => {
            const isOpen =
              sheetOpenGroup === section.id || (sheetOpenGroup === null && index === 0)
            return (
              <div
                key={section.id}
                className={index === 0 ? '' : 'border-t border-line/60'}
              >
                <button
                  type="button"
                  onClick={() =>
                    setSheetOpenGroup((prev) =>
                      prev === section.id || (prev === null && index === 0)
                        ? '__none__'
                        : section.id,
                    )
                  }
                  className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left transition active:bg-canvas"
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
                  <div className="border-t border-line/60 bg-canvas/40 px-2.5 py-2.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {section.items.map((category) => {
                        const isCurrent = category.id === replaceSlotId
                        const inTop = topSlotIds.has(category.id)
                        return (
                          <button
                            key={category.id}
                            type="button"
                            onClick={() => {
                              if (!replaceSlotId) return
                              if (category.id !== replaceSlotId) {
                                placeHomeCategory(catType, category.id, replaceSlotId)
                                toast(`已更换为「${category.name}」`)
                              }
                              setReplaceSlotId(null)
                            }}
                            className={`flex flex-col items-center gap-1.5 rounded-xl py-2 transition active:scale-95 ${
                              isCurrent ? 'bg-ink/[0.06]' : 'active:bg-white'
                            }`}
                          >
                            <div className="relative">
                              <IconBubble
                                icon={resolveIcon(category.icon)}
                                color={category.color}
                              />
                              {isCurrent ? (
                                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-white">
                                  <Check size={10} strokeWidth={3} />
                                </span>
                              ) : inTop ? (
                                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-ink" />
                              ) : null}
                            </div>
                            <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                              {category.name}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Sheet>

      <Sheet
        open={Boolean(placeCat)}
        onClose={() => setPlaceCatId(null)}
        title={placeCat ? `替换首页位置 · ${placeCat.name}` : '替换首页位置'}
      >
        <div className="rounded-2xl border border-line/70 bg-white p-3">
          <div className="grid grid-cols-4 gap-x-1 gap-y-2">
            {topSlots.map((slot) => {
              const isSame = slot.id === placeCatId
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    if (!placeCatId) return
                    if (slot.id !== placeCatId) {
                      placeHomeCategory(catType, placeCatId, slot.id)
                      toast(`已替换为「${placeCat?.name ?? ''}」`)
                    }
                    setPlaceCatId(null)
                  }}
                  className={`flex flex-col items-center gap-1.5 rounded-xl py-1.5 transition active:scale-95 ${
                    isSame ? 'bg-ink/[0.06]' : 'active:bg-canvas'
                  }`}
                >
                  <div className="relative">
                    <IconBubble icon={resolveIcon(slot.icon)} color={slot.color} />
                    {isSame && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-white">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                    {slot.name}
                  </span>
                </button>
              )
            })}
            <div className="flex select-none flex-col items-center gap-1.5 rounded-xl py-1.5 opacity-60">
              <span className="flex h-10 w-10 items-center justify-center rounded-[13px] border border-dashed border-[#D9DEE7] text-ink-mute">
                <Plus size={18} strokeWidth={2.2} />
              </span>
              <span className="w-full truncate text-center text-[10.5px] leading-tight text-ink-mute">
                记账
              </span>
            </div>
          </div>
        </div>
      </Sheet>

      {drag &&
        draggingCategory &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[100] flex -translate-x-1/2 -translate-y-1/2 scale-105 flex-col items-center gap-1 rounded-2xl bg-white/95 px-3 py-2 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.35)] ring-1 ring-ink/10 backdrop-blur"
            style={{ left: drag.x, top: drag.y }}
          >
            <IconBubble icon={resolveIcon(draggingCategory.icon)} color={draggingCategory.color} />
            <span className="max-w-[72px] truncate text-[10.5px] font-medium text-ink">
              {draggingCategory.name}
            </span>
          </div>,
          document.body,
        )}
    </>
  )
}
