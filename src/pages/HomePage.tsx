import { useMemo, useState } from 'react'
import { BookOpen, Plus } from 'lucide-react'
import type { Transaction } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import type { TransactionInput } from '../store/useLedgerStore'
import { sortDesc } from '../lib/calc'
import { resolveIcon } from '../lib/icons'
import { toast } from '../lib/toast'
import { Segmented, IconBubble, PageHeader, SectionHeader, EmptyState } from '../components/ui'
import { dayKey } from '../lib/date'
import { WalletGrid } from '../components/WalletCards'
import { Sheet } from '../components/Sheet'
import { TransactionList } from '../components/TransactionList'
import { TxFormSubPage } from '../components/TxFormSubPage'
import { TransferPanel } from '../components/TransferPanel'
import { TxDetailSheet } from '../components/TxDetailSheet'
import { TxEditor } from '../components/TxEditor'

type Mode = 'expense' | 'income' | 'transfer'

const MODE_COLOR: Record<Mode, string> = {
  expense: '#F43F5E',
  income: '#10B981',
  transfer: '#0EA5E9',
}

function todayText(): string {
  const d = new Date()
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
  return `${d.getMonth() + 1}月${d.getDate()}日 ${week}`
}

export function HomePage({
  onOpenWallet,
  onGoLedger,
}: {
  onOpenWallet: (id: string) => void
  onGoLedger: () => void
  onGoManage?: (section?: 'wallet' | 'category') => void
}) {
  const { transactions, addTransaction, wallets, homeCategoriesOf } = useLedger()
  const [mode, setMode] = useState<Mode>('expense')
  const [entryOpen, setEntryOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState<string | undefined>()
  const [detailTx, setDetailTx] = useState<Transaction | null>(null)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [walletsSheetOpen, setWalletsSheetOpen] = useState(false)

  const activeWalletCount = useMemo(
    () => wallets.filter((w) => !w.archived).length,
    [wallets],
  )

  const shownCategories = useMemo(
    () => (mode === 'transfer' ? [] : homeCategoriesOf(mode)),
    [homeCategoriesOf, mode],
  )

  const [today] = useState(() => dayKey(new Date()))

  const recent = useMemo(() => {
    const todayList = transactions.filter((tx) => dayKey(new Date(tx.timestamp)) === today)
    const list = mode === 'transfer' ? todayList.filter((tx) => tx.type === 'transfer') : todayList
    return sortDesc(list).slice(0, 12)
  }, [transactions, mode, today])

  const openEntry = (categoryId?: string) => {
    setActiveCategory(categoryId)
    setEntryOpen(true)
  }

  const submitEntry = (input: TransactionInput) => {
    addTransaction(input)
    setEntryOpen(false)
    toast(input.type === 'expense' ? '已记一笔支出' : '已记一笔收入')
  }

  const submitTransfer = (input: TransactionInput) => {
    addTransaction(input)
    toast('已记录钱包互转')
  }

  return (
    <div className="pb-4">
      <PageHeader
        title="记账"
        right={<span className="text-[12.5px] font-medium text-ink-mute">{todayText()}</span>}
      />

      <div className="px-5">
        <Segmented
          value={mode}
          onChange={(next) => setMode(next)}
          activeColor={MODE_COLOR[mode]}
          options={[
            { value: 'expense', label: '支出' },
            { value: 'income', label: '收入' },
            { value: 'transfer', label: '钱包互转' },
          ]}
        />
      </div>

      {mode === 'transfer' ? (
        <div className="mt-3 px-5">
          <TransferPanel onSubmit={submitTransfer} />
        </div>
      ) : (
        <div className="mt-3 px-5">
          <div className="grid grid-cols-4 gap-x-1 gap-y-2.5 rounded-[20px] border border-white bg-white p-3 shadow-[0_2px_12px_-8px_rgba(15,23,42,0.2)]">
            {shownCategories.map((category) => {
              const Icon = resolveIcon(category.icon)
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => openEntry(category.id)}
                  className="flex flex-col items-center gap-1.5 rounded-xl py-1.5 transition active:scale-95 active:bg-canvas/80"
                >
                  <IconBubble icon={Icon} color={category.color} />
                  <span className="w-full truncate px-0.5 text-center text-[10.5px] leading-tight text-ink-soft">
                    {category.name}
                  </span>
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => openEntry(undefined)}
              className="flex flex-col items-center gap-1.5 rounded-xl py-1.5 transition active:scale-95"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[13px] border border-dashed border-[#D9DEE7] text-ink-mute">
                <Plus size={18} strokeWidth={2.2} />
              </span>
              <span className="w-full truncate text-center text-[10.5px] leading-tight text-ink-mute">
                记账
              </span>
            </button>
          </div>
        </div>
      )}

      <SectionHeader
        title="我的钱包"
        action={activeWalletCount > 4 ? '查看全部' : undefined}
        onAction={activeWalletCount > 4 ? () => setWalletsSheetOpen(true) : undefined}
      />
      <WalletGrid onOpenWallet={onOpenWallet} limit={4} />

      <Sheet
        open={walletsSheetOpen}
        onClose={() => setWalletsSheetOpen(false)}
        title="全部钱包"
        subtitle={`共 ${activeWalletCount} 个可用钱包`}
      >
        <WalletGrid
          padded={false}
          onOpenWallet={(id) => {
            setWalletsSheetOpen(false)
            onOpenWallet(id)
          }}
        />
      </Sheet>

      <SectionHeader
        title={mode === 'transfer' ? '最近流转' : '最近流水'}
        action="查看全部"
        onAction={onGoLedger}
      />
      <TransactionList
        items={recent}
        onSelect={(tx) => setDetailTx(tx)}
        empty={
          <EmptyState
            icon={BookOpen}
            title={mode === 'transfer' ? '今天还没有互转' : '今天还没有记账'}
            description={
              mode === 'transfer'
                ? '选好转出与转入钱包，记一笔流转'
                : '点上方任意分类即可记下今天的账'
            }
          />
        }
      />

      <TxFormSubPage
        open={entryOpen}
        mode={mode === 'income' ? 'income' : 'expense'}
        initialCategoryId={activeCategory}
        onClose={() => setEntryOpen(false)}
        onSubmit={submitEntry}
      />

      <TxDetailSheet
        tx={detailTx}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => {
          setDetailTx(null)
          setEditTx(tx)
        }}
      />

      <TxEditor tx={editTx} onClose={() => setEditTx(null)} />
    </div>
  )
}
