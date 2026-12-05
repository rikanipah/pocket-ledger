import { useState } from 'react'
import type { ReactNode } from 'react'
import { OverlayContext } from './overlayContext'

export function OverlayProvider({ children }: { children: ReactNode }) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  return (
    <OverlayContext.Provider value={root}>
      {children}
      <div
        ref={setRoot}
        className="pointer-events-none absolute inset-0 z-50"
        aria-live="polite"
      />
    </OverlayContext.Provider>
  )
}
