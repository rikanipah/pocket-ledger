import { useState } from 'react'
import { ArrowLeftRight, ArrowRight, Pencil, Trash2 } from 'lucide-react'
import type { Transaction } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { txCents } from '../lib/calc'
import { formatAmount } from '../lib/money'
import { formatDateTime } from '../lib/date'
import { resolveIcon } from '../lib/icons'
import { Sheet } from './Sheet'
import { Button, IconBubble } from './ui'

const TYPE_LABEL = { expense: '支出', income: '收入', transfer: '钱包互转' } as const
const TYPE_COLOR = { expense: '#F43F5E', income: '#10B981', transfer: '#0EA5E9' } as const

export function TxDetailSheet({
  tx,
  onClose,
  onEdit,
}: {
  tx: Transaction | null
  onClose: () => void
  onEdit: (tx: Transaction) => void
}) {
  const { walletById, categoryById, deleteTransaction } = useLedger()
  const [confirming, setConfirming] = useState(false)

  if (!tx) return null

  const cents = txCents(tx)
  const isTransfer = tx.type === 'transfer'
  const category = categoryById(tx.categoryId)
  const fromWallet = walletById(tx.walletId)
  const toWallet = walletById(tx.toWalletId)
  const color = TYPE_COLOR[tx.type]
  const Icon = isTransfer ? ArrowLeftRight : resolveIcon(category?.icon)

  const sign = tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''
  const rows: { label: string; value: string }[] = [
    { label: '类型', value: TYPE_LABEL[tx.type] },
    ...(isTransfer
      ? [
          { label: '转出钱包', value: fromWallet?.name ?? '已删除钱包' },
          { label: '转入钱包', value: toWallet?.name ?? '已删除钱包' },
        ]
      : [
          { label: '分类', value: category?.name ?? '未分类' },
          { label: '钱包', value: fromWallet?.name ?? '已删除钱包' },
        ]),
    { label: '备注', value: tx.note || '—' },
    { label: '时间', value: formatDateTime(tx.timestamp) },
  ]

  return (
    <Sheet
      open={!!tx}
      onClose={() => {
        setConfirming(false)
        onClose()
      }}
      title="流水详情"
      footer={
        confirming ? (
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[12.5px] text-ink-soft">删除后余额与统计将立即重算，确认？</p>
            <Button variant="soft" onClick={() => setConfirming(false)}>
              取消
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteTransaction(tx.id)
                setConfirming(false)
                onClose()
              }}
            >
              删除
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="danger" onClick={() => setConfirming(true)} className="flex-1">
              <Trash2 size={15} />
              删除
            </Button>
            <Button onClick={() => onEdit(tx)} className="flex-1">
              <Pencil size={14} />
              编辑
            </Button>
          </div>
        )
      }
    >
      <div className="flex flex-col items-center pt-1 pb-4">
        <IconBubble icon={Icon} color={isTransfer ? '#0EA5E9' : (category?.color ?? '#94A3B8')} size="lg" />
        <p className="mt-2.5 text-[12px] text-ink-mute">
          {isTransfer ? '钱包互转' : (category?.name ?? '未分类')}
        </p>
        <p className="mt-1 text-[30px] leading-none font-semibold tabular-nums" style={{ color }}>
          {sign}¥{formatAmount(cents)}
        </p>
        {isTransfer && (
          <p className="mt-2 flex items-center gap-1.5 rounded-full bg-transfer/8 px-2.5 py-1 text-[11.5px] text-transfer">
            {fromWallet?.name ?? '已删除钱包'}
            <ArrowRight size={11} />
            {toWallet?.name ?? '已删除钱包'}
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-canvas/70 px-3.5 py-1">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-start justify-between gap-4 border-b border-line/70 py-2.5 last:border-0"
          >
            <span className="shrink-0 text-[12.5px] text-ink-mute">{row.label}</span>
            <span className="text-right text-[12.5px] font-medium break-all text-ink">
              {row.value}
            </span>
          </div>
        ))}
      </div>

      {isTransfer && (
        <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-mute">
          互转不计入本月支出与收入，只改变钱包之间的资金分布
        </p>
      )}
    </Sheet>
  )
}
