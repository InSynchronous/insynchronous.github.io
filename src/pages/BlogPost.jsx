import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BlogBackground from '../components/BlogBackground'
import Reveal from '../components/Reveal'
import Markdown, { extractHeadings } from '../blog/markdown'
import NotFound from './NotFound'
import { getPost, getNeighbors, getRelatedPosts, formatDate } from '../blog/posts'

export default function BlogPost() {
  const { slug } = useParams()
  const post = getPost(slug)
  const progressRef = useRef(null)
  const articleRef = useRef(null)
  const [activeId, setActiveId] = useState('')

  const headings = useMemo(
    () => (post ? extractHeadings(post.body) : []),
    [post],
  )

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [slug])

  useEffect(() => {
    if (!post || typeof window === 'undefined') return
    const bar = progressRef.current
    const article = articleRef.current
    if (!bar || !article) return

    let frame = 0
    const update = () => {
      frame = 0
      const rect = article.getBoundingClientRect()
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.65)
      const scrolled = Math.min(total, Math.max(0, -rect.top + 80))
      bar.style.transform = `scaleX(${(scrolled / total).toFixed(4)})`
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [post, slug])

  useEffect(() => {
    if (!post || headings.length < 2 || typeof IntersectionObserver === 'undefined') return
    const els = headings.map((h) => document.getElementById(h.id)).filter(Boolean)
    if (els.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible.length > 0) setActiveId(visible[0].target.id)
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0 },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [post, headings, slug])

  if (!post) return <NotFound />

  const { prev, next } = getNeighbors(slug)
  const related = getRelatedPosts(slug, 2)
  const showToc = headings.length >= 2

  return (
    <>
      <div ref={progressRef} className="read-progress" aria-hidden="true" />
      <BlogBackground />
      <Navbar />
      <main id="main" className="page">
        <div className="wrap">
          <Reveal immediate>
            <Link to="/blog/" className="back-link">
              ← All entries
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              <time dateTime={post.date}>{formatDate(post.date)}</time> · {post.minutes} min read
            </p>
            <h1 className="page-title post-title">{post.title}</h1>
            {post.tags.length > 0 && (
              <p className="post-tags">
                {post.tags.map((t) => (
                  <Link
                    key={t}
                    to={`/blog/?tag=${encodeURIComponent(t)}`}
                    rel="nofollow"
                    className="blog-tag"
                  >
                    #{t}
                  </Link>
                ))}
              </p>
            )}
          </Reveal>
          <div className={showToc ? 'post-layout' : undefined}>
            <article ref={articleRef} className="prose post-body">
              <Markdown text={post.body} />
            </article>

            {showToc && (
              <aside className="post-toc" aria-label="On this page">
                <p className="post-toc-title">On this page</p>
                <ul className="post-toc-list">
                  {headings.map((h) => (
                    <li key={h.id} className={`post-toc-item level-${h.level}`}>
                      <a
                        href={`#${h.id}`}
                        className={activeId === h.id ? 'active' : undefined}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>

          <aside className="author-box" aria-label="About the author">
            <div>
              <p className="kicker">
                <span className="kicker-rule" />
                Written by
              </p>
              <p className="author-name">Ahsan Ahmed</p>
              <p className="author-bio">
                SF Bay Area student building embedded systems, flight hardware, and
                open-source software. <Link to="/projects/">See the projects →</Link>
              </p>
            </div>
          </aside>

          {related.length > 0 && (
            <section className="related-posts" aria-labelledby="related-heading">
              <h2 id="related-heading" className="section-title related-title">
                Related posts
              </h2>
              <div className="related-grid">
                {related.map((p) => (
                  <Link key={p.slug} to={`/blog/${p.slug}/`} className="related-card">
                    <span className="blog-date">{formatDate(p.date)}</span>
                    <span className="related-card-title">{p.title}</span>
                    <span className="blog-summary">{p.summary}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <nav className="post-nav" aria-label="Post navigation">
            {prev ? (
              <Link to={`/blog/${prev.slug}/`} className="post-nav-link">
                <span className="post-nav-dir">← Newer</span>
                <span className="post-nav-title">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                to={`/blog/${next.slug}/`}
                className="post-nav-link post-nav-next"
              >
                <span className="post-nav-dir">Older →</span>
                <span className="post-nav-title">{next.title}</span>
              </Link>
            )}
          </nav>
        </div>
      </main>
      <Footer />
    </>
  )
}
