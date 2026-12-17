import type {
  ClientRecord,
  WorkItemRecord,
  WorkItemFilters,
  InvoiceRecord,
  InvoiceFilters,
  InvoiceStatus
} from '@@/types/billing'

export const useBilling = () => {
  const { pb } = usePocketbase()
  const { user } = useAuth()
  const { activeWorkspace } = useWorkspaces()
  const toast = useToast()

  const clients = useState<ClientRecord[]>('clients', () => [])
  const workItems = useState<WorkItemRecord[]>('workItems', () => [])
  const invoices = useState<InvoiceRecord[]>('invoices', () => [])
  const runningItem = useState<WorkItemRecord | null>('runningWorkItem', () => null)

  let lastWorkItemFilters: WorkItemFilters = {}

  const owner = () => ({
    user: user.value?.id as string,
    workspace: activeWorkspace.value?.id as string
  })

  const notify = (title: string, ok = true) =>
    toast.add({ title, color: ok ? 'success' : 'error' })

  const run = async <T>(label: string, fn: () => Promise<T>, successMessage?: string) => {
    try {
      const result = await fn()
      notify(successMessage || `${label} saved`)
      return result
    } catch (error) {
      console.error(label, error)
      notify(`Error: ${label}`, false)
      throw error
    }
  }

  const fetchClients = async () => {
    clients.value = await pb
      .collection('clients')
      .getFullList<ClientRecord>({ sort: 'name', filter: workspaceFilter() })
  }
  const saveClient = (data: Partial<ClientRecord>, id?: string) =>
    run('Client', async () => {
      const rec = id
        ? await pb.collection('clients').update<ClientRecord>(id, data)
        : await pb
            .collection('clients')
            .create<ClientRecord>({ ...data, ...owner() })
      await fetchClients()
      return rec
    })
  const deleteClient = (id: string) =>
    run('Client deleted', async () => {
      await pb.collection('clients').delete(id)
      await fetchClients()
    })

  const pbQuote = (v: string) => `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

  // Restricts queries to the active workspace; matches nothing until it is known
  const workspaceFilter = () =>
    activeWorkspace.value?.id ? `workspace = ${pbQuote(activeWorkspace.value.id)}` : 'id = ""'

  const buildWorkItemFilter = (f: WorkItemFilters) => {
    const parts: string[] = [workspaceFilter()]
    if (f.invoiced === 'invoiced') parts.push('invoiced = true')
    else if (f.invoiced !== 'all') parts.push('invoiced = false')
    if (f.from) parts.push(`start >= ${pbQuote(`${f.from} 00:00:00`)}`)
    if (f.to) parts.push(`start <= ${pbQuote(`${f.to} 23:59:59.999`)}`)
    if (f.client) parts.push(`client = ${pbQuote(f.client)}`)
    if (f.description?.trim()) parts.push(`description ~ ${pbQuote(f.description.trim())}`)
    if (f.reference?.trim()) parts.push(`reference ~ ${pbQuote(f.reference.trim())}`)
    if (f.category) parts.push(`category = ${pbQuote(f.category)}`)
    if (f.ids) parts.push(f.ids.length ? `(${f.ids.map(i => `id = ${pbQuote(i)}`).join(' || ')})` : 'id = ""')
    return parts.join(' && ')
  }

  // Filtering happens server side. Defaults to not-invoiced items only.
  const fetchWorkItems = async (filters: WorkItemFilters = {}) => {
    lastWorkItemFilters = filters
    // PocketBase limits filter length, so large id lists are fetched in chunks
    const fetchList = async () => {
      const ids = filters.ids
      if (!ids || ids.length <= 50) {
        return pb.collection('work_items').getFullList<WorkItemRecord>({ sort: '-start', filter: buildWorkItemFilter(filters), requestKey: null })
      }
      const chunks: string[][] = []
      for (let n = 0; n < ids.length; n += 50) chunks.push(ids.slice(n, n + 50))
      const results = await Promise.all(chunks.map(chunk =>
        pb.collection('work_items').getFullList<WorkItemRecord>({ sort: '-start', filter: buildWorkItemFilter({ ...filters, ids: chunk }), requestKey: null })
      ))
      return results.flat().sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0))
    }
    const [list, running] = await Promise.all([
      fetchList(),
      pb.collection('work_items').getList<WorkItemRecord>(1, 1, { filter: `${workspaceFilter()} && end = ""`, sort: '-start', requestKey: null })
    ])
    workItems.value = list
    runningItem.value = running.items[0] || null
  }
  const fetchRunningItem = async () => {
    if (!activeWorkspace.value) return
    const running = await pb.collection('work_items').getList<WorkItemRecord>(1, 1, { filter: `${workspaceFilter()} && end = ""`, sort: '-start', requestKey: null })
    runningItem.value = running.items[0] || null
  }
  const refreshWorkItems = () => fetchWorkItems(lastWorkItemFilters)
  const saveWorkItem = (data: Partial<WorkItemRecord>, id?: string, successMessage?: string) =>
    run('Work item', async () => {
      const rec = id
        ? await pb.collection('work_items').update<WorkItemRecord>(id, data)
        : await pb
            .collection('work_items')
            .create<WorkItemRecord>({ ...data, ...owner() })
      await refreshWorkItems()
      return rec
    }, successMessage)
  const importWorkItems = async (
    client: string,
    items: { start: Date, end: Date, description: string, reference: string, category: string }[]
  ) => {
    let failed = 0
    for (const i of items) {
      try {
        await pb.collection('work_items').create({
          client,
          start: i.start.toISOString().replace('T', ' '),
          end: i.end.toISOString().replace('T', ' '),
          duration: minutesBetween(i.start, i.end),
          description: i.description,
          reference: i.reference,
          category: i.category,
          ...owner()
        })
      } catch (error) {
        console.error('import', error)
        failed++
      }
    }
    await refreshWorkItems()
    notify(`Imported ${items.length - failed} of ${items.length} items`, failed === 0)
    return failed
  }
  const deleteWorkItem = (id: string) =>
    run('Work item deleted', async () => {
      await pb.collection('work_items').delete(id)
      await refreshWorkItems()
    })

  const fetchInvoices = async () => {
    invoices.value = await pb
      .collection('invoices')
      .getFullList<InvoiceRecord>({ sort: '-issue_date', filter: workspaceFilter() })
  }
  const invoicePage = useState<InvoiceRecord[]>('invoicePage', () => [])
  const invoicePaging = useState('invoicePaging', () => ({ page: 1, totalPages: 1, totalItems: 0 }))
  const buildInvoiceFilter = (f: InvoiceFilters) => {
    const parts: string[] = [workspaceFilter()]
    if (f.status) parts.push(f.status === 'generated' ? `(status = 'generated' || status = '')` : `status = ${pbQuote(f.status)}`)
    if (f.client) parts.push(`client = ${pbQuote(f.client)}`)
    if (f.from) parts.push(`issue_date >= ${pbQuote(`${f.from} 00:00:00`)}`)
    if (f.to) parts.push(`issue_date <= ${pbQuote(`${f.to} 23:59:59.999`)}`)
    if (f.number?.trim()) parts.push(`number ~ ${pbQuote(f.number.trim())}`)
    return parts.join(' && ')
  }
  // Server-side filtered + paginated list used by the invoices page
  const fetchInvoicePage = async (filters: InvoiceFilters = {}, page = 1, perPage = 20) => {
    const res = await pb.collection('invoices').getList<InvoiceRecord>(page, perPage, {
      sort: '-issue_date',
      filter: buildInvoiceFilter(filters),
      requestKey: null
    })
    invoicePage.value = res.items
    invoicePaging.value = { page: res.page, totalPages: Math.max(res.totalPages, 1), totalItems: res.totalItems }
  }
  const setInvoiceStatus = (id: string, status: InvoiceStatus) =>
    run('Invoice status', async () => {
      const rec = await pb.collection('invoices').update<InvoiceRecord>(id, { status })
      invoices.value = invoices.value.map(i => (i.id === id ? rec : i))
      invoicePage.value = invoicePage.value.map(i => (i.id === id ? rec : i))
      return rec
    })
  const saveInvoice = (data: Partial<InvoiceRecord>) =>
    run('Invoice', async () => {
      const rec = await pb
        .collection('invoices')
        .create<InvoiceRecord>({ status: 'generated', ...data, ...owner() })
      await Promise.all([fetchInvoices(), refreshWorkItems()])
      return rec
    })
  const deleteInvoice = (id: string) =>
    run('Invoice deleted', async () => {
      await pb.collection('invoices').delete(id)
      await Promise.all([fetchInvoices(), refreshWorkItems()])
    })

  const clientName = (id: string) =>
    clients.value.find(c => c.id === id)?.name || ''

  return {
    clients,
    workItems,
    invoices,
    invoicePage,
    invoicePaging,
    runningItem,
    clientName,
    fetchClients,
    saveClient,
    deleteClient,
    fetchWorkItems,
    fetchRunningItem,
    refreshWorkItems,
    saveWorkItem,
    importWorkItems,
    deleteWorkItem,
    fetchInvoices,
    fetchInvoicePage,
    setInvoiceStatus,
    saveInvoice,
    deleteInvoice
  }
}
