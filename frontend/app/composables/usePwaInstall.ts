interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'pwa-install-dismissed-at'
const DISMISS_DAYS = 14

export const usePwaInstall = () => {
  const deferred = useState<BeforeInstallPromptEvent | null>('pwaDeferredPrompt', () => null)
  const installed = useState('pwaInstalled', () => false)
  const dismissed = useState('pwaDismissed', () => true)
  const platform = useState<'android' | 'ios' | 'other'>('pwaPlatform', () => 'other')

  const init = () => {
    const ua = navigator.userAgent
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    platform.value = isIos ? 'ios' : /Android/i.test(ua) ? 'android' : 'other'
    installed.value = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0)
    dismissed.value = Date.now() - at < DISMISS_DAYS * 864e5

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault()
      deferred.value = e as BeforeInstallPromptEvent
    })
    window.addEventListener('appinstalled', () => {
      installed.value = true
      deferred.value = null
    })
  }

  // Mobile only: Android needs the browser's install event, iOS Safari has no
  // API so we show "Share > Add to Home Screen" instructions instead.
  const canPrompt = computed(() =>
    !installed.value && !dismissed.value &&
    ((platform.value === 'android' && !!deferred.value) || platform.value === 'ios')
  )

  const install = async () => {
    if (!deferred.value) return
    await deferred.value.prompt()
    await deferred.value.userChoice
    deferred.value = null
  }

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    dismissed.value = true
  }

  return { platform, installed, canPrompt, install, dismiss, init }
}
