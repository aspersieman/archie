// PocketBase returns "YYYY-MM-DD HH:mm:ss.SSSZ" (UTC)
export const parsePbDate = (value?: string): Date | null => {
  if (!value) return null
  const d = new Date(value.replace(' ', 'T'))
  return isNaN(d.getTime()) ? null : d
}

const pad = (n: number) => String(n).padStart(2, '0')

// Date -> value for <input type="datetime-local"> (local time)
export const toLocalInput = (d: Date | null): string =>
  d
    ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    : ''

// <input type="datetime-local"> value -> UTC string for PocketBase
export const fromLocalInput = (value: string): string =>
  new Date(value).toISOString().replace('T', ' ')

export const minutesBetween = (start: Date, end: Date): number =>
  Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000))

export const formatDuration = (minutes = 0): string =>
  `${Math.floor(minutes / 60)}h ${pad(minutes % 60)}m`

export const formatElapsed = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

export const formatDateTime = (value?: string): string => {
  const d = parsePbDate(value)
  return d ? d.toLocaleString() : ''
}

export const formatDay = (value?: string): string => {
  const d = parsePbDate(value)
  return d ? d.toLocaleDateString() : ''
}

export const formatMoney = (amount: number, currency = 'USD'): string => {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

export const roundMoney = (n: number): number => Math.round(n * 100) / 100

export const INVOICE_STATUS_LABELS = {
  generated: 'Awaiting approval',
  approved: 'Approved',
  submitted: 'Submitted to client',
  paid: 'Paid'
} as const

export const INVOICE_STATUS_COLORS = {
  generated: 'warning',
  approved: 'info',
  submitted: 'primary',
  paid: 'success'
} as const

export const INVOICE_NEXT_STATUS = {
  generated: { to: 'approved', label: 'Approve', icon: 'i-lucide-check' },
  approved: { to: 'submitted', label: 'Mark as submitted to client', icon: 'i-lucide-send' },
  submitted: { to: 'paid', label: 'Mark as paid', icon: 'i-lucide-banknote' }
} as const

export const invoiceStatus = (i: { status?: string }): keyof typeof INVOICE_STATUS_LABELS =>
  (i.status && i.status in INVOICE_STATUS_LABELS ? i.status : 'generated') as keyof typeof INVOICE_STATUS_LABELS
