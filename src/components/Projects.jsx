import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import { projects } from '../data/projects'

export default function Projects() {
  return (
    <section id="projects" className="section">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="section-index">03</span>
            <h2 className="section-title">Projects</h2>
            <span className="section-rule" aria-hidden="true" />
            <span className="section-note">selected work</span>
          </div>
        </Reveal>

        <div className="project-list">
          {projects.map(
            ({ slug, title, subtitle, description, tech, url, image, alt }, i) => (
              <Reveal key={slug} delay={Math.min(i * 0.05, 0.15)}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="project-row"
                >
                  <span className="project-index" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="project-main">
                    <span className="project-title">{title}</span>
                    <span className="project-subtitle">{subtitle}</span>
                    <span className="project-desc">{description}</span>
                    <span className="project-tech">{tech.join(' · ')}</span>
                  </span>
                  <img
                    className="project-thumb"
                    src={image}
                    alt={alt}
                    loading="lazy"
                  />
                  <span className="project-arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              </Reveal>
            ),
          )}
        </div>

        <Reveal>
          <p className="more-link">
            <Link to="/projects">Browse the full gallery →</Link>
          </p>
        </Reveal>
      </div>
    </section>
  )
}
