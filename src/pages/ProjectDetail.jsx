import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import { projects } from '../data/projects'
import { getImageMeta } from '../data/imageMeta'

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = projects.find((p) => p.slug === slug)

  if (!project) {
    return (
      <>
        <Navbar />
        <main className="page">
          <div className="wrap" style={{ padding: '6rem 0' }}>
            <h1 className="page-title">Project not found</h1>
            <p className="page-sub">
              <Link to="/projects/">← Back to all projects</Link>
            </p>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  const dims = getImageMeta(project.image)
  const index = projects.findIndex((p) => p.slug === project.slug)
  const next = projects[(index + 1) % projects.length]

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal immediate>
            <Link to="/projects/" className="back-link">
              ← All projects
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              project
            </p>
            <h1 className="page-title">{project.title}</h1>
            <p className="page-sub">{project.subtitle}</p>
          </Reveal>

          <Reveal immediate delay={0.05}>
            <figure className="project-shot">
              <img
                src={project.image}
                alt={project.alt}
                width={dims.width}
                height={dims.height}
                decoding="async"
                loading="eager"
              />
            </figure>
          </Reveal>

          <div className="project-detail-grid">
            <Reveal immediate delay={0.08}>
              <article className="prose">
                <p>{project.description}</p>
                <p>
                  Stack: {project.tech.join(' · ')}.{' '}
                  <a href={project.url} target="_blank" rel="noreferrer">
                    View source on GitHub <span aria-hidden="true">↗</span>
                  </a>
                </p>
              </article>
            </Reveal>
            <Reveal immediate delay={0.12}>
              <dl className="spec project-spec">
                <div className="spec-row">
                  <dt>Tech</dt>
                  <dd>{project.tech.join(', ')}</dd>
                </div>
                <div className="spec-row">
                  <dt>Toolkit</dt>
                  <dd>{project.stack.join(', ')}</dd>
                </div>
                <div className="spec-row">
                  <dt>Repository</dt>
                  <dd>
                    <a href={project.url} target="_blank" rel="noreferrer">
                      GitHub ↗
                    </a>
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>

          <nav className="post-nav" aria-label="Project navigation">
            <Link to={`/projects/${next.slug}`} className="post-nav-link post-nav-next">
              <span className="post-nav-dir">Next project →</span>
              <span className="post-nav-title">{next.title}</span>
            </Link>
          </nav>
        </div>
      </main>
      <Footer />
    </>
  )
}
