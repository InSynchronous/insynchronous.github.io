import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BlogBackground from '../components/BlogBackground'
import Reveal from '../components/Reveal'
import Markdown from '../blog/markdown'
import NotFound from './NotFound'
import { getPost, getNeighbors, getRelatedPosts, formatDate } from '../blog/posts'

export default function BlogPost() {
  const { slug } = useParams()
  const post = getPost(slug)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [slug])

  if (!post) return <NotFound />

  const { prev, next } = getNeighbors(slug)
  const related = getRelatedPosts(slug, 2)

  return (
    <>
      <BlogBackground />
      <Navbar />
      <main className="page">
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
                  <Link key={t} to={`/blog/?tag=${encodeURIComponent(t)}`} className="blog-tag">
                    #{t}
                  </Link>
                ))}
              </p>
            )}
          </Reveal>
          <article className="prose post-body">
            <Markdown text={post.body} />
          </article>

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
