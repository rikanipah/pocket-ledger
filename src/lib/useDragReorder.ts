import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

interface Session {
  startIndex: number
  startY: number
  itemTop: number
  listTop: number
  height: number
  current: number
}

export interface DragReorder {

  activeIndex: number | null

  offset: number

  handleProps: (index: number) => {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void
  }
}

export function useDragReorder(
  count: number,
  onMove: (from: number, to: number) => void,
): DragReorder {
  const [state, setState] = useState<{ index: number; offset: number } | null>(null)
  const session = useRef<Session | null>(null)

  const handleProps = useCallback(
    (index: number) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        const handle = e.currentTarget
        const item = handle.closest('[data-reorder-item]') as HTMLElement | null
        const list = handle.closest('[data-reorder-list]') as HTMLElement | null
        if (!item || !list) return
        e.preventDefault()
        try {
          handle.setPointerCapture(e.pointerId)
        } catch {

        }
        const itemRect = item.getBoundingClientRect()
        const listRect = list.getBoundingClientRect()
        session.current = {
          startIndex: index,
          startY: e.clientY,
          itemTop: itemRect.top,
          listTop: listRect.top,
          height: itemRect.height || 1,
          current: index,
        }
        setState({ index, offset: 0 })
      },

      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const s = session.current
        if (!s) return
        const raw = Math.round((e.clientY - s.listTop - s.height / 2) / s.height)
        const target = Math.max(0, Math.min(count - 1, raw))
        const offset = e.clientY - s.startY - (target - s.startIndex) * s.height
        setState({ index: target, offset })
        if (target !== s.current) {
          onMove(s.current, target)
          s.current = target
        }
      },

      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        if (!session.current) return
        try {
          e.currentTarget.releasePointerCapture(e.pointerId)
        } catch {

        }
        session.current = null
        setState(null)
      },

      onPointerCancel: () => {
        session.current = null
        setState(null)
      },
    }),
    [count, onMove],
  )

  return {
    activeIndex: state ? state.index : null,
    offset: state ? state.offset : 0,
    handleProps,
  }
}
