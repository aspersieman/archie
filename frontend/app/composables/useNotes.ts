import type { NotesRecord, Create } from '@@/types/pocketbase'

export const useNotes = () => {
  const { pb } = usePocketbase()
  const toast = useToast()
  const notes = useState<NotesRecord[]>('notes', () => [])
  let unsubscribeFn: (() => void) | null = null

  const PER_PAGE = 10
  const page = useState('notes-page', () => 1)
  const totalPages = useState('notes-total-pages', () => 1)
  const search = useState('notes-search', () => '')
  const loading = useState('notes-loading', () => false)

  const fetchNotes = async (targetPage = page.value) => {
    loading.value = true
    try {
      const q = search.value.trim()
      const result = await pb
        .collection('notes')
        .getList<NotesRecord>(targetPage, PER_PAGE, {
          sort: '-pinned,-updated',
          skipTotal: false,
          filter: q
            ? pb.filter('title ~ {:q} || content ~ {:q}', { q })
            : 'archived != true',
          fields:
            'id,title,content,pinned,archived,created,updated,user,workspace'
        })
      // page might no longer exist (e.g. after deleting the last item on it)
      if (result.items.length === 0 && targetPage > 1) {
        return await fetchNotes(Math.max(1, result.totalPages))
      }
      page.value = targetPage
      totalPages.value = Math.max(1, result.totalPages)
      notes.value = result.items
      return result.items
    } finally {
      loading.value = false
    }
  }

  const subscribeNotes = async () => {
    let timer: ReturnType<typeof setTimeout> | null = null
    const unsub = await pb.collection('notes').subscribe('*', () => {
      // debounce: reload the current page rather than patching local state,
      // since pinning/search/paging all affect ordering and membership
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => fetchNotes(), 200)
    })
    unsubscribeFn = () => {
      if (timer) clearTimeout(timer)
      unsub()
    }
  }

  const unsubscribeNotes = () => {
    if (unsubscribeFn) {
      unsubscribeFn()
      unsubscribeFn = null
    }
  }

  const createNote = async (note: Create<'notes'>) => {
    try {
      await pb.collection('notes').create(note)
      toast.add({
        title: 'Note created',
        description: 'Your note has been created successfully',
        color: 'success'
      })
    } catch (error) {
      console.error('Error creating note:', error)
      toast.add({
        title: 'Error creating note',
        description: 'Please try again later',
        color: 'error'
      })
    }
  }

  const updateNote = async (
    id: string,
    data: Partial<Pick<NotesRecord, 'title' | 'content' | 'pinned' | 'archived'>>,
    silent = false
  ) => {
    try {
      await pb.collection('notes').update(id, data)
      if (!silent) {
        toast.add({
          title: 'Note updated',
          description: 'Your note has been updated successfully',
          icon: 'i-lucide-check',
          color: 'success'
        })
      }
    } catch (error) {
      console.error('Error updating note:', error)
      toast.add({
        title: 'Error updating note',
        description: 'Please try again later',
        color: 'error'
      })
    }
  }

  const deleteNote = async (noteId: string) => {
    try {
      await pb.collection('notes').delete(noteId)
      toast.add({
        title: 'Note deleted',
        description: 'Your note has been deleted successfully',
        color: 'success'
      })
    } catch (error) {
      console.error('Error deleting note:', error)
      toast.add({
        title: 'Error deleting note',
        description: 'Please try again later',
        color: 'error'
      })
    }
  }

  return {
    notes,
    page,
    totalPages,
    search,
    loading,
    subscribeNotes,
    unsubscribeNotes,
    createNote,
    updateNote,
    deleteNote,
    fetchNotes
  }
}
