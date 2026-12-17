import type { LinksRecord } from '@@/types/pocketbase'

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

  const createLink = async (
    data: Pick<LinksRecord, 'title' | 'url'> &
      Partial<Pick<LinksRecord, 'icon' | 'monitor_enabled' | 'order'>>
  ) => {
    try {
      const record = await pb.collection('links').create({
        ...data,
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

  const updateLink = async (
    id: string,
    data: Partial<
      Pick<
        LinksRecord,
        'title' | 'url' | 'icon' | 'monitor_enabled' | 'is_up' | 'order'
      >
    >
  ) => {
    try {
      const record = await pb.collection('links').update(id, data)
      await fetchLinks()
      toast.add({ title: 'Link updated', color: 'success' })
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
    fetchLinks,
    createLink,
    updateLink,
    deleteLink
  }
}