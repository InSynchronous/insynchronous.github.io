import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BlogBackground from '../components/BlogBackground'
import Reveal from '../components/Reveal'
import { posts, formatDate } from '../blog/posts'

export default function BlogIndex() {
  return (
    <>
      <BlogBackground />
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal>
            <p className="kicker">
              <span className="kicker-rule" />
              Build notes
            </p>
            <h1 className="page-title">Blog</h1>
            <p className="page-sub">
              {posts.length > 0
                ? `${posts.length} ${posts.length === 1 ? 'entry' : 'entries'}, newest first.`
                : 'Nothing published yet.'}
            </p>
          </Reveal>

          <div className="blog-list">
            {posts.map((post, i) => (
              <Reveal key={post.slug} delay={Math.min(i * 0.05, 0.2)}>
                <Link to={`/blog/${post.slug}`} className="blog-row">
                  <span className="blog-date">
                    {formatDate(post.date)}
                  </span>
                  <span className="blog-main">
                    <span className="blog-title">{post.title}</span>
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

          {posts.length === 0 && (
            <p className="page-sub">Check back later.</p>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
