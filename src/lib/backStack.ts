import { useEffect, useRef } from 'react'

type BackHandler = () => void

interface BackEntry {
  id: number
  handler: BackHandler
}

let nextId = 1
const stack: BackEntry[] = []

export function pushBackHandler(handler: BackHandler): () => void {
  const id = nextId++
  stack.push({ id, handler })
  return () => {
    const idx = stack.findIndex((entry) => entry.id === id)
    if (idx !== -1) stack.splice(idx, 1)
  }
}

export function triggerBackHandler(): boolean {
  const top = stack[stack.length - 1]
  if (!top) return false
  top.handler()
  return true
}

export function useBackHandler(active: boolean, handler: BackHandler): void {
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    if (!active) return
    return pushBackHandler(() => handlerRef.current())
  }, [active])
}
