import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import ShotCarousel from './ShotCarousel'
import { projects } from '../data/projects'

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

        <Reveal>
          <p className="more-link">
            <Link to="/projects">Full gallery →</Link>
          </p>
        </Reveal>
      </div>
    </section>
  )
}
