#!/usr/bin/env node
// Validates the built dist/ output: every public route has prerendered HTML
// with complete unique metadata, internal links resolve, sitemap matches
// routes, and no indexable page is missing structured data or canonical URLs.
import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve('dist')
const errors = []

function fail(msg) {
  errors.push(msg)
}

function readFile(p) {
  try {
    return fs.readFileSync(p, 'utf8')
  } catch {
    return null
  }
}

if (!fs.existsSync(dist)) {
  console.error('dist/ does not exist; run npm run build first')
  process.exit(1)
}

const sitemap = readFile(path.join(dist, 'sitemap.xml')) || ''
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
if (locs.length < 20) fail(`sitemap has only ${locs.length} URLs`)
if (locs.some((u) => u.includes('#'))) fail('sitemap contains hash URL')

const robots = readFile(path.join(dist, 'robots.txt')) || ''
if (!robots.includes('Sitemap: https://ahsan.foo/sitemap.xml')) {
  fail('robots.txt missing sitemap directive')
}

for (const required of ['CNAME', '404.html', 'og-image.png', 'sitemap.xml', 'rss.xml', 'llms.txt', 'robots.txt', 'manifest.webmanifest']) {
  if (!fs.existsSync(path.join(dist, required))) fail(`missing dist/${required}`)
}
if (readFile(path.join(dist, 'CNAME')).trim() !== 'ahsan.foo') fail('CNAME is not ahsan.foo')

function urlToFile(urlPath) {
  const clean = urlPath.split('?')[0].split('#')[0]
  if (clean === '/') return path.join(dist, 'index.html')
  const noSlash = clean.replace(/^\//, '')
  const direct = path.join(dist, noSlash)
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct
  const dirIndex = path.join(dist, noSlash, 'index.html')
  if (fs.existsSync(dirIndex)) return dirIndex
  return null
}

const checkedPages = []

for (const loc of locs) {
  if (!loc.startsWith('https://ahsan.foo/')) {
    fail(`sitemap URL not on canonical origin: ${loc}`)
    continue
  }
  const urlPath = loc.slice('https://ahsan.foo'.length)
  const file = urlToFile(urlPath)
  if (!file) {
    fail(`sitemap URL has no built page: ${loc}`)
    continue
  }
  const html = readFile(file)
  checkedPages.push(file)

  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1]?.trim()
  if (!title || title.length < 10) fail(`${file}: missing/short title`)

  const desc = /<meta name="description" content="([^"]+)"/.exec(html)?.[1]?.trim()
  if (!desc || desc.length < 40) fail(`${file}: missing/short meta description`)

  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1]
  if (canonical !== loc) fail(`${file}: canonical ${canonical || '(missing)'} != ${loc}`)

  if (!html.includes('property="og:title"')) fail(`${file}: missing og:title`)
  const ogImage = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1]
  if (!ogImage || !ogImage.startsWith('https://ahsan.foo/')) {
    fail(`${file}: missing/incorrect og:image`)
  }
  if (!html.includes('name="twitter:card"')) fail(`${file}: missing twitter card`)
  if (!html.includes('application/ld+json')) fail(`${file}: missing JSON-LD`)
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) fail(`${file}: sitemap page is noindex`)

  const h1s = [...html.matchAll(/<h1[\s>]/g)]
  if (h1s.length !== 1) fail(`${file}: expected 1 <h1>, found ${h1s.length}`)

  // Internal link and asset resolution
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const ref = m[1]
    if (
      !ref ||
      ref.startsWith('#') ||
      ref.startsWith('//') ||
      /^(https?:|mailto:|tel:|data:|javascript:)/.test(ref)
    ) {
      continue
    }
    if (ref.startsWith('/')) {
      if (!urlToFile(ref)) fail(`${file}: broken internal link ${ref}`)
    }
  }
}

const notFound = readFile(path.join(dist, '404.html')) || ''
if (!/noindex/.test(notFound)) fail('404.html is missing noindex robots meta')

// Title uniqueness across prerendered pages.
const titles = new Map()
for (const file of checkedPages) {
  const html = readFile(file)
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1]
  if (!title) continue
  if (titles.has(title)) fail(`duplicate title "${title}" in ${titles.get(title)} and ${file}`)
  titles.set(title, file)
}

// Ensure optimized assets replaced legacy large formats in referenced content.
for (const file of checkedPages) {
  const html = readFile(file)
  if (/(?:src|href)="[^"]*\.(?:jpg|jpeg|png|gif)"/.test(html)) {
    // og-image/apple-touch/favicon are metadata, not page content; catch any
    // remaining legacy content image references as a warning-level failure.
    const matches = [...html.matchAll(/(?:src|href)="([^"]*\.(?:jpg|jpeg|png|gif))"/g)]
      .map((m) => m[1])
      .filter(
        (u) =>
          !/^https?:/.test(u) &&
          !u.includes('og-image') &&
          !u.includes('apple-touch'),
      )
    if (matches.length) fail(`${file}: unoptimized content image(s): ${matches.join(', ')}`)
  }
}

if (errors.length) {
  console.error(`SEO check failed with ${errors.length} issue(s):`)
  for (const e of errors) console.error(` - ${e}`)
  process.exit(1)
}

console.log(`SEO check passed: ${checkedPages.length} pages, ${locs.length} sitemap URLs, no broken links`)
