import type { NavigationMenuItem } from '@nuxt/ui'
import { getWorkspacePath } from '~/utils/workspace'

export const useNavigationLinks = () => {
  const { activeWorkspaceSlug } = useWorkspaces()

  const navigationLinks = useState<NavigationMenuItem[][]>(
    'navigationLinks',
    () => []
  )

  const initializeLinks = () => {
    if (!activeWorkspaceSlug.value) return

    navigationLinks.value = [
      [
        {
          label: 'Home',
          icon: 'i-custom-home',
          to: getWorkspacePath(activeWorkspaceSlug.value),
          exact: true
        },
        {
          label: 'Work Log',
          icon: 'i-lucide-timer',
          to: getWorkspacePath(activeWorkspaceSlug.value, '/worklog')
        },
        {
          label: 'Clients',
          icon: 'i-lucide-building-2',
          to: getWorkspacePath(activeWorkspaceSlug.value, '/clients')
        },
        {
          label: 'Invoices',
          icon: 'i-lucide-receipt',
          to: getWorkspacePath(activeWorkspaceSlug.value, '/invoices')
        },
        {
          label: 'Settings',
          icon: 'i-lucide-folder-cog',
          to: getWorkspacePath(activeWorkspaceSlug.value, '/settings')
        }
      ],
      [
        {
          label: 'Got Feedback?',
          icon: 'i-lucide-send'
        },
        {
          label: 'Need Help?',
          icon: 'i-lucide-life-buoy'
        }
      ]
    ]
  }

  watch(
    activeWorkspaceSlug,
    () => {
      initializeLinks()
    },
    { immediate: true }
  )

  return {
    navigationLinks,
    initializeLinks
  }
}
