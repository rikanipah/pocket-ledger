const SCALE = 1_000_000

export function toCents(yuan: number): number {
  return Math.round(yuan * SCALE)
}

export function toYuan(cents: number): number {
  return cents / SCALE
}

function group(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function formatAmount(cents: number, opts?: { sign?: boolean }): string {
  const neg = cents < 0
  const abs = Math.abs(Math.round(cents))
  const yuan = Math.floor(abs / SCALE)
  const frac = abs % SCALE
  const fracStr = String(frac).padStart(6, '0').replace(/0+$/, '').padEnd(2, '0')
  const body = `${group(String(yuan))}.${fracStr}`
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
    return Math.round(input * SCALE)
  }
  const raw = input.trim().replace(/[¥,\s]/g, '')
  if (raw === '' || raw === '.' || raw === '-') return null
  if (!/^-?\d*(\.\d*)?$/.test(raw)) return null
  const value = Number(raw)
  if (!Number.isFinite(value)) return null
  const units = Math.round(value * SCALE)
  if (!Number.isFinite(units)) return null
  return units
}

export function centsToInput(cents: number): string {
  return (cents / SCALE)
    .toFixed(6)
    .replace(/(\.\d*?[1-9])0+$/, '$1')
    .replace(/\.0+$/, '')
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
    if (decPart.length >= 6) return current
    return `${intPart}.${decPart}${key}`
  }
  if (intPart === '0') return key === '0' ? current : key
  if (intPart.length >= 12) return current
  return `${intPart}${key}`
}
