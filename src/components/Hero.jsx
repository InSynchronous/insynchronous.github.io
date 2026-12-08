import { lazy, Suspense, useRef } from 'react'
import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import { GITHUB_URL } from './ContactModal'
import { CONTACT_EVENT, scrollToId } from './Navbar'

const Scene = lazy(() => import('./Scene'))

function fireContact() {
  window.dispatchEvent(new CustomEvent(CONTACT_EVENT))
}

// Secret: click "Ahsan", then "Ahmed", then "14" to unlock /quizletbutfree.
const SECRET = ['ahsan', 'ahmed', '14']

export default function Hero() {
  const step = useRef(0)

  function secret(word) {
    if (word === SECRET[step.current]) {
      step.current += 1
      if (step.current === SECRET.length) {
        step.current = 0
        // real path, not a hash route — leaves the SPA for the project page
        window.location.assign('/quizletbutfree/')
      }
    } else if (word === SECRET[0]) {
      // restarting is fine; any other stray click is ignored
      step.current = 1
    }
  }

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
          <h1 className="hero-name hero-glitch" data-text="Ahsan Ahmed">
            <span className="secret-word" onClick={() => secret('ahsan')}>Ahsan</span>{' '}
            <span className="secret-word" onClick={() => secret('ahmed')}>Ahmed</span>
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="lede">
            <span className="secret-word" onClick={() => secret('14')}>14</span> years
            old. I build flight computers, drones, and rocket sims.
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
