// Privacy-friendly analytics hook. Set VITE_PLAUSIBLE_DOMAIN at build time
// (e.g. ahsan.foo) to enable Plausible pageviews and custom events. When the
// variable is unset no third-party script or network request is made.
const domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN

export function initAnalytics() {
  if (typeof document === 'undefined' || !domain) return
  if (document.querySelector('script[data-analytics]')) return
  if (typeof window.plausible !== 'function') {
    window.plausible = (...args) => {
      window.plausible.q = window.plausible.q || []
      window.plausible.q.push(args)
    }
  }
  const script = document.createElement('script')
  script.defer = true
  script.dataset.analytics = 'plausible'
  script.dataset.domain = domain
  script.src = import.meta.env.VITE_PLAUSIBLE_SRC || 'https://plausible.io/js/script.js'
  document.head.appendChild(script)
  document.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[href^="http"]') : null
    if (!link) return
    try {
      const url = new URL(link.href)
      if (url.origin !== window.location.origin) {
        track('outbound_click', { url: url.href, host: url.hostname })
      }
    } catch {
      // ignore malformed URLs
    }
  })
}

export function trackPageview(pathname) {
  if (typeof window === 'undefined' || !domain) return
  if (typeof window.plausible === 'function') {
    window.plausible('pageview', { u: window.location.origin + pathname })
  }
}

export function track(event, props) {
  if (typeof window === 'undefined' || !domain) return
  if (typeof window.plausible === 'function') window.plausible(event, { props })
}
