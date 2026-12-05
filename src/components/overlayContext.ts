import { createContext, useContext } from 'react'

export const OverlayContext = createContext<HTMLDivElement | null>(null)

export function useOverlayRoot(): HTMLDivElement | null {
  return useContext(OverlayContext)
}
