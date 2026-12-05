import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import type { Transaction } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { groupByDay, txCents } from '../lib/calc'
import { formatAmount } from '../lib/money'
import { formatTime } from '../lib/date'
import { withAlpha } from '../lib/color'
import { AppIcon } from './AppIcon'

interface TransactionListProps {
  items: Transaction[]
  onSelect: (tx: Transaction) => void

  walletFilter?: string
  empty?: ReactNode
}

export function TransactionList({ items, onSelect, walletFilter, empty }: TransactionListProps) {
  const { walletById, categoryById } = useLedger()
  const groups = useMemo(() => groupByDay(items), [items])

  if (items.length === 0) return <>{empty}</>

  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <div key={group.key}>
          <div className="flex items-center justify-between px-5 py-1.5">
            <span className="flex items-baseline gap-1.5 text-[11.5px] font-medium text-ink-mute">
              <span>{group.label}</span>
              <span className="text-[10.5px] font-normal tabular-nums text-ink-mute/75">
                共 {group.items.length} 笔
              </span>
            </span>
            <span className="flex items-center gap-2 text-[10.5px] tabular-nums text-ink-mute">
              {group.expense > 0 && <span>支 ¥{formatAmount(group.expense)}</span>}
              {group.income > 0 && <span className="text-income/80">收 ¥{formatAmount(group.income)}</span>}
            </span>
          </div>
          <div className="mx-5 overflow-hidden rounded-2xl border border-white bg-white shadow-[0_1px_8px_-5px_rgba(15,23,42,0.2)]">
            {group.items.map((tx, index) => (
              <Row
                key={tx.id}
                tx={tx}
                first={index === 0}
                walletFilter={walletFilter}
                onSelect={onSelect}
                walletName={(id) => walletById(id)?.name ?? '已删除钱包'}
                category={categoryById(tx.categoryId)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Row({
  tx,
  first,
  walletFilter,
  onSelect,
  walletName,
  category,
}: {
  tx: Transaction
  first: boolean
  walletFilter?: string
  onSelect: (tx: Transaction) => void
  walletName: (id?: string) => string
  category?: { name: string; color: string; icon: string }
}) {
  const isTransfer = tx.type === 'transfer'
  const cents = txCents(tx)

  let title: string
  let subtitle: string
  let amountText: string
  let amountColor: string

  if (isTransfer) {
    const fromName = walletName(tx.walletId)
    const toName = walletName(tx.toWalletId)
    title = '钱包互转'
    if (walletFilter && tx.toWalletId === walletFilter) {
      subtitle = `来自 ${fromName}`
      amountText = `+${formatAmount(cents)}`
      amountColor = '#0EA5E9'
    } else if (walletFilter && tx.walletId === walletFilter) {
      subtitle = `转至 ${toName}`
      amountText = `-${formatAmount(cents)}`
      amountColor = '#0EA5E9'
    } else {
      subtitle = `${fromName} → ${toName}`
      amountText = formatAmount(cents)
      amountColor = '#64748B'
    }
  } else if (tx.type === 'income') {
    title = category?.name ?? '未分类'
    subtitle = tx.note || walletName(tx.walletId)
    amountText = `+${formatAmount(cents)}`
    amountColor = '#10B981'
  } else {
    title = category?.name ?? '未分类'
    subtitle = tx.note || walletName(tx.walletId)
    amountText = `-${formatAmount(cents)}`
    amountColor = '#F43F5E'
  }

  const iconColor = isTransfer ? '#0EA5E9' : (category?.color ?? '#94A3B8')

  return (
    <button
      type="button"
      onClick={() => onSelect(tx)}
      className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition active:bg-canvas ${
        first ? '' : 'border-t border-line/70'
      }`}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px]"
        style={{ backgroundColor: withAlpha(iconColor, 0.12), color: iconColor }}
      >
        {isTransfer ? (
          <ArrowLeftRight size={16} strokeWidth={2.1} />
        ) : (
          <AppIcon name={category?.icon} size={16} strokeWidth={2.1} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-1.5">
          <span className="truncate text-[13.5px] font-medium text-ink">{title}</span>
          {isTransfer && (
            <span className="shrink-0 rounded-[5px] bg-transfer/10 px-1 py-px text-[9px] font-medium text-transfer">
              互转
            </span>
          )}
        </span>
        <span className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-mute">
          <span className="truncate">{subtitle}</span>
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span
          className="text-[14px] font-semibold tabular-nums"
          style={{ color: amountColor }}
        >
          {amountText}
        </span>
        <span className="text-[10.5px] tabular-nums text-ink-mute">{formatTime(tx.timestamp)}</span>
      </span>
    </button>
  )
}
