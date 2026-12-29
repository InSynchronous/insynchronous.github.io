import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import ErrorBoundary from './ErrorBoundary'
import GabrielsHorn from './GabrielsHorn'
import { projects } from '../data/projects'
import { getImageMeta } from '../data/imageMeta'

// Front page shows six selected projects in a 3x2 grid; the gallery has the full index.
const featuredSlugs = [
  'orbitalx',
  'temubot',
  'ultrahawk',
  'ballistic',
  'cpu',
  'rendrx',
]
const featured = featuredSlugs
  .map((slug) => projects.find((p) => p.slug === slug))
  .filter(Boolean)

export default function Projects() {
  return (
    <section id="projects" className="section">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="section-index">03</span>
            <h2 className="section-title">Projects</h2>
            <span className="section-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="gallery-grid gallery-grid-featured">
          {featured.map((p, i) => (
            <Reveal key={p.slug} delay={Math.min(i * 0.07, 0.35)}>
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
                  <h3 className="g-title">{p.title}</h3>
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

        <Reveal>
          <p className="more-link">
            <Link to="/projects/">Full gallery →</Link>
          </p>
        </Reveal>

        <Reveal variant="scale">
          <Link
            className="horn-secret"
            to="/horn/"
            aria-label="Gabriel's horn"
          >
            <ErrorBoundary>
              <GabrielsHorn />
            </ErrorBoundary>
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
