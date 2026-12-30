import { SITE_URL, getImageDimensions } from './metadata'

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function renderHead(meta, options = {}) {
  const image = getImageDimensions(meta.image)
  const verification = []
  if (options.googleSiteVerification) {
    verification.push(
      `<meta name="google-site-verification" content="${escapeHtml(options.googleSiteVerification)}" />`,
    )
  }
  if (options.bingSiteVerification) {
    verification.push(
      `<meta name="msvalidate.01" content="${escapeHtml(options.bingSiteVerification)}" />`,
    )
  }

  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="author" content="Ahsan Ahmed" />`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    ...(meta.canonical ? [`<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`] : []),
    `<meta property="og:site_name" content="Ahsan Ahmed" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:type" content="${meta.type || 'website'}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    `<meta property="og:image:width" content="${image.width}" />`,
    `<meta property="og:image:height" content="${image.height}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt || meta.title)}" />`,
    ...(meta.canonical ? [`<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
    ...(meta.article
      ? [
          `<meta property="article:published_time" content="${escapeHtml(meta.article.publishedTime)}" />`,
          `<meta property="article:author" content="${escapeHtml(meta.article.author)}" />`,
        ]
      : []),
    ...verification,
    ...(meta.jsonLd.length
      ? [
          `<script type="application/ld+json" id="seo-jsonld">${JSON.stringify(
            meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd,
          ).replace(/</g, '\\u003c')}</script>`,
        ]
      : []),
  ]
  return tags.join('\n    ')
}

export function generateSitemap(paths, posts, extraPages = []) {
  const latestPostDate = posts
    .filter((p) => !p.draft && p.date)
    .map((p) => p.date)
    .sort()
    .at(-1) || ''
  const urls = []
  for (const item of paths) {
    if (typeof item === 'string') {
      const clean = item === '/' ? '/' : item.endsWith('/') ? item : `${item}/`
      let lastmod = ''
      if (clean === '/blog/') {
        lastmod = latestPostDate
      } else {
        const blogMatch = /^\/blog\/([^/]+)\/$/.exec(clean)
        if (blogMatch) {
          const post = posts.find((p) => p.slug === blogMatch[1])
          if (post) lastmod = post.date
        }
      }
      urls.push(
        `  <url>\n    <loc>${escapeHtml(`${SITE_URL}${clean === '/' ? '/' : clean}`)}</loc>${
          lastmod ? `\n    <lastmod>${escapeHtml(lastmod)}</lastmod>` : ''
        }\n  </url>`,
      )
    }
  }
  for (const page of extraPages) {
    urls.push(
      `  <url>\n    <loc>${escapeHtml(`${SITE_URL}${page.path}`)}</loc>${
        page.lastmod ? `\n    <lastmod>${escapeHtml(page.lastmod)}</lastmod>` : ''
      }\n  </url>`,
    )
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

export function generateRss(posts) {
  const published = posts.filter((p) => !p.draft)
  const items = published
    .map((p) => {
      const url = `${SITE_URL}/blog/${p.slug}/`
      const pubDate = new Date(`${p.date}T12:00:00Z`).toUTCString()
      const categories = (p.tags || [])
        .map((t) => `      <category>${escapeHtml(t)}</category>`)
        .join('\n')
      return [
        '    <item>',
        `      <title>${escapeHtml(p.title)}</title>`,
        `      <link>${escapeHtml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeHtml(url)}</guid>`,
        `      <pubDate>${escapeHtml(pubDate)}</pubDate>`,
        `      <description>${escapeHtml(p.summary)}</description>`,
        categories,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n')

  const latest = published[0]?.date
    ? new Date(`${published[0].date}T12:00:00Z`).toUTCString()
    : new Date().toUTCString()

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Ahsan Ahmed | Blog</title>
    <link>${SITE_URL}/blog/</link>
    <description>Writing on AI, C++, graphics programming, native desktop apps, and homelabbing by Ahsan Ahmed (InSynchronous).</description>
    <language>en-us</language>
    <lastBuildDate>${escapeHtml(latest)}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`
}
