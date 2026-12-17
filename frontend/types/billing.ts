export type ClientRecord = {
  id: string
  name: string
  email?: string
  address?: string
  hourly_rate: number
  currency?: string
  user: string
  workspace: string
}

export type WorkItemRecord = {
  id: string
  client: string
  start: string
  end?: string
  duration?: number
  description?: string
  reference?: string
  category?: string
  invoiced?: boolean
  user: string
  workspace: string
}

export type InvoiceRecord = {
  id: string
  client: string
  number: string
  issue_date: string
  period_start: string
  period_end: string
  rate: number
  hours: number
  total: number
  currency?: string
  notes?: string
  work_items: string[]
  status?: InvoiceStatus
  user: string
  workspace: string
  created: string
}

export type WorkItemFilters = {
  invoiced?: 'not_invoiced' | 'invoiced' | 'all'
  from?: string
  to?: string
  client?: string
  description?: string
  reference?: string
  category?: string
  ids?: string[]
}

export type InvoiceStatus = 'generated' | 'approved' | 'submitted' | 'paid'

export type InvoiceFilters = {
  status?: InvoiceStatus | ''
  client?: string
  from?: string
  to?: string
  number?: string
}
