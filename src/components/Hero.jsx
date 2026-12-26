import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Reveal from './Reveal'
import ErrorBoundary from './ErrorBoundary'
import { GITHUB_URL } from './ContactModal'
import { CONTACT_EVENT } from '../utils/navigation'
import { track } from '../analytics'

const Scene = lazy(() => import('./Scene'))

function fireContact() {
  track('contact_open', { source: 'hero' })
  window.dispatchEvent(new CustomEvent(CONTACT_EVENT))
}

export default function Hero() {
  const navigate = useNavigate()
  const history = useRef([])
  const [showScene, setShowScene] = useState(false)

  // Defer the WebGL scene until after hydration/first paint, and skip it for
  // reduced-motion or save-data visitors so decorative 3D never competes
  // with LCP.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const saveData = navigator.connection?.saveData === true
    if (reduce || saveData) return
    let cancelled = false
    const start = () => {
      if (!cancelled) setShowScene(true)
    }
    const idle =
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(start, { timeout: 1200 })
        : setTimeout(start, 300)
    return () => {
      cancelled = true
      if (typeof window.cancelIdleCallback === 'function' && typeof idle === 'number') {
        window.cancelIdleCallback(idle)
      } else {
        clearTimeout(idle)
      }
    }
  }, [])

  // Two hidden sequences share the word "Ahsan":
  //   Ahsan -> Ahmed -> 14  : games hub
  //   Ahsan -> 14 -> Ahmed  : quizletbutfree
  function secret(word) {
    const h = [...history.current, word].slice(-3)
    history.current = h
    if (h.length < 3) return
    const [a, b, c] = h
    if (a === 'ahsan' && b === 'ahmed' && c === '14') {
      history.current = []
      navigate('/games/')
    } else if (a === 'ahsan' && b === '14' && c === 'ahmed') {
      history.current = []
      window.location.assign('https://github.com/InSynchronous/quizletbutfree')
    }
  }

  return (
    <section id="hero" className="hero">
      {showScene && (
        <ErrorBoundary>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </ErrorBoundary>
      )}
      <div className="wrap hero-inner">
        <Reveal immediate>
          <p className="kicker">
            <span className="kicker-rule" />
            SF Bay Area — embedded systems &amp; aerospace
          </p>
        </Reveal>
        <Reveal delay={0.08} immediate>
          <h1 className="hero-name hero-glitch" data-text="Ahsan Ahmed">
            <span className="secret-word" onClick={() => secret('ahsan')}>Ahsan</span>{' '}
            <span className="secret-word" onClick={() => secret('ahmed')}>Ahmed</span>
          </h1>
        </Reveal>
        <Reveal delay={0.16} immediate>
          <p className="lede">
            <span className="secret-word" onClick={() => secret('14')}>14</span>. Builds
            systems that sense, think, and act.
          </p>
        </Reveal>
        <Reveal delay={0.24} immediate>
          <div className="hero-actions">
            <a className="textlink" href="#projects">
              View projects <span aria-hidden="true">→</span>
            </a>
            <Link to="/blog/" className="textlink textlink-muted">
              Read the blog <span aria-hidden="true">→</span>
            </Link>
            <button
              type="button"
              className="textlink textlink-muted"
              onClick={fireContact}
            >
              Get in touch <span aria-hidden="true">→</span>
            </button>
          </div>
        </Reveal>
        <Reveal delay={0.3} immediate>
          <dl className="hero-meta">
            <div>
              <dt>PCBs manufactured</dt>
              <dd>
                <Link to="/neural/">15</Link>
              </dd>
            </div>
            <div>
              <dt>Currently</dt>
              <dd>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                  UltraHawk ↗
                </a>
              </dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </section>
  )
}
