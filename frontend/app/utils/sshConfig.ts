import { isValidSshAddress, normalizeLinkUrl } from './links'

export interface SshConfigEntry {
  /** Host alias from the config, used as the link title. */
  alias: string
  title: string
  url: string
  user?: string
  hostName: string
  port?: number
}

export interface SshConfigProblem {
  kind: 'error' | 'skipped'
  line?: number
  message: string
}

export interface SshConfigParseResult {
  entries: SshConfigEntry[]
  problems: SshConfigProblem[]
}

interface ConfigBlock {
  patterns: string[]
  line: number
  isMatch: boolean
  hostName?: string
  user?: string
  port?: string
}

const ALIAS_PATTERN = /^[A-Za-z0-9._-]+$/
const USER_PATTERN = /^[A-Za-z0-9._\-\\%]+$/

function patternMatches(pattern: string, alias: string): boolean {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.')
  return new RegExp(`^${escaped}$`, 'i').test(alias)
}

function blockMatches(patterns: string[], alias: string): boolean {
  let matched = false
  for (const pattern of patterns) {
    if (pattern.startsWith('!')) {
      if (patternMatches(pattern.slice(1), alias)) return false
    } else if (patternMatches(pattern, alias)) {
      matched = true
    }
  }
  return matched
}

/**
 * Parse an OpenSSH client config (`~/.ssh/config`) into SSH links.
 *
 * Each concrete `Host` alias becomes one entry, resolved the way ssh itself
 * resolves it: for HostName/User/Port the first matching block wins
 * (including preamble/global defaults), HostName defaults to the alias.
 * Wildcard/negated patterns and `Match` blocks cannot name a concrete host,
 * so they are reported as skipped rather than imported. Anything that would
 * produce an invalid ssh:// URL is reported as an error.
 */
export function parseSshConfig(text: string): SshConfigParseResult {
  const problems: SshConfigProblem[] = []
  const blocks: ConfigBlock[] = []
  let current: ConfigBlock | null = null

  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1
    const raw = (lines[i] || '').trim()
    if (!raw || raw.startsWith('#')) continue

    // Strip a trailing comment ("Port 2222 # set later").
    const line = raw.replace(/\s+#.*$/, '')
    const match = line.match(/^([A-Za-z][A-Za-z0-9]*)\s*(?:=\s*|\s+)(.*)$/)
    if (!match) {
      problems.push({
        kind: 'error',
        line: lineNo,
        message: `Line ${lineNo}: cannot parse "${raw}" (expected "Key value" or "Key=value")`
      })
      continue
    }

    const keyword = match[1]!.toLowerCase()
    const args = match[2]!.trim()

    if (keyword === 'host') {
      const patterns = args.split(/\s+/).filter(Boolean)
      if (!patterns.length) {
        problems.push({ kind: 'error', line: lineNo, message: `Line ${lineNo}: Host with no patterns` })
        current = null
        continue
      }
      current = { patterns, line: lineNo, isMatch: false }
      blocks.push(current)
      continue
    }

    if (keyword === 'match') {
      problems.push({
        kind: 'skipped',
        line: lineNo,
        message: `Line ${lineNo}: Match blocks are not imported ("${args}")`
      })
      current = { patterns: [], line: lineNo, isMatch: true }
      continue
    }

    if (!current) {
      // Options before the first Host apply to every host.
      current = { patterns: ['*'], line: lineNo, isMatch: false }
      blocks.push(current)
    }
    if (current.isMatch) continue

    // Only the first occurrence of each relevant keyword in a block counts.
    const value = args.split(/\s+/)[0]
    if (!value) continue
    if (keyword === 'hostname' && !current.hostName) current.hostName = value
    else if (keyword === 'user' && !current.user) current.user = value
    else if (keyword === 'port' && !current.port) current.port = value
  }

  const entries: SshConfigEntry[] = []
  const seenAliases = new Set<string>()

  for (const block of blocks) {
    if (block.isMatch) continue

    for (const pattern of block.patterns) {
      if (pattern.startsWith('!')) {
        problems.push({
          kind: 'skipped',
          line: block.line,
          message: `Line ${block.line}: negated pattern "${pattern}" skipped`
        })
        continue
      }
      if (pattern.includes('*') || pattern.includes('?')) {
        const isGlobalDefaults = block.patterns.length === 1 && pattern === '*'
        problems.push({
          kind: 'skipped',
          line: block.line,
          message: isGlobalDefaults
            ? `Line ${block.line}: "Host *" block used for defaults only, not imported as a host`
            : `Line ${block.line}: wildcard pattern "${pattern}" skipped (not a concrete host)`
        })
        continue
      }

      const alias = pattern
      if (!ALIAS_PATTERN.test(alias)) {
        problems.push({
          kind: 'error',
          line: block.line,
          message: `Line ${block.line}: invalid host alias "${alias}"`
        })
        continue
      }
      const aliasKey = alias.toLowerCase()
      if (seenAliases.has(aliasKey)) {
        problems.push({
          kind: 'skipped',
          line: block.line,
          message: `Line ${block.line}: duplicate host "${alias}" skipped (first definition wins)`
        })
        continue
      }
      seenAliases.add(aliasKey)

      // First matching block (in file order) that sets each option wins,
      // mirroring ssh_config semantics.
      let hostName: string | undefined
      let user: string | undefined
      let portRaw: string | undefined
      let portLine = block.line
      for (const candidate of blocks) {
        if (candidate.isMatch || !blockMatches(candidate.patterns, alias)) continue
        if (!hostName && candidate.hostName) hostName = candidate.hostName
        if (!user && candidate.user) user = candidate.user
        if (!portRaw && candidate.port) {
          portRaw = candidate.port
          portLine = candidate.line
        }
      }
      hostName = hostName || alias

      if (hostName.includes('%')) {
        problems.push({
          kind: 'error',
          line: block.line,
          message: `Host "${alias}": HostName "${hostName}" contains %-tokens, which cannot be resolved statically`
        })
        continue
      }
      if (user && !USER_PATTERN.test(user)) {
        problems.push({
          kind: 'error',
          line: block.line,
          message: `Host "${alias}": invalid User "${user}"`
        })
        continue
      }

      let port: number | undefined
      if (portRaw !== undefined) {
        const parsedPort = Number(portRaw)
        if (!/^\d+$/.test(portRaw) || parsedPort < 1 || parsedPort > 65535) {
          problems.push({
            kind: 'error',
            line: portLine,
            message: `Host "${alias}": invalid Port "${portRaw}"`
          })
          continue
        }
        port = parsedPort
      }

      const hostForUrl = hostName.includes(':') && !hostName.startsWith('[')
        ? `[${hostName}]`
        : hostName
      const url = normalizeLinkUrl(
        `ssh://${user ? `${user}@` : ''}${hostForUrl}${port ? `:${port}` : ''}`,
        'ssh'
      )
      if (!isValidSshAddress(url)) {
        problems.push({
          kind: 'error',
          line: block.line,
          message: `Host "${alias}": "${url}" is not a valid ssh:// address`
        })
        continue
      }

      entries.push({
        alias,
        title: alias,
        url,
        ...(user ? { user } : {}),
        hostName,
        ...(port ? { port } : {})
      })
    }
  }

  return { entries, problems }
}
