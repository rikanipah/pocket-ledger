import { useState } from 'react'
import type { Category, CategoryType, Wallet } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import { parseYuanToCents, centsToInput, toCents } from '../lib/money'
import { toast } from '../lib/toast'
import { Sheet } from './Sheet'
import { Button, FieldRow, TextInput } from './ui'
import { IconColorPicker } from './IconPicker'

export function WalletFormSheet({
  open,
  wallet,
  defaultParentId,
  defaultGroupId,
  onClose,
}: {
  open: boolean
  wallet?: Wallet | null

  defaultParentId?: string

  defaultGroupId?: string
  onClose: () => void
}) {
  const { addWallet, updateWallet, balanceOf, countTransactionsOfWallet, walletGroups } =
    useLedger()
  const [name, setName] = useState('')
  const [balance, setBalance] = useState('0')
  const [icon, setIcon] = useState('Wallet')
  const [color, setColor] = useState('#6366F1')
  const [groupId, setGroupId] = useState('')
  const [prevSync, setPrevSync] = useState({ open, walletId: wallet?.id, defaultGroupId })

  const syncChanged =
    prevSync.open !== open ||
    prevSync.walletId !== wallet?.id ||
    prevSync.defaultGroupId !== defaultGroupId

  if (syncChanged) {
    setPrevSync({ open, walletId: wallet?.id, defaultGroupId })
    if (open) {
      const otherGroup = walletGroups.find((g) => g.name === '其他')
      if (wallet) {
        setName(wallet.name)
        setBalance(centsToInput(balanceOf(wallet.id)))
        setIcon(wallet.icon)
        setColor(wallet.color)
        setGroupId(wallet.groupId ?? otherGroup?.id ?? '')
      } else {
        setName('')
        setBalance('0')
        setIcon('Wallet')
        setColor('#6366F1')
        setGroupId(
          defaultGroupId !== undefined
            ? defaultGroupId
            : (otherGroup?.id ?? walletGroups[0]?.id ?? ''),
        )
      }
    }
  }

  const parentId = wallet?.parentId ?? defaultParentId
  const showGroupPicker = !parentId && (Boolean(wallet) || defaultGroupId === undefined)

  const save = () => {
    if (!name.trim()) {
      toast('请填写钱包名称')
      return
    }
    const desired = parseYuanToCents(balance || '0')
    if (desired === null) {
      toast('余额格式不正确')
      return
    }
    const flow = wallet ? balanceOf(wallet.id) - toCents(wallet.initialBalance) : 0
    const payload = {
      name,
      initialBalance: (desired - flow) / 100,
      icon,
      color,
      parentId,
      groupId: parentId ? undefined : groupId || undefined,
    }
    if (wallet) {
      updateWallet(wallet.id, payload)
      toast('钱包已更新')
    } else {
      addWallet(payload)
      toast(parentId ? '子钱包已添加' : '钱包已添加')
    }
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={wallet ? '编辑钱包' : parentId ? '新增子钱包' : '新增一级钱包'}
      footer={
        <Button onClick={save} className="w-full">
          {wallet ? '保存修改' : '添加'}
        </Button>
      }
    >
      <div className="rounded-2xl bg-canvas/60 px-3.5 py-1">
        <FieldRow label="钱包名称">
          <TextInput
            value={name}
            onChange={setName}
            placeholder={parentId ? '如：招行卡、食堂副卡' : '如：银行卡、饭卡'}
            maxLength={12}
            className="!border-0 !bg-transparent !px-0 !text-right !text-[13.5px] !font-medium"
          />
        </FieldRow>
        <FieldRow label="余额">
          <div className="flex items-center justify-end gap-1">
            <span className="text-[13px] text-ink-mute">¥</span>
            <input
              value={balance}
              onChange={(e) => {
                const next = e.target.value.replace(/[^\d.-]/g, '')
                if (/^-?\d*(\.\d{0,2})?$/.test(next)) setBalance(next)
              }}
              inputMode="decimal"
              className="w-24 bg-transparent text-right text-[13.5px] font-medium tabular-nums outline-none"
            />
          </div>
        </FieldRow>
      </div>

      {showGroupPicker && walletGroups.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 px-1 text-[11px] text-ink-mute">所属分组</p>
          <div className="flex flex-wrap gap-1.5">
            {walletGroups.map((group) => {
              const active = group.id === groupId
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setGroupId(group.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-95 ${
                    active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-soft'
                  }`}
                >
                  {group.name}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {wallet && countTransactionsOfWallet(wallet.id) > 0 && (
        <p className="mt-2 px-1 text-[11px] leading-relaxed text-ink-mute">
          该钱包有 {countTransactionsOfWallet(wallet.id)} 笔流水，修改余额只校准这一个数字，不会改动任何流水记录。
        </p>
      )}

      <div className="mt-3">
        <IconColorPicker icon={icon} color={color} onIcon={setIcon} onColor={setColor} />
      </div>
    </Sheet>
  )
}

export function CategoryFormSheet({
  open,
  category,
  type,
  defaultParentId,
  defaultGroupId,
  onClose,
}: {
  open: boolean
  category?: Category | null
  type: CategoryType

  defaultParentId?: string

  defaultGroupId?: string
  onClose: () => void
}) {
  const { addCategory, updateCategory, groups: allGroups } = useLedger()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('Tag')
  const [color, setColor] = useState('#64748B')
  const [groupId, setGroupId] = useState('')
  const [prevSync, setPrevSync] = useState({
    open,
    categoryId: category?.id,
    type,
    defaultGroupId,
  })

  const syncChanged =
    prevSync.open !== open ||
    prevSync.categoryId !== category?.id ||
    prevSync.type !== type ||
    prevSync.defaultGroupId !== defaultGroupId

  if (syncChanged) {
    setPrevSync({ open, categoryId: category?.id, type, defaultGroupId })
    if (open) {
      if (category) {
        setName(category.name)
        setIcon(category.icon)
        setColor(category.color)
        setGroupId(category.groupId ?? '')
      } else {
        setName('')
        setIcon(type === 'expense' ? 'ShoppingBag' : 'Coins')
        setColor(type === 'expense' ? '#F97316' : '#10B981')
        setGroupId(
          defaultGroupId !== undefined
            ? defaultGroupId
            : (allGroups.find((g) => g.type === type)?.id ?? ''),
        )
      }
    }
  }

  const parentId = category?.parentId ?? defaultParentId
  const showGroupPicker = !parentId && (Boolean(category) || defaultGroupId === undefined)

  const save = () => {
    if (!name.trim()) {
      toast('请填写分类名称')
      return
    }
    const payload = { name, type, icon, color, parentId, groupId: groupId || undefined }
    if (category) {
      updateCategory(category.id, payload)
      toast('分类已更新')
    } else {
      addCategory(payload)
      toast(parentId ? '小类已添加' : '分类已添加')
    }
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={category ? '编辑分类' : parentId ? '新增小类' : '新增一级分类'}
      footer={
        <Button onClick={save} className="w-full">
          {category ? '保存修改' : '添加'}
        </Button>
      }
    >
      <div className="rounded-2xl bg-canvas/60 px-3.5 py-1">
        <FieldRow label="分类名称">
          <TextInput
            value={name}
            onChange={setName}
            placeholder={parentId ? '如：Claude、早餐' : type === 'expense' ? '如：餐饮、房租' : '如：工资、奖金'}
            maxLength={10}
            className="!border-0 !bg-transparent !px-0 !text-right !text-[13.5px] !font-medium"
          />
        </FieldRow>
      </div>

      {showGroupPicker && (
        <div className="mt-3">
          <p className="mb-1.5 px-1 text-[11px] text-ink-mute">所属分组</p>
          <div className="flex flex-wrap gap-1.5">
            {allGroups
              .filter((group) => group.type === type)
              .map((group) => {
                const active = group.id === groupId
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setGroupId(group.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-95 ${
                      active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-soft'
                    }`}
                  >
                    {group.name}
                  </button>
                )
              })}
            <button
              type="button"
              onClick={() => setGroupId('')}
              className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-95 ${
                groupId === '' ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-soft'
              }`}
            >
              未分组
            </button>
          </div>
        </div>
      )}

      <div className="mt-3">
        <IconColorPicker icon={icon} color={color} onIcon={setIcon} onColor={setColor} />
      </div>
    </Sheet>
  )
}
