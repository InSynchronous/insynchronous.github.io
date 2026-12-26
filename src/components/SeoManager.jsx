import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getRouteMeta, getImageDimensions } from '../seo/metadata'
import { trackPageview } from '../analytics'

function setMeta(selector, attrs) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    document.head.appendChild(el)
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export default function SeoManager() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (typeof document === 'undefined') return
    trackPageview(pathname)
    const meta = getRouteMeta(pathname)
    const fullTitle = meta.title
    const image = getImageDimensions(meta.image)
    document.title = fullTitle

    setMeta('meta[name="description"]', { name: 'description', content: meta.description })
    setMeta('meta[name="robots"]', {
      name: 'robots',
      content: meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large',
    })
    setMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle })
    setMeta('meta[property="og:description"]', { property: 'og:description', content: meta.description })
    setMeta('meta[property="og:type"]', { property: 'og:type', content: meta.type })
    setMeta('meta[property="og:image"]', { property: 'og:image', content: meta.image })
    setMeta('meta[property="og:image:width"]', {
      property: 'og:image:width',
      content: String(image.width),
    })
    setMeta('meta[property="og:image:height"]', {
      property: 'og:image:height',
      content: String(image.height),
    })
    setMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: meta.imageAlt || fullTitle })
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle })
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: meta.description })
    setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: meta.image })

    if (meta.canonical) {
      setMeta('meta[property="og:url"]', { property: 'og:url', content: meta.canonical })
      setLink('canonical', meta.canonical)
    } else {
      document.head.querySelector('meta[property="og:url"]')?.remove()
      document.head.querySelector('link[rel="canonical"]')?.remove()
    }

    if (meta.article) {
      setMeta('meta[property="article:published_time"]', {
        property: 'article:published_time',
        content: meta.article.publishedTime,
      })
      setMeta('meta[property="article:author"]', { property: 'article:author', content: meta.article.author })
    } else {
      document.head.querySelector('meta[property="article:published_time"]')?.remove()
      document.head.querySelector('meta[property="article:author"]')?.remove()
    }

    let script = document.getElementById('seo-jsonld')
    if (meta.jsonLd.length > 0) {
      if (!script) {
        script = document.createElement('script')
        script.type = 'application/ld+json'
        script.id = 'seo-jsonld'
        document.head.appendChild(script)
      }
      script.textContent = JSON.stringify(meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd)
    } else {
      script?.remove()
    }
  }, [pathname])

  return null
}
