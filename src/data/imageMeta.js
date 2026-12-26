import sizes from './imageSizes.json'

export function getImageMeta(src) {
  if (!src) return {}
  const path = src.replace(/^https?:\/\/[^/]+/, '').replace(/^\/+/, '/')
  const normalized = path.startsWith('/') ? path : `/${path}`
  const entry = sizes[normalized]
  return entry ? { width: entry.width, height: entry.height } : {}
}
