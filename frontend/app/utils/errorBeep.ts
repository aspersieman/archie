type AudioContextConstructor = typeof AudioContext

let audioContext: AudioContext | null = null
let listenersInstalled = false
let primed = false
let pendingBeep = false
let lastBeepAt = 0

function getAudioContext(): AudioContext | null {
  if (audioContext) return audioContext

  const Ctor: AudioContextConstructor | undefined =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: AudioContextConstructor })
      .webkitAudioContext

  if (!Ctor) return null

  audioContext = new Ctor()
  return audioContext
}

function primeContext(ctx: AudioContext) {
  try {
    // Play one silent sample so iOS/Safari unlocks audio output for later beeps.
    const buffer = ctx.createBuffer(1, 1, 22050)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start(0)
    primed = true
  } catch {
    primed = true
  }
}

function playTone(ctx: AudioContext) {
  const nowMs = Date.now()
  // Coalesce accidental duplicate calls (e.g. overlapping refresh requests).
  if (nowMs - lastBeepAt < 1500) return
  lastBeepAt = nowMs

  const start = ctx.currentTime
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()

  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(740, start)

  // Soft, low-volume error beep.
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.075, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22)

  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + 0.24)
  oscillator.onended = () => {
    oscillator.disconnect()
    gain.disconnect()
  }
}

function flush(ctx: AudioContext) {
  if (ctx.state !== 'running') return
  if (!primed) primeContext(ctx)
  if (!pendingBeep) return

  pendingBeep = false
  playTone(ctx)
}

function unlockAudio() {
  const ctx = getAudioContext()
  if (!ctx) return

  if (ctx.state === 'running') {
    flush(ctx)
    return
  }

  ctx
    .resume()
    .then(() => flush(ctx))
    .catch(() => {
      // Autoplay still blocked; next user gesture will try again.
    })
}

/**
 * Install listeners so the first tap/click/key press unlocks audio.
 * Required by iOS/Android PWA autoplay policies before a later beep can play.
 */
export function installErrorBeepUnlock() {
  if (typeof window === 'undefined' || listenersInstalled) return
  listenersInstalled = true

  window.addEventListener('pointerdown', unlockAudio, { passive: true })
  window.addEventListener('touchstart', unlockAudio, { passive: true })
  window.addEventListener('keydown', unlockAudio, { passive: true })
  window.addEventListener('click', unlockAudio, { passive: true })
}

/**
 * Play a short, soft error beep. If audio is not unlocked yet, the beep is
 * queued and played once on the next user interaction.
 */
export function playErrorBeep() {
  if (typeof window === 'undefined') return

  installErrorBeepUnlock()
  pendingBeep = true

  const ctx = getAudioContext()
  if (!ctx) {
    pendingBeep = false
    return
  }

  if (ctx.state === 'running') {
    flush(ctx)
    return
  }

  ctx
    .resume()
    .then(() => flush(ctx))
    .catch(() => {
      // Keep pendingBeep = true so the next gesture can play it.
    })
}