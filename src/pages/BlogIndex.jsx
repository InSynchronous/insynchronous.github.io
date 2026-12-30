import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BlogBackground from '../components/BlogBackground'
import Reveal from '../components/Reveal'
import { posts, formatDate } from '../blog/posts'

export default function BlogIndex() {
  const [params, setParams] = useSearchParams()
  const activeTag = (params.get('tag') || '').toLowerCase()
  const tagCounts = new Map()
  for (const p of posts) {
    for (const t of p.tags) {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1)
    }
  }
  const allTags = [...tagCounts.keys()].sort()
  const list = activeTag
    ? posts.filter((p) => p.tags.includes(activeTag))
    : posts

  return (
    <>
      <BlogBackground />
      <Navbar />
      <main id="main" className="page">
        <div className="wrap">
          <Reveal immediate>
            <p className="kicker">
              <span className="kicker-rule" />
              Build notes
            </p>
            <h1 className="page-title">Blog</h1>
            <p className="page-sub">
              {list.length > 0
                ? `${list.length} ${list.length === 1 ? 'entry' : 'entries'}${activeTag ? ` tagged #${activeTag}` : ''}, newest first.`
                : 'Nothing published yet.'}
            </p>
          </Reveal>

          {allTags.length > 0 && (
            <div className="chips blog-tags-filter" role="group" aria-label="Filter posts by tag">
              <Link
                to="/blog/"
                className={`chip${activeTag === '' ? ' active' : ''}`}
                aria-current={activeTag === '' ? 'true' : undefined}
              >
                <span>all</span>
                <span className="chip-count">{posts.length}</span>
              </Link>
              {allTags.map((t) => (
                <Link
                  key={t}
                  to={`/blog/?tag=${encodeURIComponent(t)}`}
                  rel="nofollow"
                  className={`chip${activeTag === t ? ' active' : ''}`}
                  aria-current={activeTag === t ? 'true' : undefined}
                >
                  <span>#{t}</span>
                  <span className="chip-count">{tagCounts.get(t)}</span>
                </Link>
              ))}
            </div>
          )}

          <div className="blog-list">
            {list.map((post, i) => (
              <Reveal key={post.slug} delay={Math.min(i * 0.05, 0.2)}>
                <Link to={`/blog/${post.slug}/`} className="blog-row">
                  <time className="blog-date" dateTime={post.date}>
                    {formatDate(post.date)}
                  </time>
                  <span className="blog-main">
                    <h2 className="blog-title">{post.title}</h2>
                    {post.summary && (
                      <span className="blog-summary">{post.summary}</span>
                    )}
                    <span className="blog-meta">
                      <span>{post.minutes} min</span>
                      {post.tags.map((t) => (
                        <span key={t} className="blog-tag">
                          #{t}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="blog-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>

          {list.length === 0 && (
            <div className="empty">
              <p>No posts tagged #{activeTag} yet.</p>
              <button type="button" className="textlink" onClick={() => setParams({})}>
                Show all posts <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
