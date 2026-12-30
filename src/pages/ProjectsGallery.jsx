import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import { GITHUB_URL } from '../components/ContactModal'
import { projects, toolkit } from '../data/projects'
import { getImageMeta } from '../data/imageMeta'

const counts = new Map(
  toolkit.map(({ name }) => [
    name,
    projects.filter((p) => p.stack.includes(name)).length,
  ]),
)

export default function ProjectsGallery() {
  const [params, setParams] = useSearchParams()
  const active = params.get('stack') || ''
  const list = active
    ? projects.filter((p) => p.stack.includes(active))
    : projects

  function pick(slug) {
    if (slug === active) setParams({})
    else setParams({ stack: slug })
  }

  return (
    <>
      <Navbar />
      <main id="main" className="page">
        <div className="wrap">
          <Reveal immediate>
            <h1 className="page-title">Project gallery</h1>
            <p className="page-sub">
              Every project, filtered by what it&apos;s built with. The toolkit
              links here already filtered.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="chips" role="group" aria-label="Filter by tool">
              <button
                type="button"
                className={`chip${active === '' ? ' active' : ''}`}
                onClick={() => setParams({})}
                aria-pressed={active === ''}
              >
                <span>all</span>
                <span className="chip-count">{projects.length}</span>
              </button>
              {toolkit.map(({ name }) => {
                const count = counts.get(name) || 0
                return (
                  <button
                    key={name}
                    type="button"
                    className={`chip${active === name ? ' active' : ''}${count === 0 ? ' chip-empty' : ''}`}
                    onClick={() => pick(name)}
                    aria-pressed={active === name}
                  >
                    <span>{name}</span>
                    <span className="chip-count">{count}</span>
                  </button>
                )
              })}
            </div>
          </Reveal>

          {list.length > 0 ? (
            <div className="gallery-grid">
              {list.map((p, i) => (
                <Reveal key={p.slug} delay={Math.min(i * 0.05, 0.15)}>
                  <Link to={`/projects/${p.slug}/`} className="g-card">
                    <img
                      className="g-thumb"
                      src={p.image}
                      alt={p.alt}
                      width={getImageMeta(p.image).width}
                      height={getImageMeta(p.image).height}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="g-body">
                      <h2 className="g-title">{p.title}</h2>
                      <span className="g-subtitle">{p.subtitle}</span>
                      <span className="g-desc">{p.description}</span>
                      <span className="g-tech">{p.tech.join(' · ')}</span>
                      <span className="g-foot">
                        <span aria-hidden="true">Details →</span>
                      </span>
                    </span>
                  </Link>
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
