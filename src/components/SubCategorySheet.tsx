import { useMemo, useState } from 'react'
import { Check, ChevronRight, Wallet as WalletIcon } from 'lucide-react'
import { useLedger } from '../store/useLedgerStore'
import { formatAmount } from '../lib/money'
import { getLastWalletId } from '../store/storage'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { Sheet } from './Sheet'
import { WalletSelectSheet } from './WalletSelectSheet'
import { Button, IconBubble } from './ui'

export function SubCategorySheet({
  open,
  rootId,
  onClose,
  onConfirm,
}: {
  open: boolean
  rootId: string | null
  onClose: () => void
  onConfirm: (payload: { categoryId: string; walletId: string }) => void
}) {
  const { categories, wallets, balanceOf, homeWallets } = useLedger()
  const [subId, setSubId] = useState('')
  const [walletId, setWalletId] = useState('')
  const [walletPickerOpen, setWalletPickerOpen] = useState(false)

  const root = rootId ? categories.find((c) => c.id === rootId) : undefined
  const children = useMemo(
    () => categories.filter((c) => c.parentId === rootId),
    [categories, rootId],
  )
  const activeWallets = useMemo(() => wallets.filter((w) => !w.archived), [wallets])

  const [prevSync, setPrevSync] = useState({ open, rootId })
  if (open && (!prevSync.open || prevSync.rootId !== rootId)) {
    setPrevSync({ open, rootId })
    setSubId('')
    setWalletPickerOpen(false)
    const remembered = getLastWalletId()
    const firstOrdered = homeWallets()[0]?.id
    const fallback =
      activeWallets.find((w) => w.id === remembered)?.id ??
      firstOrdered ??
      activeWallets[0]?.id ??
      ''
    setWalletId(fallback)
  } else if (prevSync.open !== open || prevSync.rootId !== rootId) {
    setPrevSync({ open, rootId })
  }

  if (!root) return null

  const RootIcon = resolveIcon(root.icon)
  const selectedWallet = activeWallets.find((w) => w.id === walletId)

  const submit = () => {
    if (!walletId) {
      toast('请先选择钱包')
      return
    }
    onConfirm({ categoryId: subId || root.id, walletId })
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title={root.name}
        footer={
          <div className="flex gap-2">
            <Button variant="soft" onClick={onClose} className="flex-1">
              取消
            </Button>
            <Button onClick={submit} className="flex-1">
              确认
            </Button>
          </div>
        }
      >

        <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
          <button
            type="button"
            onClick={() => setSubId('')}
            className={`flex w-full items-center gap-3 px-3 py-3 text-left transition active:bg-canvas ${
              subId === '' ? 'bg-canvas/60' : ''
            }`}
          >
            <IconBubble icon={RootIcon} color={root.color} size="sm" />
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
              不分类
            </span>
            <span className="shrink-0 text-[11.5px] text-ink-mute">{root.name}</span>
            {subId === '' && <Check size={15} className="shrink-0 text-ink" />}
          </button>

          {children.map((child) => {
            const active = child.id === subId
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => setSubId(child.id)}
                className={`flex w-full items-center gap-3 border-t border-line/60 px-3 py-3 text-left transition active:bg-canvas ${
                  active ? 'bg-canvas/60' : ''
                }`}
              >
                <IconBubble icon={resolveIcon(child.icon)} color={child.color} size="sm" />
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                  {child.name}
                </span>
                {active && <Check size={15} className="shrink-0 text-ink" />}
              </button>
            )
          })}
        </div>

        <p className="mt-4 mb-1.5 px-1 text-[11px] font-medium tracking-wide text-ink-mute">
          钱包
        </p>
        <button
          type="button"
          onClick={() => setWalletPickerOpen(true)}
          className="flex w-full items-center gap-3 rounded-2xl border border-line/70 bg-white px-3 py-3 text-left transition active:bg-canvas"
        >
          {selectedWallet ? (
            <>
              <IconBubble
                icon={resolveIcon(selectedWallet.icon)}
                color={selectedWallet.color}
                size="sm"
              />
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                {selectedWallet.name}
              </span>
              <span className="shrink-0 text-[12px] tabular-nums text-ink-mute">
                ¥{formatAmount(balanceOf(selectedWallet.id))}
              </span>
            </>
          ) : (
            <>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-canvas text-ink-mute">
                <WalletIcon size={16} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink-mute">
                选择钱包
              </span>
            </>
          )}
          <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
        </button>
      </Sheet>

      <WalletSelectSheet
        open={walletPickerOpen}
        value={walletId}
        onClose={() => setWalletPickerOpen(false)}
        onSelect={(id) => setWalletId(id)}
      />
    </>
  )
}
