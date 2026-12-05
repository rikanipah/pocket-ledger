import { useCallback, useEffect, useRef, useState } from 'react'
import { LedgerProvider } from './store/LedgerProvider'
import { PhoneShell } from './components/PhoneShell'
import type { TabKey } from './components/PhoneShell'
import { HomePage } from './pages/HomePage'
import { LedgerPage } from './pages/LedgerPage'
import { StatsPage } from './pages/StatsPage'
import { ManagePage } from './pages/ManagePage'
import { triggerBackHandler } from './lib/backStack'
import { toast } from './lib/toast'

declare global {
  interface Window {
    __handleAppBack?: () => boolean
  }
}

function App() {
  const [tab, setTab] = useState<TabKey>('home')
  const [visited, setVisited] = useState<Record<TabKey, boolean>>({
    home: true,
    ledger: false,
    stats: false,
    manage: false,
  })
  const [walletFilter, setWalletFilter] = useState<string | undefined>(undefined)
  const [manageIntent, setManageIntent] = useState<{
    section: 'wallet' | 'category'
    token: number
  } | null>(null)

  const tabRef = useRef<TabKey>(tab)
  const tabHistoryRef = useRef<TabKey[]>([])
  const lastBackRef = useRef(0)

  useEffect(() => {
    tabRef.current = tab
  }, [tab])

  const activateTab = useCallback((next: TabKey) => {
    setVisited((prev) => (prev[next] ? prev : { ...prev, [next]: true }))
    setTab(next)
  }, [])

  const navigateTab = useCallback(
    (next: TabKey) => {
      const current = tabRef.current
      if (next !== current) {
        const history = tabHistoryRef.current
        if (history[history.length - 1] !== current) {
          history.push(current)
          if (history.length > 20) history.shift()
        }
        activateTab(next)
      }
    },
    [activateTab],
  )

  useEffect(() => {
    window.__handleAppBack = () => {
      if (triggerBackHandler()) return true
      const history = tabHistoryRef.current
      while (history.length > 0) {
        const prev = history.pop()!
        if (prev !== tabRef.current) {
          if (prev !== 'manage') setManageIntent(null)
          activateTab(prev)
          return true
        }
      }
      if (tabRef.current !== 'home') {
        setManageIntent(null)
        activateTab('home')
        return true
      }
      const now = Date.now()
      if (now - lastBackRef.current < 2000) {
        return false
      }
      lastBackRef.current = now
      toast('再按一次退出应用')
      return true
    }
    return () => {
      delete window.__handleAppBack
    }
  }, [activateTab])

  const consumeIntent = useCallback(() => setManageIntent(null), [])

  const changeTab = (next: TabKey) => {
    if (next !== 'manage') setManageIntent(null)
    navigateTab(next)
  }

  const openWallet = (id: string) => {
    setWalletFilter(id)
    navigateTab('ledger')
  }

  const goLedger = () => {
    setWalletFilter(undefined)
    navigateTab('ledger')
  }

  const goManage = (section: 'wallet' | 'category' = 'wallet') => {
    setManageIntent({ section, token: Date.now() })
    navigateTab('manage')
  }

  return (
    <LedgerProvider>
      <PhoneShell tab={tab} onTabChange={changeTab}>
        <div className={tab === 'home' ? 'block' : 'hidden'}>
          <HomePage
            onOpenWallet={openWallet}
            onGoLedger={goLedger}
            onGoManage={goManage}
          />
        </div>
        {visited.ledger && (
          <div className={tab === 'ledger' ? 'block' : 'hidden'}>
            <LedgerPage walletFilter={walletFilter} setWalletFilter={setWalletFilter} />
          </div>
        )}
        {visited.stats && (
          <div className={tab === 'stats' ? 'block' : 'hidden'}>
            <StatsPage />
          </div>
        )}
        {visited.manage && (
          <div className={tab === 'manage' ? 'block' : 'hidden'}>
            <ManagePage intent={manageIntent} onIntentConsumed={consumeIntent} />
          </div>
        )}
      </PhoneShell>
    </LedgerProvider>
  )
}

export default App
