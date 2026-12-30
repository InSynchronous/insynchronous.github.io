import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import NotFound from './NotFound'
import { projects } from '../data/projects'
import { getImageMeta } from '../data/imageMeta'

function BuildCopyButton({ code }) {
  const [copied, setCopied] = useState(false)

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <button
      type="button"
      className="md-copy-btn"
      onClick={onCopy}
      aria-label={copied ? 'Copied commands' : 'Copy build commands'}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = projects.find((p) => p.slug === slug)

  if (!project) return <NotFound />

  const dims = getImageMeta(project.image)
  const index = projects.findIndex((p) => p.slug === project.slug)
  const prev = projects[(index - 1 + projects.length) % projects.length]
  const next = projects[(index + 1) % projects.length]
  const related = (project.related || [])
    .map((s) => projects.find((p) => p.slug === s))
    .filter(Boolean)

  return (
    <>
      <Navbar />
      <main id="main" className="page">
        <div className="wrap">
          <Reveal immediate>
            <Link to="/projects/" className="back-link">
              ← All projects
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              {project.subtitle}
            </p>
            <h1 className="page-title">{project.title}</h1>
            <p className="page-sub">{project.description}</p>
            <div className="project-actions">
              <a href={project.url} className="btn-primary" target="_blank" rel="noreferrer">
                View source on GitHub <span aria-hidden="true">↗</span>
              </a>
              {project.liveUrl && (
                <a href={project.liveUrl} className="textlink" target="_blank" rel="noreferrer">
                  Open live app <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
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
            <article className="project-sections">
              {project.overview?.length > 0 && (
                <Reveal immediate delay={0.08}>
                  <section className="project-block" aria-labelledby="overview-heading">
                    <h2 id="overview-heading" className="project-heading">Overview</h2>
                    <div className="prose">
                      {project.overview.map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  </section>
                </Reveal>
              )}

              {project.highlights?.length > 0 && (
                <Reveal delay={0.06}>
                  <section className="project-block" aria-labelledby="highlights-heading">
                    <h2 id="highlights-heading" className="project-heading">Technical highlights</h2>
                    <ul className="md-list project-features">
                      {project.highlights.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </section>
                </Reveal>
              )}

              {project.table && (
                <Reveal delay={0.06}>
                  <section className="project-block" aria-labelledby="spec-table-heading">
                    <h2 id="spec-table-heading" className="project-heading">{project.table.caption}</h2>
                    <div className="md-table-wrap">
                      <table className="md-table">
                        <thead>
                          <tr>
                            {project.table.headers.map((h) => (
                              <th key={h}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {project.table.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </Reveal>
              )}

              {project.build && (
                <Reveal delay={0.06}>
                  <section className="project-block" aria-labelledby="build-heading">
                    <h2 id="build-heading" className="project-heading">Build &amp; run</h2>
                    <figure className="md-code">
                      <figcaption className="md-code-head">
                        <span className="md-code-lang">{project.build.lang}</span>
                        <BuildCopyButton code={project.build.code} />
                      </figcaption>
                      <pre>
                        <code>{project.build.code}</code>
                      </pre>
                    </figure>
                  </section>
                </Reveal>
              )}

              {project.shots?.length > 0 && (
                <Reveal delay={0.06}>
                  <section className="project-block" aria-labelledby="shots-heading">
                    <h2 id="shots-heading" className="project-heading">More screenshots</h2>
                    <div className="project-shots">
                      {project.shots.map((shot) => {
                        const sd = getImageMeta(shot.src)
                        return (
                          <figure key={shot.src} className="project-shot-extra">
                            <img
                              src={shot.src}
                              alt={shot.alt}
                              width={sd.width}
                              height={sd.height}
                              loading="lazy"
                              decoding="async"
                            />
                            {shot.caption && <figcaption>{shot.caption}</figcaption>}
                          </figure>
                        )
                      })}
                    </div>
                  </section>
                </Reveal>
              )}
            </article>

            <Reveal immediate delay={0.12}>
              <aside className="project-sidebar">
                <dl className="spec project-spec">
                  <div className="spec-row">
                    <dt>Tech</dt>
                    <dd>{project.tech.join(', ')}</dd>
                  </div>
                  <div className="spec-row">
                    <dt>Toolkit</dt>
                    <dd>
                      <div className="spec-toolkit-links">
                        {project.stack.map((tag) => (
                          <Link key={tag} to={`/projects/?stack=${encodeURIComponent(tag)}`}>
                            {tag}
                          </Link>
                        ))}
                      </div>
                    </dd>
                  </div>
                  <div className="spec-row">
                    <dt>Repository</dt>
                    <dd>
                      <a href={project.url} target="_blank" rel="noreferrer">
                        GitHub ↗
                      </a>
                    </dd>
                  </div>
                  {project.liveUrl && (
                    <div className="spec-row">
                      <dt>Live</dt>
                      <dd>
                        <a href={project.liveUrl} target="_blank" rel="noreferrer">
                          {project.liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')} ↗
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
              </aside>
            </Reveal>
          </div>

          {related.length > 0 && (
            <section className="related-posts" aria-labelledby="related-projects-heading">
              <h2 id="related-projects-heading" className="section-title related-title">
                Related projects
              </h2>
              <div className="project-related-grid">
                {related.map((p) => (
                  <Link key={p.slug} to={`/projects/${p.slug}/`} className="related-card">
                    <span className="g-subtitle">{p.subtitle}</span>
                    <span className="related-card-title">{p.title}</span>
                    <span className="blog-summary">{p.tech.join(' · ')}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <nav className="post-nav" aria-label="Project navigation">
            <Link to={`/projects/${prev.slug}/`} className="post-nav-link">
              <span className="post-nav-dir">← Previous project</span>
              <span className="post-nav-title">{prev.title}</span>
            </Link>
            <Link to={`/projects/${next.slug}/`} className="post-nav-link post-nav-next">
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
