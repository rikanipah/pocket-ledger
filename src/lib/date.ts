const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const pad = (n: number) => String(n).padStart(2, '0')

export function nowISO(): string {
  return new Date().toISOString()
}

export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

export function monthKeyOfISO(iso: string): string {
  return monthKey(new Date(iso))
}

export function dayKeyOfISO(iso: string): string {
  return dayKey(new Date(iso))
}

export function currentMonthKey(): string {
  return monthKey(new Date())
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-')
  return `${y}年${Number(m)}月`
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return monthKey(d)
}

export function daysInMonth(key: string): number {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

export function formatTime(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return `${dayKey(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDateHeader(iso: string): string {
  const d = new Date(iso)
  const today = new Date()
  const target = dayKey(d)
  if (target === dayKey(today)) return '今天'
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (target === dayKey(yesterday)) return '昨天'
  const weekday = WEEKDAYS[d.getDay()]
  const yearPart = d.getFullYear() === today.getFullYear() ? '' : `${d.getFullYear()}年`
  return `${yearPart}${d.getMonth() + 1}月${d.getDate()}日 ${weekday}`
}

export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function fromLocalInput(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}

export function fileStamp(): string {
  const d = new Date()
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}
