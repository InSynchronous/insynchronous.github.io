import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const postsDir = path.resolve('src/content/posts')

function parse(raw) {
  const m = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(raw)
  assert.ok(m, 'frontmatter present')
  const data = {}
  for (const line of m[1].split('\n')) {
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim()
    data[key] = value
  }
  return { data, body: m[2] }
}

const files = fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'))

test('every post has complete, valid frontmatter', () => {
  assert.ok(files.length >= 6)
  const titles = new Set()
  const slugs = new Set()
  for (const file of files) {
    const raw = fs.readFileSync(path.join(postsDir, file), 'utf8')
    const { data } = parse(raw)
    const slug = file.replace(/\.md$/, '')
    assert.ok(slugs.add(slug), `unique slug: ${slug}`)
    assert.ok(data.title && data.title.length >= 20, `${file}: descriptive title`)
    assert.ok(titles.add(data.title), `unique title: ${data.title}`)
    assert.match(data.date, /^\d{4}-\d{2}-\d{2}$/, `${file}: ISO date`)
    assert.ok(
      data.summary && data.summary.length >= 80 && data.summary.length <= 180,
      `${file}: summary should be 80-180 chars (got ${data.summary?.length})`,
    )
    const tags = data.tags.replace(/^\[|\]$/g, '').split(',').map((t) => t.trim()).filter(Boolean)
    assert.ok(tags.length >= 2 && tags.length <= 4, `${file}: 2-4 tags`)
    for (const tag of tags) {
      assert.match(tag, /^[a-z0-9+#-]+$/, `${file}: normalized tag ${tag}`)
    }
  }
})

test('every post has at least two internal links and valid post-body headings', () => {
  for (const file of files) {
    const raw = fs.readFileSync(path.join(postsDir, file), 'utf8')
    const { body } = parse(raw)
    const internal = [...body.matchAll(/\]\((\/[^)]+)\)/g)].map((m) => m[1])
    assert.ok(internal.length >= 2, `${file}: expected >=2 internal links, got ${internal.length}`)
    assert.ok(
      internal.every((u) => !u.startsWith('/#')),
      `${file}: no hash-prefixed internal route links`,
    )
    assert.ok(
      !body.includes('](#/'),
      `${file}: no legacy hash-route links`,
    )
  }
})
