import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import ShotCarousel from '../components/ShotCarousel'
import { GITHUB_URL } from '../components/ContactModal'
import { projects, toolkit } from '../data/projects'

export default function ProjectsGallery() {
  const [params, setParams] = useSearchParams()
  const active = params.get('stack') || ''
  const list = active
    ? projects.filter((p) => p.stack.includes(active))
    : projects

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [active])

  function pick(slug) {
    if (slug === active) setParams({})
    else setParams({ stack: slug })
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal>
            <p className="kicker">
              <span className="kicker-rule" />
              Index — {projects.length} builds
            </p>
            <h1 className="page-title">Project gallery</h1>
            <p className="page-sub">
              Every project, sorted by what it&apos;s built with. The toolkit
              links here already filtered.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <ShotCarousel />
          </Reveal>

          <Reveal delay={0.08}>
            <div className="chips" role="group" aria-label="Filter by tool">
              <button
                type="button"
                className={`chip${active === '' ? ' active' : ''}`}
                onClick={() => setParams({})}
              >
                all
              </button>
              {toolkit.map(({ name }) => (
                <button
                  key={name}
                  type="button"
                  className={`chip${active === name ? ' active' : ''}`}
                  onClick={() => pick(name)}
                  aria-pressed={active === name}
                >
                  {name}
                </button>
              ))}
            </div>
          </Reveal>

          {list.length > 0 ? (
            <div className="gallery-grid">
              {list.map((p, i) => (
                <Reveal key={p.slug} delay={Math.min(i * 0.05, 0.15)}>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="g-card"
                  >
                    <img
                      className="g-thumb"
                      src={p.image}
                      alt={p.alt}
                      loading="lazy"
                    />
                    <span className="g-body">
                      <span className="g-title">{p.title}</span>
                      <span className="g-subtitle">{p.subtitle}</span>
                      <span className="g-desc">{p.description}</span>
                      <span className="g-tech">{p.tech.join(' · ')}</span>
                      <span className="g-foot">
                        <span>{p.stack.join(' · ')}</span>
                        <span aria-hidden="true">↗</span>
                      </span>
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="empty">
              <p>Nothing tagged {active} yet.</p>
              <button
                type="button"
                className="textlink"
                onClick={() => setParams({})}
              >
                Show everything <span aria-hidden="true">→</span>
              </button>
            </div>
          )}

          <Reveal>
            <p className="more-link">
              <Link to="/" className="textlink-muted textlink">
                ← Back home
              </Link>
            </p>
            <p className="more-link">
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                Everything else lives on GitHub →
              </a>
            </p>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}
