import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const indexHtml = fs.readFileSync('index.html', 'utf8')

test('index.html has SEO markers and app HTML marker', () => {
  assert.ok(indexHtml.includes('<!--seo-start-->'))
  assert.ok(indexHtml.includes('<!--app-html-->'))
  assert.ok(indexHtml.includes('rel="canonical"'))
  assert.ok(indexHtml.includes('property="og:image"'))
})

test('deployment SEO files exist', () => {
  assert.equal(fs.readFileSync('public/CNAME', 'utf8').trim(), 'ahsan.foo')
  assert.ok(fs.existsSync('public/robots.txt'))
  assert.ok(fs.existsSync('public/og-image.png'))
  assert.ok(fs.existsSync('public/manifest.webmanifest'))
})

test('Vite config no longer unconditionally preloads the Scene chunk', () => {
  const vite = fs.readFileSync('vite.config.js', 'utf8')
  assert.ok(!vite.includes('preloadGlobeChunk'))
  assert.ok(!indexHtml.includes('textures/earth-map'))
  assert.ok(!indexHtml.includes('textures/moon'))
})

test('static standalone pages expose canonical metadata and valid links', () => {
  const blackjack = fs.readFileSync('public/blackjack/index.html', 'utf8')
  assert.ok(blackjack.includes('rel="canonical" href="https://ahsan.foo/blackjack/"'))
  assert.ok(!blackjack.includes('href="/games"'))
  assert.ok(blackjack.includes('href="/games/"'))

  const neural = fs.readFileSync('public/neural/index.html', 'utf8')
  assert.ok(neural.includes('rel="canonical" href="https://ahsan.foo/neural/"'))
  assert.ok(neural.includes('MNIST Neural Network | Ahsan Ahmed'))
  assert.ok(!neural.includes('fonts.googleapis.com'))
  assert.ok(neural.includes('defer src="model.js"'))
})
