import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The globe is a lazy chunk that React only requests after the entry bundle
// runs. Preload it from the HTML so it downloads alongside the entry instead
// of waiting for it, which is the difference between a waterfall and a
// parallel start on a cold load.
function preloadGlobeChunk() {
  return {
    name: 'preload-globe-chunk',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const scene = Object.values(ctx.bundle || {}).find(
          (file) => file.type === 'chunk' && file.name === 'Scene',
        )
        if (!scene) return html
        return {
          html,
          tags: [
            {
              tag: 'link',
              attrs: { rel: 'modulepreload', href: `/${scene.fileName}` },
              injectTo: 'head',
            },
          ],
        }
      },
    },
  }
}

// This repo is a GitHub *user* site (insynchronous.github.io), so Pages
// serves it from the domain root. Base must stay '/'.
export default defineConfig({
  plugins: [react(), preloadGlobeChunk()],
  base: '/',
})
