import { useMemo, useState } from 'react'
import { ArrowLeftRight, Check, ChevronDown, Clock } from 'lucide-react'
import type { Transaction } from '../types/ledger'
import type { TransactionInput } from '../store/useLedgerStore'
import { useLedger } from '../store/useLedgerStore'
import { centsToInput, formatMoney, parseYuanToCents, toCents, toYuan } from '../lib/money'
import { formatDateTime, nowISO } from '../lib/date'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { AppIcon } from './AppIcon'
import { Sheet } from './Sheet'
import { DateTimePickerSheet } from './DateTimePickerSheet'
import { IconBubble } from './ui'

function WalletPickerButton({
  label,
  wallet,
  balance,
  onClick,
}: {
  label: string
  wallet?: { name: string; icon: string; color: string }
  balance: number
  onClick: () => void
}) {
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-1 text-[10.5px] font-medium tracking-wide text-ink-mute">{label}</p>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-2 rounded-xl border border-line bg-white px-2.5 py-2 text-left transition active:scale-[0.98] active:bg-canvas"
      >
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px]"
          style={{
            backgroundColor: wallet ? `${wallet.color}1F` : '#F1F3F7',
            color: wallet?.color ?? '#94A3B8',
          }}
        >
          <AppIcon name={wallet?.icon} size={13} strokeWidth={2.2} />
        </span>
        <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">
          {wallet?.name ?? '选择钱包'}
        </span>
        <ChevronDown size={13} className="shrink-0 text-ink-mute" />
      </button>
      <p className="mt-1 truncate pl-0.5 text-[10.5px] tabular-nums text-ink-mute">
        余额 {formatMoney(balance)}
      </p>
    </div>
  )
}

interface TransferPanelProps {

  editing?: Transaction | null
  onSubmit: (input: TransactionInput) => void

  resetAfterSubmit?: boolean
  submitLabel?: string
}

export function TransferPanel({
  editing,
  onSubmit,
  resetAfterSubmit = true,
  submitLabel,
}: TransferPanelProps) {
  const { wallets, balanceOf } = useLedger()
  const activeWallets = useMemo(() => wallets.filter((w) => !w.archived), [wallets])

  const [from, setFrom] = useState(() => editing?.walletId ?? activeWallets[0]?.id ?? '')
  const [to, setTo] = useState(
    () => editing?.toWalletId ?? activeWallets[1]?.id ?? activeWallets[0]?.id ?? '',
  )
  const [amount, setAmount] = useState(() =>
    editing ? centsToInput(toCents(editing.amount)) : '',
  )
  const [note, setNote] = useState(() => editing?.note ?? '')
  const [timeMode, setTimeMode] = useState<'now' | 'custom'>(() => (editing ? 'custom' : 'now'))
  const [customISO, setCustomISO] = useState(() => editing?.timestamp ?? nowISO())
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const [timePickerOpen, setTimePickerOpen] = useState(false)
  const [prevEditingId, setPrevEditingId] = useState(editing?.id)

  if (prevEditingId !== editing?.id) {
    setPrevEditingId(editing?.id)
    if (editing) {
      setFrom(editing.walletId)
      setTo(editing.toWalletId ?? '')
      setAmount(centsToInput(toCents(editing.amount)))
      setNote(editing.note)
      setTimeMode('custom')
      setCustomISO(editing.timestamp)
    } else {
      setFrom(activeWallets[0]?.id ?? '')
      setTo(activeWallets[1]?.id ?? activeWallets[0]?.id ?? '')
      setAmount('')
      setNote('')
      setTimeMode('now')
      setCustomISO(nowISO())
    }
  }

  const swap = () => {
    setFrom(to)
    setTo(from)
  }

  const fromWallet = wallets.find((w) => w.id === from)
  const toWallet = wallets.find((w) => w.id === to)

  const confirm = () => {
    if (!from || !to) {
      toast('请选择转出与转入钱包')
      return
    }
    if (from === to) {
      toast('转出与转入钱包不能相同')
      return
    }
    const cents = parseYuanToCents(amount)
    if (cents === null || cents <= 0) {
      toast('请输入有效金额')
      return
    }
    const timestamp =
      timeMode === 'custom' ? customISO : editing ? editing.timestamp : nowISO()

    onSubmit({
      type: 'transfer',
      amount: toYuan(cents),
      walletId: from,
      toWalletId: to,
      note,
      timestamp,
    })

    if (resetAfterSubmit && !editing) {
      setAmount('')
      setNote('')
      setTimeMode('now')
    }
  }

  if (activeWallets.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white px-4 py-6 text-center">
        <p className="text-[13px] font-medium text-ink-soft">至少需要 2 个钱包才能互转</p>
        <p className="mt-1 text-[11.5px] text-ink-mute">请到「设置」页新增一个钱包</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl bg-white p-3.5 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.16)]">
      <div className="flex items-start gap-2">
        <WalletPickerButton
          label="转出钱包"
          wallet={fromWallet}
          balance={balanceOf(from)}
          onClick={() => setPicking('from')}
        />
        <button
          type="button"
          onClick={swap}
          aria-label="互换转出与转入"
          className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-transfer/10 text-transfer transition active:rotate-180 active:scale-95"
        >
          <ArrowLeftRight size={16} strokeWidth={2.3} />
        </button>
        <WalletPickerButton
          label="转入钱包"
          wallet={toWallet}
          balance={balanceOf(to)}
          onClick={() => setPicking('to')}
        />
      </div>

      <div className="mt-3 flex items-baseline gap-1.5 rounded-xl bg-canvas/70 px-3 py-2.5">
        <span className="text-[16px] font-medium text-transfer">¥</span>
        <input
          value={amount}
          onChange={(e) => {
            const next = e.target.value.replace(/[^\d.]/g, '')
            if (/^\d*(\.\d{0,6})?$/.test(next)) setAmount(next)
          }}
          inputMode="decimal"
          placeholder="0.00"
          className="min-w-0 flex-1 bg-transparent text-[24px] font-semibold tabular-nums text-ink outline-none placeholder:text-ink-mute/50"
        />
      </div>

      <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="备注，如「银行卡充饭卡」"
          maxLength={60}
          className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-ink-mute/80"
        />
      </div>

      <div className="mt-2 flex items-center gap-1.5 px-0.5">
        <Clock size={13} className="shrink-0 text-ink-mute" />
        <button
          type="button"
          onClick={() => setTimeMode('now')}
          className={`rounded-full px-2 py-0.5 text-[11.5px] font-medium transition ${
            timeMode === 'now' ? 'bg-ink text-white' : 'text-ink-mute'
          }`}
        >
          现在
        </button>
        <button
          type="button"
          onClick={() => {
            setCustomISO(timeMode === 'custom' ? customISO : nowISO())
            setTimePickerOpen(true)
          }}
          className={`rounded-full px-2 py-0.5 text-[11.5px] font-medium tabular-nums transition ${
            timeMode === 'custom' ? 'bg-ink text-white' : 'text-ink-mute'
          }`}
        >
          {timeMode === 'custom' ? formatDateTime(customISO) : '补记时间'}
        </button>
      </div>

      <button
        type="button"
        onClick={confirm}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-transfer py-3 text-[14px] font-semibold text-white shadow-[0_8px_20px_-12px_rgba(14,165,233,0.9)] transition active:scale-[0.99]"
      >
        <Check size={16} strokeWidth={2.6} />
        {submitLabel ?? (editing ? '保存修改' : '确认流转')}
      </button>

      <p className="mt-2 text-center text-[10.5px] leading-relaxed text-ink-mute">
        互转只在钱包之间移动资金，<span className="font-medium text-ink-soft">不计入收支统计</span>
      </p>

      <Sheet
        open={!!picking}
        onClose={() => setPicking(null)}
        title={picking === 'to' ? '选择转入钱包' : '选择转出钱包'}
        subtitle="另一端的钱包会自动置灰，避免转到自己"
      >
        <div className="space-y-1.5 pt-1">
          {activeWallets.map((wallet) => {
            const Icon = resolveIcon(wallet.icon)
            const current = picking === 'to' ? to : from
            const opposite = picking === 'to' ? from : to
            const isCurrent = wallet.id === current
            const disabled = wallet.id === opposite
            return (
              <button
                key={wallet.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (picking === 'to') setTo(wallet.id)
                  else setFrom(wallet.id)
                  setPicking(null)
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                  disabled
                    ? 'cursor-not-allowed border-line/60 bg-canvas/40 opacity-45'
                    : isCurrent
                      ? 'border-ink/20 bg-canvas'
                      : 'border-line/70 bg-white active:scale-[0.99] active:bg-canvas'
                }`}
              >
                <IconBubble icon={Icon} color={wallet.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink">{wallet.name}</p>
                  <p className="mt-0.5 text-[10.5px] tabular-nums text-ink-mute">
                    余额 {formatMoney(balanceOf(wallet.id))}
                    {disabled && ' · 已作为另一端'}
                  </p>
                </div>
                {isCurrent && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                    <Check size={13} strokeWidth={3} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </Sheet>

      <DateTimePickerSheet
        open={timePickerOpen}
        value={customISO}
        onClose={() => setTimePickerOpen(false)}
        onChange={(iso) => {
          setCustomISO(iso)
          setTimeMode('custom')
        }}
      />
    </div>
  )
}
