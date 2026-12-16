import { lazy, Suspense, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Reveal from './Reveal'
import ErrorBoundary from './ErrorBoundary'
import { GITHUB_URL } from './ContactModal'
import { CONTACT_EVENT, scrollToId } from './Navbar'

const Scene = lazy(() => import('./Scene'))

function fireContact() {
  window.dispatchEvent(new CustomEvent(CONTACT_EVENT))
}

export default function Hero() {
  const navigate = useNavigate()
  const history = useRef([])

  // Two hidden sequences share the word "Ahsan":
  //   Ahsan -> Ahmed -> 14  : games hub
  //   Ahsan -> 14 -> Ahmed  : quizletbutfree (real path, leaves the app)
  function secret(word) {
    const h = [...history.current, word].slice(-3)
    history.current = h
    if (h.length < 3) return
    const [a, b, c] = h
    if (a === 'ahsan' && b === 'ahmed' && c === '14') {
      history.current = []
      navigate('/games')
    } else if (a === 'ahsan' && b === '14' && c === 'ahmed') {
      history.current = []
      window.location.assign('/quizletbutfree/')
    }
  }

  return (
    <section id="hero" className="hero">
      <ErrorBoundary>
        <Suspense>
          <Scene />
        </Suspense>
      </ErrorBoundary>
      <div className="wrap hero-inner">
        <Reveal>
          <p className="kicker">
            <span className="kicker-rule" />
            SF Bay Area — embedded systems & aerospace
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="hero-name hero-glitch" data-text="Ahsan Ahmed">
            <span className="secret-word" onClick={() => secret('ahsan')}>Ahsan</span>{' '}
            <span className="secret-word" onClick={() => secret('ahmed')}>Ahmed</span>
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="lede">
            <span className="secret-word" onClick={() => secret('14')}>14</span>. Flight
            computers, drones, and rocket sims.
          </p>
        </Reveal>
        <Reveal delay={0.24}>
          <div className="hero-actions">
            <button
              type="button"
              className="textlink"
              onClick={() => scrollToId('projects')}
            >
              View projects <span aria-hidden="true">→</span>
            </button>
            <Link to="/blog" className="textlink textlink-muted">
              Read the blog <span aria-hidden="true">→</span>
            </Link>
            <a href="/blackjack/" className="textlink textlink-muted">
              Play blackjack <span aria-hidden="true">→</span>
            </a>
            <button
              type="button"
              className="textlink textlink-muted"
              onClick={fireContact}
            >
              Get in touch <span aria-hidden="true">→</span>
            </button>
          </div>
        </Reveal>
        <Reveal delay={0.3}>
          <dl className="hero-meta">
            <div>
              <dt>PCBs manufactured</dt>
              <dd>
                <span
                  className="secret-word"
                  onClick={() => window.location.assign('/neural/')}
                >
                  15
                </span>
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
