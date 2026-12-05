import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { BookOpen, House, Maximize2, PieChart, Settings, Smartphone } from 'lucide-react'
import { OverlayProvider } from './Overlay'
import { ToastHost } from './ToastHost'

export type TabKey = 'home' | 'ledger' | 'stats' | 'manage'

const TABS: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: 'home', label: '记账', icon: House },
  { key: 'ledger', label: '明细', icon: BookOpen },
  { key: 'stats', label: '统计', icon: PieChart },
  { key: 'manage', label: '设置', icon: Settings },
]

function useMinWidth(px: number): boolean {
  const [match, setMatch] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= px,
  )
  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${px}px)`)
    const onChange = () => setMatch(mql.matches)
    onChange()
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [px])
  return match
}

function BottomNav({
  tab,
  onChange,
}: {
  tab: TabKey
  onChange: (key: TabKey) => void
}) {
  return (
    <nav
      className="absolute inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-stretch justify-around px-2 pt-1.5 pb-1.5">
        {TABS.map((item) => {
          const active = item.key === tab
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onChange(item.key)}
              aria-current={active ? 'page' : undefined}
              className="group relative flex flex-1 flex-col items-center gap-1 rounded-2xl py-1 transition active:scale-95"
            >
              <span
                className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-ink text-white' : 'text-ink-mute'
                }`}
              >
                <Icon size={17} strokeWidth={active ? 2.4 : 2} />
              </span>
              <span
                className={`text-[10px] leading-none tracking-wide ${
                  active ? 'font-semibold text-ink' : 'text-ink-mute'
                }`}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

interface PhoneShellProps {
  tab: TabKey
  onTabChange: (key: TabKey) => void
  children: ReactNode
}

export function PhoneShell({ tab, onTabChange, children }: PhoneShellProps) {
  const isDesktop = useMinWidth(520)
  const [mode, setMode] = useState<'phone' | 'wide'>('phone')
  const framed = isDesktop && mode === 'phone'
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
  }, [tab])

  const screen = (
    <div className="relative h-full w-full overflow-hidden bg-canvas">
      <OverlayProvider>
        <div className="absolute inset-0">
          <main
            ref={mainRef}
            className="no-scrollbar h-full overflow-y-auto overscroll-contain pb-[74px]"
          >
            {children}
          </main>
          <BottomNav tab={tab} onChange={onTabChange} />
        </div>
        <ToastHost />
      </OverlayProvider>
    </div>
  )

  return (
    <div className="flex min-h-full w-full justify-center bg-[#EEF0F5] min-[520px]:items-center min-[520px]:p-6">
      {isDesktop && (
        <div className="fixed top-5 right-5 z-[70] flex items-center gap-1 rounded-full border border-white/70 bg-white/80 p-1 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.28)] backdrop-blur">
          <button
            type="button"
            onClick={() => setMode('phone')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
              mode === 'phone' ? 'bg-ink text-white' : 'text-ink-soft hover:bg-canvas'
            }`}
          >
            <Smartphone size={13} />
            手机框
          </button>
          <button
            type="button"
            onClick={() => setMode('wide')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
              mode === 'wide' ? 'bg-ink text-white' : 'text-ink-soft hover:bg-canvas'
            }`}
          >
            <Maximize2 size={13} />
            宽屏
          </button>
        </div>
      )}

      {framed ? (
        <div className="relative h-[min(880px,92vh)] w-[430px] shrink-0 rounded-[40px] border-[9px] border-[#0F172A] bg-[#0F172A] shadow-[0_36px_80px_-24px_rgba(15,23,42,0.55),0_0_0_1px_rgba(15,23,42,0.08)]">
          <div className="relative h-full w-full overflow-hidden rounded-[31px]">
            {screen}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[80] flex justify-center">
              <div className="mt-2 h-[5px] w-[86px] rounded-full bg-[#0F172A]/12" />
            </div>
          </div>
        </div>
      ) : (
        <div
          className={
            isDesktop
              ? 'relative h-[min(880px,92vh)] w-full max-w-[560px] overflow-hidden rounded-[28px] border border-white/60 shadow-[0_30px_70px_-30px_rgba(15,23,42,0.35)]'
              : 'relative h-[100dvh] w-full overflow-hidden'
          }
        >
          {screen}
        </div>
      )}
    </div>
  )
}
