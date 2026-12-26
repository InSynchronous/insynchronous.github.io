import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import ShotCarousel from './ShotCarousel'
import { projects } from '../data/projects'
import { getImageMeta } from '../data/imageMeta'

// Front page shows the four newest; the gallery has the full index.
const featured = projects.slice(0, 4)

export default function Projects() {
  return (
    <section id="projects" className="section">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="section-index">03</span>
            <h2 className="section-title">Projects</h2>
            <span className="section-rule" aria-hidden="true" />
            <span className="section-note">latest four</span>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <ShotCarousel />
        </Reveal>

        <div className="gallery-grid">
          {featured.map((p, i) => (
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
                  <h3 className="g-title">{p.title}</h3>
                  <span className="g-subtitle">{p.subtitle}</span>
                  <span className="g-desc">{p.description}</span>
                  <span className="g-tech">{p.tech.join(' · ')}</span>
                  <span className="g-foot">
                    <span>{p.stack.join(' · ')}</span>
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
      </div>
    </section>
  )
}
