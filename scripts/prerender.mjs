#!/usr/bin/env node
// Post-build prerender step. Runs after the client build and SSR build:
//   1. Render every public route with ReactDOMServer + StaticRouter.
//   2. Inject route-specific head tags into the client HTML template.
//   3. Write dist/<route>/index.html for real, indexable URLs.
//   4. Generate sitemap.xml, robots.txt and a noindex 404.html.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const distDir = path.join(root, 'dist')
const templatePath = path.join(distDir, 'index.html')
const serverEntry = path.join(root, 'dist-ssr', 'entry-server.js')

const template = fs.readFileSync(templatePath, 'utf8')
const server = await import(pathToFileURL(serverEntry).href)

// Route-level CSS chunks (e.g. the shared games stylesheet) are code-split by
// Vite for client navigation; also link the chunk in each prerendered HTML so
// a direct load of /chess/ gets the same styling before JS runs.
const manifestPath = path.join(distDir, '.vite', 'manifest.json')
const manifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  : {}
const ROUTE_SOURCES = {
  '/games/': 'src/pages/Games.jsx',
  '/tictactoe/': 'src/pages/TicTacToe.jsx',
  '/connect4/': 'src/pages/Connect4.jsx',
  '/2048/': 'src/pages/Game2048.jsx',
  '/snake/': 'src/pages/Snake.jsx',
  '/chess/': 'src/pages/Chess.jsx',
  '/carrom/': 'src/pages/Carrom.jsx',
  '/soccer/': 'src/pages/Soccer.jsx',
  '/wave/': 'src/pages/Wave.jsx',
  '/tower-defence/': 'src/pages/TowerDefence.jsx',
}
function routeCssLinks(urlPath) {
  const source = ROUTE_SOURCES[urlPath === '/' ? '/' : urlPath.endsWith('/') ? urlPath : `${urlPath}/`]
  const css = manifest[source]?.css || []
  return css.map((href) => `<link rel="stylesheet" crossorigin href="/${href}" />`).join('\n    ')
}

const options = {
  googleSiteVerification: process.env.GOOGLE_SITE_VERIFICATION || '',
  bingSiteVerification: process.env.BING_SITE_VERIFICATION || '',
}

function writeRoute(urlPath, html, filename) {
  const out = path.join(distDir, filename)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, html)
}

function inject(html, body, head) {
  let out = html
  if (/<!--seo-start-->[\s\S]*?<!--seo-end-->/.test(out)) {
    out = out.replace(/<!--seo-start-->[\s\S]*?<!--seo-end-->/, `<!--seo-start-->\n    ${head}\n    <!--seo-end-->`)
  } else if (out.includes('<!--app-head-->')) {
    out = out.replace('<!--app-head-->', head)
  } else {
    out = out.replace(/<head>([\s\S]*?)<\/head>/, (_m, inner) => `<head>${inner}\n    ${head}\n  </head>`)
  }
  if (out.includes('<!--app-html-->')) {
    out = out.replace('<!--app-html-->', body)
  } else {
    out = out.replace(
      /(<div id="root">)[\s\S]*?(<\/div>\s*<\/body>)/,
      (_m, open, close) => `${open}${body}${close}`,
    )
  }
  return out
}

const paths = server.getPrerenderPaths()
const secretPaths = server.getSecretPaths()
let rendered = 0

for (const urlPath of [...paths, ...secretPaths]) {
  const { html, head } = await server.render(urlPath)
  const cssLinks = routeCssLinks(urlPath)
  const fullHead = [server.renderHead(server.getRouteMeta(urlPath), options), cssLinks]
    .filter(Boolean)
    .join('\n    ')
  const page = inject(template, html, fullHead)
  const filename = urlPath === '/' ? 'index.html' : path.join(urlPath.replace(/^\//, ''), 'index.html')
  writeRoute(urlPath, page, filename)
  rendered++
}

// Real 404 document: SPA route resolver renders the NotFound page, but it is
// marked noindex so GitHub Pages' 404 response never gets indexed.
const notFound = await server.render('/__not-found__')
const notFoundMeta = server.getRouteMeta('/__not-found__')
const notFoundPage = inject(template, notFound.html, server.renderHead(notFoundMeta, options))
writeRoute('/404', notFoundPage, '404.html')

// sitemap.xml: prerendered SPA routes + static standalone apps.
const extraPages = server.getStaticAppPages()
const sitemap = server.generateSitemap(paths, server.posts, extraPages)
writeRoute('/sitemap.xml', sitemap, 'sitemap.xml')

const rss = server.generateRss(server.posts)
writeRoute('/rss.xml', rss, 'rss.xml')

const robots = `User-agent: *\nAllow: /\n\nSitemap: ${'https://ahsan.foo'}/sitemap.xml\n`
writeRoute('/robots.txt', robots, 'robots.txt')

console.log(`prerendered ${rendered} routes, wrote 404.html, sitemap.xml, rss.xml, robots.txt`)
