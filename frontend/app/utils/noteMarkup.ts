const escapeHtml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const inline = (s: string) => {
  const codes: string[] = []
  let out = s.replace(/`([^`]+)`/g, (_, c) => {
    codes.push(`<code>${c}</code>`)
    return `\u0000${codes.length - 1}\u0000`
  })
  out = out
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*(?!\*)/g, '$1<em>$2</em>')
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)] as string)
}

/**
 * Renders a small, safe markdown subset: **bold**, *italic*, `code`,
 * ``` fenced code ```, and "- " / "* " bullet lists. All input is escaped first.
 */
export const renderNoteMarkup = (raw?: string): string => {
  // legacy notes were stored wrapped in <p>…</p>
  const text = (raw ?? '').replace(/^<p>([\s\S]*)<\/p>$/, '$1')
  const lines = escapeHtml(text).split(/\r?\n/)
  const html: string[] = []
  let inList = false
  let inCode = false
  let para: string[] = []

  const flushPara = () => {
    if (para.length) html.push(`<p>${para.join('<br>')}</p>`)
    para = []
  }
  const closeList = () => {
    if (inList) html.push('</ul>')
    inList = false
  }

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      flushPara()
      closeList()
      html.push(inCode ? '</code></pre>' : '<pre><code>')
      inCode = !inCode
      continue
    }
    if (inCode) {
      html.push(line + '\n')
      continue
    }
    const bullet = line.match(/^\s*[-*]\s+(.*)$/)
    if (bullet) {
      flushPara()
      if (!inList) html.push('<ul>')
      inList = true
      html.push(`<li>${inline(bullet[1] as string)}</li>`)
    } else if (!line.trim()) {
      flushPara()
      closeList()
    } else {
      closeList()
      para.push(inline(line))
    }
  }
  if (inCode) html.push('</code></pre>')
  flushPara()
  closeList()
  return html.join('')
}
