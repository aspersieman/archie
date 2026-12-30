import type { LinksRecord } from '@@/types/pocketbase'
import { playErrorBeep } from '~/utils/errorBeep'
import { isSshLink } from '~/utils/links'

const STORAGE_KEY = 'archie:link-statuses:v1'

interface LinkStatusSnapshot {
  is_up: boolean
  last_checked: string
}

function loadSnapshots(): Record<string, LinkStatusSnapshot> {
  if (!import.meta.client) return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, LinkStatusSnapshot>)
      : {}
  } catch {
    return {}
  }
}

function saveSnapshots(snapshots: Record<string, LinkStatusSnapshot>) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots))
  } catch {
    // Storage can be unavailable (private mode/quota); alerts still work in-memory.
  }
}

export const useLinkStatusAlerts = () => {
  const snapshots = useState<Record<string, LinkStatusSnapshot>>(
    'archie-link-status-snapshots',
    loadSnapshots
  )

  /**
   * Compare the freshly fetched links with the previous known statuses.
   * Only an up -> down transition triggers a beep, and all transitions in a
   * single refresh are coalesced into one beep.
   */
  const processLinks = (links: LinksRecord[]) => {
    const previous = snapshots.value || {}
    const next: Record<string, LinkStatusSnapshot> = { ...previous }
    let hasNewOutage = false

    for (const link of links) {
      if (!link.monitor_enabled || isSshLink(link) || !link.last_checked) {
        delete next[link.id]
        continue
      }

      const current: LinkStatusSnapshot = {
        is_up: Boolean(link.is_up),
        last_checked: link.last_checked
      }
      const prev = previous[link.id]

      if (prev?.is_up === true && current.is_up === false) {
        hasNewOutage = true
      }

      next[link.id] = current
    }

    snapshots.value = next
    saveSnapshots(next)

    if (hasNewOutage) playErrorBeep()
  }

  return { processLinks }
}