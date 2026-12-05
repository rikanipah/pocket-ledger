export function toCents(yuan: number): number {
  return Math.round(yuan * 100)
}

export function toYuan(cents: number): number {
  return cents / 100
}

function group(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function formatAmount(cents: number, opts?: { sign?: boolean }): string {
  const neg = cents < 0
  const abs = Math.abs(Math.round(cents))
  const yuan = Math.floor(abs / 100)
  const fen = abs % 100
  const body = `${group(String(yuan))}.${String(fen).padStart(2, '0')}`
  const prefix = neg ? '-' : opts?.sign ? '+' : ''
  return `${prefix}${body}`
}

export function formatMoney(cents: number, opts?: { sign?: boolean }): string {
  const text = formatAmount(cents, opts)
  return text.startsWith('-') ? `-¥${text.slice(1)}` : `¥${text}`
}

export function parseYuanToCents(input: number | string): number | null {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null
    return Math.round(input * 100)
  }
  const raw = input.trim().replace(/[¥,\s]/g, '')
  if (raw === '' || raw === '.' || raw === '-') return null
  if (!/^-?\d*(\.\d*)?$/.test(raw)) return null
  const value = Number(raw)
  if (!Number.isFinite(value)) return null
  const cents = Math.round(value * 100)
  if (!Number.isSafeInteger(cents)) return null
  return cents
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2)
}

export function pressKey(current: string, key: string): string {
  if (key === 'back') return current.slice(0, -1)
  if (key === 'clear') return ''
  if (key === '.') {
    if (current.includes('.')) return current
    return current === '' ? '0.' : `${current}.`
  }
  if (!/^\d$/.test(key)) return current

  const [intPart, decPart] = current.split('.')
  if (decPart !== undefined) {
    if (decPart.length >= 2) return current
    return `${intPart}.${decPart}${key}`
  }
  if (intPart === '0') return key === '0' ? current : key
  if (intPart.length >= 13) return current
  return `${intPart}${key}`
}
