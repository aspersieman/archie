export type LinkType = 'web' | 'ssh'

export interface LinkLike {
  type?: string | null
  url?: string | null
}

export function isSshUrl(url: string | null | undefined): boolean {
  return /^ssh:\/\//i.test((url || '').trim())
}

/** An SSH link is one explicitly typed as such, or stored with an ssh:// URL. */
export function isSshLink(link: LinkLike): boolean {
  return link?.type === 'ssh' || isSshUrl(link?.url)
}

export function linkTypeOf(link: LinkLike): LinkType {
  return isSshLink(link) ? 'ssh' : 'web'
}

/**
 * Normalize a user-entered address for storage.
 * - SSH: bare targets (`user@host`, `host:2222`) and ssh:// URLs become ssh://...
 * - Web: bare hosts get https:// prepended, http(s) URLs are kept as entered.
 * An explicit ssh:// URL is preserved even when type is "web" so the two never fight.
 */
export function normalizeLinkUrl(url: string, type?: LinkType | string | null): string {
  const trimmed = (url || '').trim()
  if (!trimmed) return trimmed

  if (type === 'ssh' || isSshUrl(trimmed)) {
    const bare = trimmed.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    return `ssh://${bare}`
  }

  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function isValidSshAddress(value: string): boolean {
  const trimmed = (value || '').trim()
  if (!trimmed || /\s/.test(trimmed)) return false
  try {
    const url = new URL(normalizeLinkUrl(trimmed, 'ssh'))
    return url.protocol === 'ssh:' && !!url.hostname
  } catch {
    return false
  }
}
