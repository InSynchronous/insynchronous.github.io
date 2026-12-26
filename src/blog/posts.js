// Static blog loader. Posts are plain Markdown files bundled at build time,
// so the blog works on GitHub Pages with no server, CMS, or runtime fetch.
//
// To add a post, drop a `.md` file in `src/content/posts/` with frontmatter:
//   ---
//   title: My post
//   date: 2026-11-17
//   summary: One-line summary shown in the index.
//   tags: [embedded, stm32]
//   ---
//   ...markdown body...

const modules = import.meta.glob('../content/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

function parseFrontmatter(raw) {
  const match = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(raw)
  if (!match) return { data: {}, body: raw }
  const data = {}
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let value = line.slice(idx + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (key === 'tags') {
      const inner = value.replace(/^\[/, '').replace(/\]$/, '')
      data[key] = inner
        .split(',')
        .map((t) => t.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    } else if (key === 'draft') {
      data[key] = value === 'true'
    } else {
      data[key] = value
    }
  }
  return { data, body: match[2] }
}

function firstSentence(body) {
  const plain = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`_|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!plain) return ''
  const sentence = plain.split(/(?<=[.!?])\s/)[0]
  return sentence.length > 160 ? `${sentence.slice(0, 157)}...` : sentence
}

function readingMinutes(body) {
  const words = body.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export const posts = Object.entries(modules)
  .map(([path, raw]) => {
    const slug = path.split('/').pop().replace(/\.md$/, '')
    const { data, body } = parseFrontmatter(raw)
    return {
      slug,
      title: data.title || slug,
      date: data.date || '1970-01-01',
      summary: data.summary || firstSentence(body),
      tags: Array.isArray(data.tags)
        ? data.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)
        : [],
      draft: data.draft === true,
      body,
      minutes: readingMinutes(body),
    }
  })
  .filter((p) => (import.meta.env.PROD ? !p.draft : true))
  .sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0
  })

export function getPost(slug) {
  return posts.find((p) => p.slug === slug)
}

export function getRelatedPosts(slug, limit = 2) {
  const current = getPost(slug)
  if (!current) return []
  return posts
    .filter((p) => p.slug !== slug && !p.draft)
    .map((p) => ({
      post: p,
      score: p.tags.filter((t) => current.tags.includes(t)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.post.slug < b.post.slug ? -1 : 1))
    .slice(0, limit)
    .map((x) => x.post)
}

export function getNeighbors(slug) {
  const i = posts.findIndex((p) => p.slug === slug)
  if (i === -1) return { prev: null, next: null }
  // posts are newest-first: next = older, prev = newer
  return { prev: posts[i - 1] || null, next: posts[i + 1] || null }
}

export { formatDate }
