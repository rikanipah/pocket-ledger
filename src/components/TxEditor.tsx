import type { Transaction } from '../types/ledger'
import { useLedger } from '../store/useLedgerStore'
import type { TransactionInput } from '../store/useLedgerStore'
import { toast } from '../lib/toast'
import { SubPage } from './SubPage'
import { TransferPanel } from './TransferPanel'
import { TxFormSubPage } from './TxFormSubPage'

export function TxEditor({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
  const { updateTransaction } = useLedger()

  if (!tx) return null

  const submit = (input: TransactionInput) => {
    updateTransaction(tx.id, input)
    toast('已保存修改')
    onClose()
  }

  if (tx.type === 'transfer') {
    return (
      <SubPage open onBack={onClose} title="编辑互转" zIndexClass="z-20">
        <TransferPanel
          editing={tx}
          onSubmit={submit}
          resetAfterSubmit={false}
          submitLabel="保存修改"
        />
      </SubPage>
    )
  }

  return (
    <TxFormSubPage
      open
      mode={tx.type}
      editing={tx}
      onClose={onClose}
      onSubmit={submit}
    />
  )
}
