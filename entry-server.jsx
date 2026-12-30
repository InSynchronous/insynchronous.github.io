import { renderHead } from './src/seo/head'
import { getRouteMeta } from './src/seo/metadata'
import App from './src/App'
import { StaticRouter } from 'react-router-dom'
import { Writable } from 'node:stream'
import { Buffer } from 'node:buffer'
import { createElement } from 'react'

// Renders one route to HTML and waits for every lazy/Suspense boundary.
export async function render(url) {
  const meta = getRouteMeta(url)
  const { renderToPipeableStream } = await import('react-dom/server')

  const entity = await new Promise((resolve, reject) => {
    let settled = false
    const chunks = []
    const stream = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(Buffer.from(chunk))
        cb()
      },
    })
    stream.on('finish', () => {
      if (settled) return
      settled = true
      resolve(Buffer.concat(chunks).toString('utf8'))
    })
    stream.on('error', (err) => {
      if (settled) return
      settled = true
      reject(err)
    })
    const { pipe, abort } = renderToPipeableStream(
      createElement(StaticRouter, { location: url }, createElement(App)),
      {
        onAllReady() {
          pipe(stream)
        },
        onShellError(err) {
          if (settled) return
          settled = true
          reject(err)
        },
        onError(err) {
          console.error(`SSR render error for ${url}:`, err)
          setTimeout(() => abort(), 10000)
        },
      },
    )
  })

  return { html: entity, head: renderHead(meta) }
}

export { getRouteMeta, getPrerenderPaths, getSecretPaths, getStaticAppPages, isKnownPath } from './src/seo/metadata'
export { renderHead, generateSitemap, generateRss } from './src/seo/head'
export { posts } from './src/blog/posts'
