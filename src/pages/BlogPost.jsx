import { useEffect } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BlogBackground from '../components/BlogBackground'
import Reveal from '../components/Reveal'
import Markdown from '../blog/markdown'
import { getPost, getNeighbors, formatDate } from '../blog/posts'

export default function BlogPost() {
  const { slug } = useParams()
  const post = getPost(slug)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [slug])

  if (!post) return <Navigate to="/blog" replace />

  const { prev, next } = getNeighbors(slug)

  return (
    <>
      <BlogBackground />
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal>
            <Link to="/blog" className="back-link">
              ← All entries
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              {formatDate(post.date)} · {post.minutes} min read
            </p>
            <h1 className="page-title post-title">{post.title}</h1>
            {post.tags.length > 0 && (
              <p className="post-tags">
                {post.tags.map((t) => (
                  <span key={t} className="blog-tag">
                    #{t}
                  </span>
                ))}
              </p>
            )}
          </Reveal>
          <article className="prose post-body">
            <Markdown text={post.body} />
          </article>

          <nav className="post-nav">
            {prev ? (
              <Link to={`/blog/${prev.slug}`} className="post-nav-link">
                <span className="post-nav-dir">← Newer</span>
                <span className="post-nav-title">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                to={`/blog/${next.slug}`}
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
