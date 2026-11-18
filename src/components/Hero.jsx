import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import { GITHUB_URL } from './ContactModal'
import { CONTACT_EVENT, scrollToId } from './Navbar'

const Scene = lazy(() => import('./Scene'))

function fireContact() {
  window.dispatchEvent(new CustomEvent(CONTACT_EVENT))
}

export default function Hero() {
  return (
    <section id="hero" className="hero">
      <Suspense>
        <Scene />
      </Suspense>
      <div className="wrap hero-inner">
        <Reveal>
          <p className="kicker">
            <span className="kicker-rule" />
            SF Bay Area — embedded systems & aerospace
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="hero-name">Ahsan Ahmed</h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="lede">
            14 years old, building flight computers, autonomous drones, and
            thrust-vector simulations. Schematic to firmware to flight.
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
              <dd>15</dd>
            </div>
            <div>
              <dt>MakerHacks II</dt>
              <dd>2nd place</dd>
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
