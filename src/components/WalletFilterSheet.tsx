import { useMemo, useState } from 'react'
import { Check, ChevronDown, Settings2 } from 'lucide-react'
import type { Wallet } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { formatAmount } from '../lib/money'
import { resolveIcon } from '../lib/icons'
import { Sheet } from './Sheet'
import { WalletManageSheet } from './WalletManageSheet'
import { Button, IconBubble } from './ui'

export function WalletFilterSheet({
  open,
  value,
  onClose,
  onChange,
}: {
  open: boolean
  value?: string
  onClose: () => void
  onChange: (walletId: string | undefined) => void
}) {
  const { wallets, walletGroups, balanceOf } = useLedger()
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [openWallet, setOpenWallet] = useState<string | null>(null)
  const [manageOpen, setManageOpen] = useState(false)

  const active = useMemo(() => wallets.filter((w) => !w.archived), [wallets])
  const roots = useMemo(() => active.filter((w) => !w.parentId), [active])
  const childrenOf = useMemo(() => {
    const map = new Map<string, Wallet[]>()
    for (const w of active) {
      if (!w.parentId) continue
      const list = map.get(w.parentId)
      if (list) list.push(w)
      else map.set(w.parentId, [w])
    }
    return map
  }, [active])

  const sections = useMemo(() => {
    const validIds = new Set(walletGroups.map((g) => g.id))
    const otherGroup = walletGroups.find((g) => g.name === '其他')
    const grouped = walletGroups
      .map((g) => ({
        id: g.id,
        name: g.name,
        items: roots.filter((w) => {
          if (w.groupId && validIds.has(w.groupId)) return w.groupId === g.id
          return otherGroup ? g.id === otherGroup.id : false
        }),
      }))
      .filter((s) => s.items.length > 0)
    if (!otherGroup) {
      const rest = roots.filter((w) => !w.groupId || !validIds.has(w.groupId))
      if (rest.length > 0) grouped.push({ id: '__other__', name: '其他', items: rest })
    }
    return grouped
  }, [roots, walletGroups])

  const pick = (id: string | undefined) => {
    onChange(id)
    onClose()
  }

  return (
    <>
      <Sheet
        open={open && !manageOpen}
        onClose={onClose}
        title="筛选钱包"
        fullHeight
        footer={
          <Button variant="soft" onClick={() => setManageOpen(true)} className="w-full">
            <Settings2 size={15} />
            去管理钱包
          </Button>
        }
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => pick(undefined)}
            className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
              !value ? 'border-ink/20 bg-canvas' : 'border-line/70 bg-white active:bg-canvas'
            }`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#F1F3F7] text-[12px] font-medium text-ink-soft">
              全
            </span>
            <span className="min-w-0 flex-1 text-[13px] font-medium text-ink">全部钱包</span>
            {!value && <Check size={15} className="shrink-0 text-ink" />}
          </button>

          {sections.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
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
                      <div className="border-t border-line/60 bg-canvas/40">
                        {section.items.map((wallet, wIdx) => {
                          const kids = childrenOf.get(wallet.id) ?? []
                          const isWalletOpen = openWallet === wallet.id
                          const selected = value === wallet.id
                          return (
                            <div
                              key={wallet.id}
                              className={wIdx === 0 ? '' : 'border-t border-line/50'}
                            >
                              <div className="flex items-center gap-2 px-3 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => pick(wallet.id)}
                                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition active:opacity-70"
                                >
                                  <IconBubble
                                    icon={resolveIcon(wallet.icon)}
                                    color={wallet.color}
                                    size="sm"
                                  />
                                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                                    {wallet.name}
                                  </span>
                                  <span className="shrink-0 text-[11.5px] tabular-nums text-ink-mute">
                                    ¥{formatAmount(balanceOf(wallet.id))}
                                  </span>
                                  {selected && <Check size={15} className="shrink-0 text-ink" />}
                                </button>
                                {kids.length > 0 && (
                                  <button
                                    type="button"
                                    aria-label="展开子钱包"
                                    onClick={() =>
                                      setOpenWallet((prev) =>
                                        prev === wallet.id ? null : wallet.id,
                                      )
                                    }
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-mute transition active:bg-white"
                                  >
                                    <ChevronDown
                                      size={14}
                                      className={`transition-transform ${
                                        isWalletOpen ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </button>
                                )}
                              </div>

                              {kids.length > 0 && isWalletOpen && (
                                <div className="border-t border-line/40 bg-white/60">
                                  {kids.map((child, cIdx) => {
                                    const childSelected = value === child.id
                                    return (
                                      <button
                                        key={child.id}
                                        type="button"
                                        onClick={() => pick(child.id)}
                                        className={`flex w-full items-center gap-2.5 py-2.5 pr-3 pl-10 text-left transition active:bg-canvas ${
                                          cIdx === 0 ? '' : 'border-t border-line/40'
                                        }`}
                                      >
                                        <IconBubble
                                          icon={resolveIcon(child.icon)}
                                          color={child.color}
                                          size="sm"
                                        />
                                        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-soft">
                                          {child.name}
                                        </span>
                                        <span className="shrink-0 text-[11px] tabular-nums text-ink-mute">
                                          ¥{formatAmount(balanceOf(child.id))}
                                        </span>
                                        {childSelected && (
                                          <Check size={14} className="shrink-0 text-ink" />
                                        )}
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
        </div>
      </Sheet>

      <WalletManageSheet open={manageOpen} directGroup onClose={() => setManageOpen(false)} />
    </>
  )
}
