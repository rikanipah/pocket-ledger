import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Clock, Delete, StickyNote } from 'lucide-react'
import type { Transaction } from '../types/ledger'
import type { TransactionInput } from '../store/useLedgerStore'
import { useLedger } from '../store/useLedgerStore'
import { centsToInput, parseYuanToCents, pressKey, toCents, toYuan } from '../lib/money'
import { formatDateTime, nowISO } from '../lib/date'
import { getLastWalletId, setLastWalletId } from '../store/storage'
import { toast } from '../lib/toast'
import { AppIcon } from './AppIcon'
import { Sheet } from './Sheet'
import { DateTimePickerSheet } from './DateTimePickerSheet'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'] as const

function groupInt(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function displayAmount(raw: string): string {
  if (!raw) return '0.00'
  const [intPart, decPart] = raw.split('.')
  const head = groupInt(intPart === '' ? '0' : intPart)
  if (decPart === undefined) return head
  return `${head}.${decPart}`
}

interface QuickEntrySheetProps {
  open: boolean
  mode: 'expense' | 'income'
  categoryId?: string

  initialWalletId?: string

  editing?: Transaction | null
  onClose: () => void
  onSubmit: (input: TransactionInput) => void
}

export function QuickEntrySheet({
  open,
  mode,
  categoryId,
  initialWalletId,
  editing,
  onClose,
  onSubmit,
}: QuickEntrySheetProps) {
  const { wallets, categories, categoryById } = useLedger()

  const activeWallets = useMemo(() => wallets.filter((w) => !w.archived), [wallets])

  const rootCategories = useMemo(
    () => categories.filter((c) => c.type === mode && !c.parentId),
    [categories, mode],
  )

  const [amount, setAmount] = useState('')
  const [walletId, setWalletId] = useState('')
  const [note, setNote] = useState('')
  const [rootId, setRootId] = useState<string | undefined>(categoryId)
  const [subId, setSubId] = useState<string>('')
  const [timeMode, setTimeMode] = useState<'now' | 'custom'>('now')
  const [customISO, setCustomISO] = useState(() => nowISO())
  const [timePickerOpen, setTimePickerOpen] = useState(false)
  const [prevSync, setPrevSync] = useState({
    open,
    editingId: editing?.id,
    categoryId,
    initialWalletId,
  })

  const syncChanged =
    prevSync.open !== open ||
    prevSync.editingId !== editing?.id ||
    prevSync.categoryId !== categoryId ||
    prevSync.initialWalletId !== initialWalletId

  if (syncChanged) {
    setPrevSync({
      open,
      editingId: editing?.id,
      categoryId,
      initialWalletId,
    })
    if (open) {
      const resolve = (id?: string) => {
        const picked = id ? categoryById(id) : undefined
        if (picked?.parentId) return { root: picked.parentId, sub: picked.id }
        return { root: picked?.id, sub: '' }
      }

      if (editing) {
        setAmount(centsToInput(toCents(editing.amount)))
        setWalletId(editing.walletId)
        setNote(editing.note)
        const next = resolve(editing.categoryId ?? categoryId)
        setRootId(next.root)
        setSubId(next.sub)
        setTimeMode('custom')
        setCustomISO(editing.timestamp)
      } else {
        setAmount('')
        const remembered = getLastWalletId()
        const preferred = initialWalletId || remembered
        const fallback = activeWallets.find((w) => w.id === preferred)?.id ?? activeWallets[0]?.id ?? ''
        setWalletId(fallback)
        setNote('')
        const next = resolve(categoryId)
        setRootId(next.root)
        setSubId(next.sub)
        setTimeMode('now')
        setCustomISO(nowISO())
      }
    }
  }

  const rootCategory = (rootId ? categoryById(rootId) : undefined) ?? rootCategories[0]
  const selectedSub = subId ? categoryById(subId) : undefined

  const category = selectedSub ?? rootCategory

  const confirm = useCallback(() => {
    const cents = parseYuanToCents(amount)
    if (cents === null || cents <= 0) {
      toast('请输入有效金额')
      return
    }
    if (!walletId) {
      toast('请选择钱包')
      return
    }
    if (!category) {
      toast('请先添加一个分类')
      return
    }
    let timestamp: string
    if (timeMode === 'custom') {
      timestamp = customISO
    } else {
      timestamp = editing ? editing.timestamp : nowISO()
    }
    onSubmit({
      type: mode,
      amount: toYuan(cents),
      categoryId: category.id,
      walletId,
      note,
      timestamp,
    })
    setLastWalletId(walletId)
  }, [amount, walletId, category, timeMode, customISO, editing, mode, note, onSubmit])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      const el = document.activeElement
      const tag = el?.tagName.toLowerCase()
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return
      if (e.key === 'Enter') {
        e.preventDefault()
        confirm()
        return
      }
      if (/^\d$/.test(e.key)) {
        e.preventDefault()
        setAmount((prev) => pressKey(prev, e.key))
      } else if (e.key === '.') {
        e.preventDefault()
        setAmount((prev) => pressKey(prev, '.'))
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        setAmount((prev) => pressKey(prev, 'back'))
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, confirm])

  const amountColor = mode === 'expense' ? '#F43F5E' : '#10B981'

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? '编辑流水' : mode === 'expense' ? '记一笔支出' : '记一笔收入'}
      fullHeight
      footer={
        <button
          type="button"
          onClick={confirm}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl py-3.5 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.8)] transition active:scale-[0.99]"
          style={{ backgroundColor: amountColor }}
        >
          <Check size={17} strokeWidth={2.6} />
          {editing ? '保存修改' : '确认记账'}
        </button>
      }
    >
      <div className="select-none">

        <div className="mt-1 flex items-end justify-center gap-1 pb-2">
          <span className="pb-2 text-[20px] font-medium" style={{ color: amountColor }}>
            ¥
          </span>
          <span
            className="text-[40px] leading-none font-semibold tabular-nums"
            style={{ color: amount ? amountColor : '#CBD5E1' }}
          >
            {displayAmount(amount)}
          </span>
        </div>

        <div className="mt-3 rounded-xl border border-line bg-white px-3 py-2.5">
          <div className="flex items-center gap-2">
            <Clock size={15} className="shrink-0 text-ink-mute" />
            <button
              type="button"
              onClick={() => setTimeMode('now')}
              className={`rounded-full px-2 py-1 text-[12px] font-medium transition ${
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
              className={`rounded-full px-2 py-1 text-[12px] font-medium tabular-nums transition ${
                timeMode === 'custom' ? 'bg-ink text-white' : 'text-ink-mute'
              }`}
            >
              {timeMode === 'custom' ? formatDateTime(customISO) : '选择时间'}
            </button>
            <span className="ml-auto text-[11px] text-ink-mute">
              {timeMode === 'now' ? '确认时记录' : '补记'}
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
          <StickyNote size={15} className="shrink-0 text-ink-mute" />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={mode === 'expense' ? '备注，如「食堂午饭」' : '备注，如「九月工资」'}
            maxLength={60}
            className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-ink-mute/80"
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setAmount((prev) => pressKey(prev, key))}
              className="flex h-11 items-center justify-center rounded-xl bg-canvas/80 text-[19px] font-medium text-ink transition active:scale-[0.96] active:bg-line"
            >
              {key === 'back' ? <Delete size={18} className="text-ink-soft" /> : key}
            </button>
          ))}
        </div>
      </div>

      <DateTimePickerSheet
        open={timePickerOpen}
        value={customISO}
        onClose={() => setTimePickerOpen(false)}
        onChange={(iso) => {
          setCustomISO(iso)
          setTimeMode('custom')
        }}
      />
    </Sheet>
  )
}

export function WalletTag({ id }: { id: string }) {
  const { walletById } = useLedger()
  const wallet = walletById(id)
  return (
    <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-mute">
      <AppIcon name={wallet?.icon ?? 'Wallet'} size={12} />
      {wallet?.name ?? '已删除钱包'}
    </span>
  )
}
