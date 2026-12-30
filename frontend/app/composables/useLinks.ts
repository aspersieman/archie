import type { LinksRecord } from '@@/types/pocketbase'
import { isSshLink } from '~/utils/links'

const NO_GROUP = ''

export const useLinks = () => {
  const { pb, user } = usePocketbase()
  const toast = useToast()
  const { processLinks } = useLinkStatusAlerts()

  const links = useState<LinksRecord[]>('archie-links', () => [])
  const loading = useState<boolean>('archie-links-loading', () => false)

  const fetchLinks = async () => {
    if (!user.value) return
    loading.value = true
    try {
      const result = await pb.collection('links').getList(1, 500, {
        filter: `user = "${user.value.id}"`,
        sort: 'order,created'
      })
      links.value = result.items as unknown as LinksRecord[]
      processLinks(links.value)
    } catch (error) {
      console.error('Failed to fetch links', error)
    } finally {
      loading.value = false
    }
  }

  const groups = computed(() => {
    const names = new Set<string>()
    for (const link of links.value) {
      const name = (link.group || '').trim()
      if (name) names.add(name)
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  })

  const createLink = async (
    data: Pick<LinksRecord, 'title' | 'url'> &
      Partial<Pick<LinksRecord, 'icon' | 'type' | 'monitor_enabled' | 'order' | 'group'>>
  ) => {
    try {
      const payload = { ...data }
      if (isSshLink(payload)) payload.monitor_enabled = false
      const record = await pb.collection('links').create({
        ...payload,
        user: user.value?.id
      })
      await fetchLinks()
      toast.add({ title: 'Link added', color: 'success' })
      return record
    } catch (error) {
      toast.add({
        title: 'Could not add link',
        description: String(error),
        color: 'error'
      })
      return null
    }
  }

  /**
   * Create many links without per-item toasts or refetches.
   * Returns how many were created and which ones failed (and why), so a
   * partial failure can be reported accurately instead of as success.
   */
  const createLinks = async (
    items: Array<
      Pick<LinksRecord, 'title' | 'url'> &
        Partial<Pick<LinksRecord, 'icon' | 'type' | 'monitor_enabled' | 'order' | 'group'>>
    >
  ): Promise<{ created: number; failures: Array<{ title: string; url: string; message: string }> }> => {
    const failures: Array<{ title: string; url: string; message: string }> = []
    let created = 0
    for (const data of items) {
      try {
        const payload = { ...data }
        if (isSshLink(payload)) payload.monitor_enabled = false
        await pb.collection('links').create({
          ...payload,
          user: user.value?.id
        })
        created++
      } catch (error) {
        failures.push({ title: data.title, url: data.url, message: String(error) })
      }
    }
    if (created) await fetchLinks()
    return { created, failures }
  }

  const updateLink = async (
    id: string,
    data: Partial<
      Pick<
        LinksRecord,
        'title' | 'url' | 'icon' | 'type' | 'monitor_enabled' | 'is_up' | 'order' | 'group'
      >
    >,
    options?: { silent?: boolean; toastTitle?: string }
  ) => {
    try {
      const payload = { ...data }
      const existing = links.value.find((l) => l.id === id)
      if (
        isSshLink({
          type: payload.type ?? existing?.type,
          url: payload.url ?? existing?.url
        })
      ) {
        payload.monitor_enabled = false
      }
      const record = await pb.collection('links').update(id, payload)
      await fetchLinks()
      if (!options?.silent) {
        toast.add({ title: options?.toastTitle || 'Link updated', color: 'success' })
      }
      return record
    } catch (error) {
      toast.add({
        title: 'Could not update link',
        description: String(error),
        color: 'error'
      })
      return null
    }
  }

  const setLinkGroup = async (id: string, group: string) => {
    return updateLink(id, { group: group || NO_GROUP }, { silent: true })
  }

  const deleteLink = async (id: string) => {
    try {
      await pb.collection('links').delete(id)
      await fetchLinks()
      toast.add({ title: 'Link removed', color: 'success' })
      return true
    } catch (error) {
      toast.add({
        title: 'Could not remove link',
        description: String(error),
        color: 'error'
      })
      return false
    }
  }

  return {
    links,
    loading,
    groups,
    fetchLinks,
    createLink,
    createLinks,
    updateLink,
    deleteLink,
    setLinkGroup
  }
}