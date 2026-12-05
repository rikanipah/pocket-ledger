import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Wallet } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { resolveIcon } from '../lib/icons'
import { formatMoney } from '../lib/money'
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

export function WalletOrderSubPage({ open, onBack }: { open: boolean; onBack: () => void }) {
  const { wallets, walletGroups, balanceOf, homeWallets, placeHomeWallet, swapWalletInGroup } =
    useLedger()
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [sheetOpenGroup, setSheetOpenGroup] = useState<string | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [hover, setHover] = useState<HoverTarget | null>(null)
  const [replaceSlotId, setReplaceSlotId] = useState<string | null>(null)
  const [placeWalletId, setPlaceWalletId] = useState<string | null>(null)

  const pendingRef = useRef<PendingPress | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const topGridRef = useRef<HTMLDivElement>(null)
  const bottomListRef = useRef<HTMLDivElement>(null)
  const actionsRef = useRef({ placeHomeWallet, swapWalletInGroup })

  useEffect(() => {
    actionsRef.current = { placeHomeWallet, swapWalletInGroup }
  }, [placeHomeWallet, swapWalletInGroup])

  const roots = useMemo(
    () => wallets.filter((w) => !w.archived && !w.parentId),
    [wallets],
  )
  const topSlots = useMemo(() => homeWallets(), [homeWallets])
  const topSlotIds = useMemo(() => new Set(topSlots.map((w) => w.id)), [topSlots])

  const sections = useMemo(() => {
    const validIds = new Set(walletGroups.map((g) => g.id))
    const otherGroup = walletGroups.find((g) => g.name === '其他')
    const grouped = walletGroups.map((g) => ({
      id: g.id,
      name: g.name,
      items: roots.filter((w) => {
        if (w.groupId && validIds.has(w.groupId)) return w.groupId === g.id
        return otherGroup ? g.id === otherGroup.id : false
      }),
    }))
    if (!otherGroup) {
      const rest = roots.filter((w) => !w.groupId || !validIds.has(w.groupId))
      if (rest.length > 0) grouped.push({ id: '__other__', name: '其他', items: rest })
    }
    return grouped
  }, [roots, walletGroups])

  const draggingWallet: Wallet | undefined = drag
    ? roots.find((w) => w.id === drag.sourceId)
    : undefined

  const replaceSlotWallet = replaceSlotId ? roots.find((w) => w.id === replaceSlotId) : undefined
  const placeWallet = placeWalletId ? roots.find((w) => w.id === placeWalletId) : undefined

  const hitTest = (
    clientX: number,
    clientY: number,
    currentDrag: DragState,
  ): HoverTarget | null => {
    const topEl = topGridRef.current
    if (topEl) {
      const slots = topEl.querySelectorAll<HTMLElement>('[data-wallet-slot]')
      for (const el of slots) {
        const rect = el.getBoundingClientRect()
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          const id = el.dataset.walletSlot
          if (id) return { zone: 'top', id }
        }
      }
    }

    if (currentDrag.origin === 'bottom' && currentDrag.originGroupId && bottomListRef.current) {
      const tiles = bottomListRef.current.querySelectorAll<HTMLElement>('[data-wallet-tile]')
      for (const el of tiles) {
        if (el.dataset.groupId !== currentDrag.originGroupId) continue
        const rect = el.getBoundingClientRect()
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          const id = el.dataset.walletTile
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
          if (target.zone === 'top') {
            actionsRef.current.placeHomeWallet(activeDrag.sourceId, target.id)
            toast('已更新首页钱包顺序')
          } else {
            actionsRef.current.swapWalletInGroup(activeDrag.sourceId, target.id)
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
        setPlaceWalletId(p.sourceId)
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
    walletId: string,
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
      sourceId: walletId,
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

  return (
    <>
      <SubPage
        open={open}
        onBack={onBack}
        title="钱包顺序"
        zIndexClass="z-20"
        disableEsc={Boolean(replaceSlotId || placeWalletId)}
      >

        <div className="sticky top-0 z-10 -mx-5 bg-canvas px-5 pt-0.5 pb-3">
          <div ref={topGridRef} className="grid grid-cols-2 gap-2.5">
            {topSlots.map((wallet) => {
              const isSource = drag?.origin === 'top' && drag.sourceId === wallet.id
              const isHover =
                Boolean(drag) &&
                hover?.zone === 'top' &&
                hover.id === wallet.id &&
                drag?.sourceId !== wallet.id
              return (
                <div
                  key={wallet.id}
                  data-wallet-slot={wallet.id}
                  onPointerDown={(e) => onTilePointerDown(wallet.id, 'top', e)}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`flex select-none cursor-grab flex-col gap-2 rounded-2xl border border-line/70 bg-white p-3 transition active:cursor-grabbing ${
                    isSource
                      ? 'scale-95 opacity-30'
                      : isHover
                        ? 'scale-[1.03] ring-2 ring-ink/35'
                        : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <IconBubble icon={resolveIcon(wallet.icon)} color={wallet.color} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                      {wallet.name}
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold tabular-nums text-ink-soft">
                    {formatMoney(balanceOf(wallet.id))}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        <div ref={bottomListRef} className="mt-1">
          {sections.length === 0 ? (
            <p className="py-10 text-center text-[12px] text-ink-mute">还没有钱包</p>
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
                        onClick={() =>
                          setOpenGroup((prev) => (prev === section.id ? null : section.id))
                        }
                        className="min-w-0 flex-1 py-0.5 text-left transition active:opacity-70"
                      >
                        <p className="truncate text-[13px] font-medium text-ink">{section.name}</p>
                        <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                          {section.items.length} 个钱包
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={isOpen ? '收起分组' : '展开分组'}
                        onClick={() =>
                          setOpenGroup((prev) => (prev === section.id ? null : section.id))
                        }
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
                            该分组下还没有钱包
                          </p>
                        ) : (
                          <div className="grid grid-cols-4 gap-x-1 gap-y-2.5">
                            {section.items.map((wallet) => {
                              const inTop = topSlotIds.has(wallet.id)
                              const isSource =
                                drag?.origin === 'bottom' && drag.sourceId === wallet.id
                              const isHover =
                                Boolean(drag) &&
                                hover?.zone === 'bottom' &&
                                hover.id === wallet.id &&
                                drag?.sourceId !== wallet.id
                              return (
                                <div
                                  key={wallet.id}
                                  data-wallet-tile={wallet.id}
                                  data-group-id={section.id}
                                  onPointerDown={(e) =>
                                    onTilePointerDown(wallet.id, 'bottom', e, section.id)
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
                                      icon={resolveIcon(wallet.icon)}
                                      color={wallet.color}
                                    />
                                    {inTop && (
                                      <span
                                        aria-label="已在首页"
                                        className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-ink"
                                      />
                                    )}
                                  </div>
                                  <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                                    {wallet.name}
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
        open={Boolean(replaceSlotWallet)}
        onClose={() => setReplaceSlotId(null)}
        title={replaceSlotWallet ? `更换「${replaceSlotWallet.name}」` : '更换钱包'}
        fullHeight
      >
        <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
          {sections.map((section, index) => {
            const isOpen =
              sheetOpenGroup === section.id || (sheetOpenGroup === null && index === 0)
            return (
              <div key={section.id} className={index === 0 ? '' : 'border-t border-line/60'}>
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
                    {section.items.length} 个钱包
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
                      {section.items.map((wallet) => {
                        const isCurrent = wallet.id === replaceSlotId
                        const inTop = topSlotIds.has(wallet.id)
                        return (
                          <button
                            key={wallet.id}
                            type="button"
                            onClick={() => {
                              if (!replaceSlotId) return
                              if (wallet.id !== replaceSlotId) {
                                placeHomeWallet(wallet.id, replaceSlotId)
                                toast(`已更换为「${wallet.name}」`)
                              }
                              setReplaceSlotId(null)
                            }}
                            className={`flex flex-col items-center gap-1.5 rounded-xl py-2 transition active:scale-95 ${
                              isCurrent ? 'bg-ink/[0.06]' : 'active:bg-white'
                            }`}
                          >
                            <div className="relative">
                              <IconBubble icon={resolveIcon(wallet.icon)} color={wallet.color} />
                              {isCurrent ? (
                                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-white">
                                  <Check size={10} strokeWidth={3} />
                                </span>
                              ) : inTop ? (
                                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-ink" />
                              ) : null}
                            </div>
                            <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                              {wallet.name}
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
        open={Boolean(placeWallet)}
        onClose={() => setPlaceWalletId(null)}
        title={placeWallet ? `替换首页位置 · ${placeWallet.name}` : '替换首页位置'}
      >
        <div className="grid grid-cols-2 gap-2.5">
          {topSlots.map((slot) => {
            const isSame = slot.id === placeWalletId
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => {
                  if (!placeWalletId) return
                  if (slot.id !== placeWalletId) {
                    placeHomeWallet(placeWalletId, slot.id)
                    toast(`已替换为「${placeWallet?.name ?? ''}」`)
                  }
                  setPlaceWalletId(null)
                }}
                className={`flex items-center gap-2.5 rounded-2xl border border-line/70 bg-white p-3 text-left transition active:scale-95 ${
                  isSame ? 'bg-ink/[0.04] ring-1 ring-ink/30' : ''
                }`}
              >
                <IconBubble icon={resolveIcon(slot.icon)} color={slot.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink">{slot.name}</p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-ink-mute">
                    {formatMoney(balanceOf(slot.id))}
                  </p>
                </div>
                {isSame && <Check size={14} className="shrink-0 text-ink" />}
              </button>
            )
          })}
        </div>
      </Sheet>

      {drag &&
        draggingWallet &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[100] flex -translate-x-1/2 -translate-y-1/2 scale-105 flex-col items-center gap-1 rounded-2xl bg-white/95 px-3 py-2 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.35)] ring-1 ring-ink/10 backdrop-blur"
            style={{ left: drag.x, top: drag.y }}
          >
            <IconBubble icon={resolveIcon(draggingWallet.icon)} color={draggingWallet.color} />
            <span className="max-w-[72px] truncate text-[10.5px] font-medium text-ink">
              {draggingWallet.name}
            </span>
          </div>,
          document.body,
        )}
    </>
  )
}
