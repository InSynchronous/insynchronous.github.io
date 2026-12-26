import { useEffect, useLayoutEffect, useRef, useState } from "react"

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/* reveal animation: visible by default so SSR/no-JS/above-the-fold content
   paints immediately; only elements below the fold are hidden on the client
   and revealed as they scroll into view. */
export default function Reveal({ children, className = '', delay = 0, immediate = false }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(true)

  useIsoLayoutEffect(() => {
    if (immediate) return
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') return
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const rect = el.getBoundingClientRect()
    // Anything already in (or near) the initial viewport stays visible and
    // avoids gating LCP on an observer callback.
    if (rect.top < window.innerHeight * 0.98) return

    setVisible(false)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    observer.observe(el)
    const failsafe = setTimeout(() => setVisible(true), 1400)
    return () => {
      observer.disconnect()
      clearTimeout(failsafe)
    }
  }, [immediate])

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}s` }}
    >
      {children}
    </div>
  )
}
