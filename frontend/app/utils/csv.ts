// Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF)
export const parseCsv = (text: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(field); field = ''
      rows.push(row); row = []
    } else field += c
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(f => f.trim() !== ''))
}

// Parses "YYYY-MM-DD H:m" (unpadded hours/minutes allowed) as local time
export const parseLooseDateTime = (value: string): Date | null => {
  const m = value.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/)
  if (!m) return null
  const [y, mo, d, h, mi, s] = m.slice(1).map(v => Number(v || 0))
  const date = new Date(y!, mo! - 1, d, h, mi, s)
  const valid = date.getFullYear() === y && date.getMonth() === mo! - 1 && date.getDate() === d
    && h! < 24 && mi! < 60
  return valid ? date : null
}

export type ImportedWorkItem = {
  start: Date
  end: Date
  description: string
  reference: string
  category: string
}

export const workLogTemplateCsv = 'Start,End,Description,Reference,Category\r\n'

type ExportedWorkItem = {
  start: string
  end: string
  duration: string
  client: string
  description?: string
  reference?: string
  category?: string
  invoiced?: boolean
}

// Prefix spreadsheet formulas before quoting to prevent them being executed on opening the CSV.
const csvCell = (value: string): string => {
  const safe = /^[\s]*[=+\-@]/.test(value) || /^[\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export const exportWorkLogCsv = (items: ExportedWorkItem[]): string => {
  const rows = [
    ['Start', 'End', 'Duration', 'Client', 'Description', 'Reference', 'Category', 'Invoiced'],
    ...items.map(item => [
      item.start, item.end, item.duration, item.client, item.description || '',
      item.reference || '', item.category || '', item.invoiced ? 'Yes' : 'No'
    ])
  ]
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

// Required columns: Start, End. Optional: Description, Reference, Category.
// Other columns (Duration, Date) are ignored; duration is recomputed from Start/End.
export const parseWorkLogCsv = (text: string): { items: ImportedWorkItem[], errors: string[] } => {
  const rows = parseCsv(text)
  const errors: string[] = []
  const items: ImportedWorkItem[] = []
  const header = (rows.shift() || []).map(h => h.trim().toLowerCase())
  const col = (name: string) => header.indexOf(name)
  const [iStart, iEnd] = [col('start'), col('end')]
  if (iStart < 0 || iEnd < 0) return { items, errors: ['CSV must have "Start" and "End" columns'] }
  const [iDesc, iRef, iCat] = [col('description'), col('reference'), col('category')]
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] || '').trim() : '')

  rows.forEach((r, idx) => {
    const line = idx + 2
    const start = parseLooseDateTime(get(r, iStart))
    const end = parseLooseDateTime(get(r, iEnd))
    if (!start || !end) errors.push(`Line ${line}: invalid Start/End`)
    else if (end <= start) errors.push(`Line ${line}: End must be after Start`)
    else items.push({
      start, end,
      description: get(r, iDesc), reference: get(r, iRef), category: get(r, iCat)
    })
  })
  return { items, errors }
}
