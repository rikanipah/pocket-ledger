import { useMemo } from 'react'
import { ChevronRight, TrendingDown, TrendingUp } from 'lucide-react'
import { useLedger } from '../store/useLedgerStore'
import { filterByMonth, totals } from '../lib/calc'
import { formatAmount } from '../lib/money'
import { currentMonthKey } from '../lib/date'
import { resolveIcon } from '../lib/icons'
import { withAlpha } from '../lib/color'

export function AssetsCard() {
  const { transactions, totalAssets } = useLedger()
  const brief = useMemo(
    () => totals(filterByMonth(transactions, currentMonthKey())),
    [transactions],
  )
  const negative = totalAssets < 0

  return (
    <section className="mx-5 rounded-[22px] border border-white bg-white p-4 shadow-[0_2px_14px_-8px_rgba(15,23,42,0.28)]">
      <div className="flex items-baseline justify-between">
        <p className="text-[11.5px] font-medium tracking-wide text-ink-mute">
          总资产 · 净资产
        </p>
        <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] text-ink-mute">
          全部钱包
        </span>
      </div>
      <p
        className="mt-1 flex items-baseline gap-0.5 text-[30px] leading-none font-semibold tabular-nums tracking-tight"
        style={{ color: negative ? '#F43F5E' : '#0F172A' }}
      >
        <span className="text-[16px] font-medium text-ink-mute">¥</span>
        {formatAmount(Math.abs(totalAssets))}
      </p>

      <div className="mt-3.5 flex items-stretch gap-3 border-t border-line/80 pt-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[10.5px] text-ink-mute">
            <TrendingDown size={11} className="text-expense" />
            本月支出
          </p>
          <p className="mt-0.5 truncate text-[14.5px] font-semibold tabular-nums text-expense">
            ¥{formatAmount(brief.expense)}
          </p>
        </div>
        <div className="w-px bg-line" />
        <div className="min-w-0 flex-1 pl-1">
          <p className="flex items-center gap-1 text-[10.5px] text-ink-mute">
            <TrendingUp size={11} className="text-income" />
            本月收入
          </p>
          <p className="mt-0.5 truncate text-[14.5px] font-semibold tabular-nums text-income">
            ¥{formatAmount(brief.income)}
          </p>
        </div>
      </div>
    </section>
  )
}

export function WalletGrid({
  onOpenWallet,
  limit,
  padded = true,
}: {
  onOpenWallet: (id: string) => void
  limit?: number

  padded?: boolean
}) {
  const { wallets, balanceOf, homeWallets } = useLedger()

  const active = useMemo(() => wallets.filter((w) => !w.archived), [wallets])
  const visible = useMemo(
    () => (limit ? homeWallets().slice(0, limit) : active),
    [limit, homeWallets, active],
  )

  if (active.length === 0) {
    return (
      <p className={`${padded ? 'px-5' : ''} py-3 text-[12px] text-ink-mute`}>
        暂无钱包，请到「设置」页添加
      </p>
    )
  }

  return (
    <div className={`grid grid-cols-2 gap-2.5 ${padded ? 'px-5' : ''}`}>
      {visible.map((wallet) => {
        const Icon = resolveIcon(wallet.icon)
        const balance = balanceOf(wallet.id)
        return (
          <button
            key={wallet.id}
            type="button"
            onClick={() => onOpenWallet(wallet.id)}
            className="group flex flex-col gap-1.5 rounded-2xl border border-white bg-white p-3 text-left shadow-[0_2px_10px_-6px_rgba(15,23,42,0.2)] transition active:scale-[0.98]"
          >
            <div className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px]"
                style={{ backgroundColor: withAlpha(wallet.color, 0.12), color: wallet.color }}
              >
                <Icon size={14} strokeWidth={2.2} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium text-ink-soft">
                {wallet.name}
              </span>
              <ChevronRight
                size={12}
                className="shrink-0 text-ink-mute/60 transition group-hover:translate-x-0.5"
              />
            </div>
            <p
              className="text-[17px] leading-none font-semibold tabular-nums"
              style={{ color: balance < 0 ? '#F43F5E' : '#0F172A' }}
            >
              {formatAmount(balance)}
            </p>
          </button>
        )
      })}
    </div>
  )
}
