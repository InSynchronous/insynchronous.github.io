import { useEffect, useRef } from 'react'

// Fixed background for blog pages: a slowly evolving field of white dots.
// Dot size and opacity follow value noise, and the field drifts down at a
// fraction of the scroll speed for parallax. White only, low contrast near
// the reading column (see .blog-bg mask).
export default function BlogBackground() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let raf = 0

    const hash = (x, y) => {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
      return n - Math.floor(n)
    }

    const noise = (x, y) => {
      const xi = Math.floor(x)
      const yi = Math.floor(y)
      const xf = x - xi
      const yf = y - yi
      const u = xf * xf * (3 - 2 * xf)
      const v = yf * yf * (3 - 2 * yf)
      const a = hash(xi, yi)
      const b = hash(xi + 1, yi)
      const c = hash(xi, yi + 1)
      const d = hash(xi + 1, yi + 1)
      return (
        a * (1 - u) * (1 - v) +
        b * u * (1 - v) +
        c * (1 - u) * v +
        d * u * v
      )
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h)
      const gap = 30
      const drift = window.scrollY * 0.04
      for (let y = -gap; y < h + gap; y += gap) {
        for (let x = -gap; x < w + gap; x += gap) {
          const jx = x + (hash(x * 0.37, y * 0.71) - 0.5) * gap * 0.85
          const jy = y + (hash(y * 0.53, x * 0.29) - 0.5) * gap * 0.85
          const n = noise(jx * 0.011 + t * 0.025, (jy + drift) * 0.011 - t * 0.018)
          const r = 0.4 + Math.pow(n, 1.6) * 3.1
          const alpha = 0.03 + Math.pow(n, 1.4) * 0.32
          ctx.beginPath()
          ctx.arc(jx, jy, r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
          ctx.fill()
        }
      }

      // erase the reading column inside the canvas itself: CSS masks on a
      // fixed canvas proved unreliable, destination-out is not. The erase
      // region is a wide ellipse so text stays clean and dots survive at
      // the edges and top/bottom.
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.scale(1, 0.62)
      const vignette = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.62)
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0.99)')
      vignette.addColorStop(0.7, 'rgba(0, 0, 0, 0.93)')
      vignette.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = vignette
      ctx.fillRect(-w, -h * 2, w * 2, h * 4)
      ctx.restore()
      ctx.globalCompositeOperation = 'source-over'
    }

    resize()
    draw(0)

    let resizeTimer = 0
    if (!reduce) {
      let start = 0
      let lastDraw = 0
      const loop = (now) => {
        if (!start) start = now
        // ~30fps and no work while the tab is hidden.
        if (!document.hidden && now - lastDraw >= 32) {
          lastDraw = now
          draw((now - start) / 1000)
        }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }

    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        resize()
        draw(0)
      }, 150)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <canvas ref={ref} className="blog-bg" aria-hidden="true" />
}
