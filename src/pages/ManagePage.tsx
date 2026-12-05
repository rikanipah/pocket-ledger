import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  ChevronRight,
  Database,
  Download,
  FileJson,
  Info,
  RotateCcw,
  Settings2,
  Tags,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react'
import type { LedgerBackup } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { formatMoney } from '../lib/money'
import { formatDateTime } from '../lib/date'
import { toast } from '../lib/toast'
import { downloadBackup, downloadCsv, readFileAsText, validateBackup } from '../store/storage'
import { Button, PageHeader } from '../components/ui'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { WalletManageSheet } from '../components/WalletManageSheet'
import { CategoryManageSheet } from '../components/CategoryManageSheet'

interface ConfirmState {
  title: string
  description: string
  confirmText: string
  tone: 'danger' | 'primary'
  onConfirm: () => void
}

interface EntryRowProps {
  icon: typeof Wallet
  tint: string
  color: string
  title: string
  subtitle: string
  onClick: () => void
  divider?: boolean
}

function EntryRow({ icon: Icon, tint, color, title, subtitle, onClick, divider }: EntryRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition active:bg-canvas ${
        divider ? 'border-t border-line/70' : ''
      }`}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
        style={{ backgroundColor: tint, color }}
      >
        <Icon size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block truncate text-[10.5px] tabular-nums text-ink-mute">
          {subtitle}
        </span>
      </span>
      <ChevronRight size={15} className="shrink-0 text-ink-mute/70" />
    </button>
  )
}

export function ManagePage({
  intent,
  onIntentConsumed,
}: {
  intent?: { section: 'wallet' | 'category'; token: number } | null

  onIntentConsumed?: () => void
} = {}) {
  const {
    wallets,
    categories,
    transactions,
    totalAssets,
    replaceAll,
    loadDemo,
    resetToDefault,
    clearTransactions,
    snapshot,
  } = useLedger()

  const [activePage, setActivePage] = useState<'wallet' | 'category' | 'backup' | 'other' | null>(
    null,
  )
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [pendingImport, setPendingImport] = useState<LedgerBackup | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [prevIntentToken, setPrevIntentToken] = useState<number | null>(null)
  if (intent && intent.token !== prevIntentToken) {
    setPrevIntentToken(intent.token)
    setActivePage(intent.section === 'category' ? 'category' : 'wallet')
  }

  useEffect(() => {
    if (!intent) return
    onIntentConsumed?.()
  }, [intent, onIntentConsumed])

  const rootCount = categories.filter((c) => !c.parentId).length

  const handleExportJson = () => {
    toast(`已导出 ${downloadBackup(snapshot())}`)
  }

  const handleExportCsv = () => {
    if (transactions.length === 0) {
      toast('暂无流水可导出')
      return
    }
    toast(`已导出 ${downloadCsv(snapshot())}`)
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await readFileAsText(file)
      const raw: unknown = JSON.parse(text)
      const result = validateBackup(raw, { requireSchemaVersion: true })
      if (!result.ok) {
        toast(result.error)
        return
      }
      setPendingImport(result.data)
    } catch {
      toast('JSON 解析失败，请检查文件内容')
    }
  }

  const applyImport = () => {
    if (!pendingImport) return
    replaceAll({
      wallets: pendingImport.wallets,
      walletGroups: pendingImport.walletGroups ?? [],
      groups: pendingImport.groups ?? [],
      categories: pendingImport.categories,
      transactions: pendingImport.transactions,
      homeCategoryIds: pendingImport.homeCategoryIds,
      homeWalletIds: pendingImport.homeWalletIds,
    })
    setPendingImport(null)
    toast('备份已恢复')
  }

  return (
    <div className="pb-6">
      <PageHeader title="设置" />

      <div className="mx-5 mt-1 overflow-hidden rounded-2xl border border-white bg-white shadow-[0_1px_8px_-5px_rgba(15,23,42,0.2)]">
        <EntryRow
          icon={Wallet}
          tint="#EEF2FF"
          color="#6366F1"
          title="管理钱包"
          subtitle={`${wallets.length} 个钱包 · 合计 ${formatMoney(totalAssets)}`}
          onClick={() => setActivePage('wallet')}
        />
        <EntryRow
          icon={Tags}
          tint="#F1F5F9"
          color="#475569"
          title="管理分类"
          subtitle={`${rootCount} 个一级分类 · 含小类共 ${categories.length} 个`}
          onClick={() => setActivePage('category')}
          divider
        />
        <EntryRow
          icon={Database}
          tint="#ECFDF5"
          color="#10B981"
          title="数据备份与迁移"
          subtitle="导出 JSON / 导入恢复 / 导出 CSV"
          onClick={() => setActivePage('backup')}
          divider
        />
        <EntryRow
          icon={Settings2}
          tint="#FFF7ED"
          color="#F97316"
          title="其它"
          subtitle="示例数据 · 清空数据"
          onClick={() => setActivePage('other')}
          divider
        />
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFile}
        className="hidden"
      />

      <WalletManageSheet open={activePage === 'wallet'} onClose={() => setActivePage(null)} />
      <CategoryManageSheet open={activePage === 'category'} onClose={() => setActivePage(null)} />

      <SubPage
        open={activePage === 'backup'}
        onBack={() => setActivePage(null)}
        title="数据备份与迁移"
      >
        <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink/5 text-ink">
              <Download size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-ink">导出 JSON 完整备份</span>
              <span className="block text-[10.5px] text-ink-mute">
                含钱包、分类与全部流水，可 100% 还原
              </span>
            </span>
            <ChevronRight size={14} className="shrink-0 text-ink-mute" />
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-3 border-t border-line/70 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink/5 text-ink">
              <Upload size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-ink">导入 JSON 备份恢复</span>
              <span className="block text-[10.5px] text-ink-mute">
                校验通过后二次确认，覆盖当前数据
              </span>
            </span>
            <ChevronRight size={14} className="shrink-0 text-ink-mute" />
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex w-full items-center gap-3 border-t border-line/70 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink/5 text-ink">
              <FileJson size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-ink">导出 CSV 账单</span>
              <span className="block text-[10.5px] text-ink-mute">
                带 UTF-8 BOM，Excel 打开中文不乱码
              </span>
            </span>
            <ChevronRight size={14} className="shrink-0 text-ink-mute" />
          </button>
        </div>
      </SubPage>

      <SubPage open={activePage === 'other'} onBack={() => setActivePage(null)} title="其它">
        <div className="overflow-hidden rounded-2xl border border-line/70 bg-white">
          <button
            type="button"
            onClick={() =>
              setConfirm({
                title: '载入示例数据？',
                description:
                  '会用一套演示流水（含银行卡→饭卡互转）覆盖当前数据，用于快速体验。当前数据将丢失，建议先导出备份。',
                confirmText: '载入',
                tone: 'primary',
                onConfirm: () => {
                  loadDemo()
                  toast('示例数据已载入')
                },
              })
            }
            className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-transfer/10 text-transfer">
              <RotateCcw size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-ink">载入示例数据</span>
              <span className="block text-[10.5px] text-ink-mute">快速体验互转不重复计支出</span>
            </span>
          </button>

          {transactions.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setConfirm({
                  title: '清空所有流水？',
                  description: '保留钱包与分类，仅删除全部流水记录。',
                  confirmText: '清空流水',
                  tone: 'danger',
                  onConfirm: () => {
                    clearTransactions()
                    toast('流水已清空')
                  },
                })
              }
              className="flex w-full items-center gap-3 border-t border-line/70 px-3.5 py-3 text-left transition active:bg-canvas"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink/5 text-ink-soft">
                <FileJson size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-ink-soft">清空所有流水</span>
                <span className="block text-[10.5px] text-ink-mute">用于测试导入还原</span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setConfirm({
                title: '清空全部数据？',
                description: '将删除所有钱包、分类与流水并恢复为初始预设，此操作不可撤销。',
                confirmText: '清空',
                tone: 'danger',
                onConfirm: () => {
                  resetToDefault()
                  toast('已恢复初始状态')
                },
              })
            }
            className="flex w-full items-center gap-3 border-t border-line/70 px-3.5 py-3 text-left transition active:bg-canvas"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-expense/10 text-expense">
              <Trash2 size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-expense">清空全部数据</span>
              <span className="block text-[10.5px] text-ink-mute">重置为预设钱包与分类</span>
            </span>
          </button>
        </div>
      </SubPage>

      <ConfirmSheet
        open={!!confirm}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        confirmText={confirm?.confirmText}
        tone={confirm?.tone}
        onConfirm={() => confirm?.onConfirm()}
        onClose={() => setConfirm(null)}
      />

      <Sheet
        open={!!pendingImport}
        onClose={() => setPendingImport(null)}
        title="导入预览"
        subtitle="校验通过，确认后将覆盖当前数据"
        footer={
          <div className="flex gap-2">
            <Button variant="soft" onClick={() => setPendingImport(null)} className="flex-1">
              取消
            </Button>
            <Button onClick={applyImport} className="flex-1">
              覆盖恢复
            </Button>
          </div>
        }
      >
        {pendingImport && (
          <div>
            <div className="flex items-center gap-2 rounded-xl bg-income/8 px-3 py-2.5 text-[12px] text-income">
              <Info size={14} className="shrink-0" />
              备份结构合法（schemaVersion v{pendingImport.schemaVersion}）
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { label: '钱包', value: pendingImport.wallets.length },
                { label: '分类', value: pendingImport.categories.length },
                { label: '流水', value: pendingImport.transactions.length },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-canvas/70 py-3 text-center">
                  <p className="text-[17px] font-semibold tabular-nums text-ink">{item.value}</p>
                  <p className="mt-0.5 text-[10.5px] text-ink-mute">{item.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-xl bg-canvas/70 px-3 py-2.5 text-[11.5px] text-ink-soft">
              导出时间：{formatDateTime(pendingImport.exportedAt)}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-mute">
              覆盖恢复会用备份中的钱包、分类与流水完全替换当前数据，当前数据不可找回。
            </p>
          </div>
        )}
      </Sheet>
    </div>
  )
}
