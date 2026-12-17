export default defineNuxtPlugin(() => {
  usePwaInstall().init()
  if ('serviceWorker' in navigator && !import.meta.dev) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(err => console.error('SW registration failed', err))
    })
  }
})
