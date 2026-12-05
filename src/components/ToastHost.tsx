import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { subscribeToast } from '../lib/toast'

export function ToastHost() {
  const [message, setMessage] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeToast((msg) => {
      setMessage(msg)
      setNonce((n) => n + 1)
      if (timer.current) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setMessage(null), 1900)
    })
    return () => {
      unsubscribe()
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  if (!message) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-24 z-[60] flex justify-center px-8">
      <div
        key={nonce}
        className="animate-toast-in flex max-w-full items-center gap-2 rounded-full bg-ink/92 px-4 py-2 text-[13px] font-medium text-white shadow-lg"
      >
        <Check size={14} className="shrink-0 text-income" />
        <span className="truncate">{message}</span>
      </div>
    </div>
  )
}
