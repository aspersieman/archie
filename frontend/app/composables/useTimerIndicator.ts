import { parsePbDate } from '~/utils/billing'

// Shows a running-timer indicator: app icon badge (installed PWA) and a
// favicon with a red dot + elapsed time in the tab title (desktop browser).
export const useTimerIndicator = () => {
  const { runningItem } = useBilling()
  const running = computed(() => !!runningItem.value)
  const baseIcon = '/favicon.ico'
  let baseTitle = ''
  let dotHref: string | null = null

  const iconLink = () => {
    let el = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!el) {
      el = document.createElement('link')
      el.rel = 'icon'
      document.head.appendChild(el)
    }
    return el
  }

  const buildDot = async () => {
    if (dotHref) return dotHref
    const img = new Image()
    img.src = '/icons/icon-192.png'
    await img.decode().catch(() => {})
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0, 64, 64)
    ctx.beginPath()
    ctx.arc(46, 46, 16, 0, Math.PI * 2)
    ctx.fillStyle = '#ef4444'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#fff'
    ctx.stroke()
    return (dotHref = c.toDataURL('image/png'))
  }

  const apply = async (on: boolean) => {
    const link = iconLink()
    if (on) {
      link.href = await buildDot()
      link.type = 'image/png'
      link.removeAttribute('sizes')
    } else {
      link.href = baseIcon
      link.removeAttribute('type')
      link.setAttribute('sizes', '48x48')
    }
    const nav = navigator as any
    if (on) nav.setAppBadge?.()?.catch?.(() => {})
    else nav.clearAppBadge?.()?.catch?.(() => {})
  }

  const updateTitle = () => {
    if (!running.value) return
    const start = parsePbDate(runningItem.value?.start)
    if (!start) return
    const s = Math.max(0, Math.floor((Date.now() - start.getTime()) / 1000))
    const f = (n: number) => String(n).padStart(2, '0')
    const t = `${f(Math.floor(s / 3600))}:${f(Math.floor((s % 3600) / 60))}:${f(s % 60)}`
    document.title = `● ${t} · ${baseTitle}`
  }

  onMounted(() => {
    baseTitle = document.title.replace(/^● [\d:]+ · /, '')
    let tick: ReturnType<typeof setInterval> | undefined
    watch(running, on => {
      apply(on)
      clearInterval(tick)
      if (on) {
        updateTitle()
        tick = setInterval(updateTitle, 1000)
      } else if (baseTitle) {
        document.title = baseTitle
      }
    }, { immediate: true })
    onBeforeUnmount(() => clearInterval(tick))
  })
}
