import { useEffect, useRef } from 'react'

// Gabriel's Horn — the surface of revolution of y = 1/x. Infinite surface
// area, finite volume. Drawn as a shaded 3D trumpet with contour rings,
// an accent rim at the mouth, and a pulse drifting toward the tip.
function withAlpha(hex, alpha) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim())
  if (!m) return `rgba(255, 255, 255, ${alpha})`
  let h = m[1]
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export default function GabrielsHorn() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const css = getComputedStyle(document.documentElement)
    const accent = css.getPropertyValue('--accent').trim() || '#ffffff'

    let w = 0
    let h = 0
    let dpr = 1
    let padL = 0
    let padR = 0
    let cy = 0
    let maxR = 0
    let pxPerX = 0
    const X0 = 1
    const X1 = 14

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      if (!w || !h) return false
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      padL = 30
      padR = 22
      cy = h * 0.52
      maxR = h * 0.33
      pxPerX = (w - padL - padR) / (X1 - X0)
      return true
    }

    const sx = (x) => padL + (x - X0) * pxPerX
    const rpx = (x) => (maxR * 1) / x

    function draw(t) {
      ctx.clearRect(0, 0, w, h)

      const N = 140
      // silhouette
      ctx.beginPath()
      for (let i = 0; i <= N; i++) {
        const x = X0 + ((X1 - X0) * i) / N
        const px = sx(x)
        const py = cy - rpx(x)
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
      }
      for (let i = N; i >= 0; i--) {
        const x = X0 + ((X1 - X0) * i) / N
        ctx.lineTo(sx(x), cy + rpx(x))
      }
      ctx.closePath()

      // vertical shading: lit from above
      const shade = ctx.createLinearGradient(0, cy - maxR, 0, cy + maxR)
      shade.addColorStop(0, 'rgba(238, 241, 245, 0.20)')
      shade.addColorStop(0.42, 'rgba(238, 241, 245, 0.05)')
      shade.addColorStop(0.75, 'rgba(238, 241, 245, 0.015)')
      shade.addColorStop(1, 'rgba(238, 241, 245, 0)')
      ctx.fillStyle = shade
      ctx.fill()

      // fade toward the tip so the horn reads as infinite
      const fade = ctx.createLinearGradient(sx(6), 0, w - padR * 0.4, 0)
      fade.addColorStop(0, 'rgba(10, 10, 10, 0)')
      fade.addColorStop(0.7, 'rgba(10, 10, 10, 0.35)')
      fade.addColorStop(1, 'rgba(10, 10, 10, 0.97)')
      ctx.fillStyle = fade
      ctx.fill()

      // top highlight + bottom edge
      ctx.beginPath()
      for (let i = 0; i <= N; i++) {
        const x = X0 + ((X1 - X0) * i) / N
        const px = sx(x)
        const py = cy - rpx(x)
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
      }
      ctx.strokeStyle = 'rgba(238, 241, 245, 0.8)'
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.beginPath()
      for (let i = 0; i <= N; i++) {
        const x = X0 + ((X1 - X0) * i) / N
        const px = sx(x)
        const py = cy + rpx(x)
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
      }
      ctx.strokeStyle = 'rgba(238, 241, 245, 0.22)'
      ctx.stroke()

      // contour rings along the surface
      ctx.lineWidth = 1
      for (let x = 1.35; x < 12.5; x *= 1.155) {
        const ry = rpx(x)
        const rx = Math.max(1.2, ry * 0.24)
        const a = Math.min(0.3, 0.30 / Math.sqrt(x))
        ctx.beginPath()
        ctx.ellipse(sx(x), cy, rx, ry, 0, 0, Math.PI)
        ctx.strokeStyle = `rgba(238, 241, 245, ${a})`
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(sx(x), cy, rx, ry, 0, Math.PI, Math.PI * 2)
        ctx.strokeStyle = `rgba(238, 241, 245, ${a * 0.35})`
        ctx.stroke()
      }

      // mouth: hollow interior + accent rim at x = 1
      const rimRx = maxR * 0.24
      ctx.beginPath()
      ctx.ellipse(sx(1), cy, rimRx, maxR, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(6, 8, 10, 0.92)'
      ctx.fill()
      ctx.strokeStyle = accent
      ctx.lineWidth = 1.4
      ctx.stroke()

      // traveling pulse ring toward the tip
      if (!reduce) {
        const p = (t * 0.18) % 1
        const x = 1.2 + p * 9
        const ry = rpx(x)
        const fadeA = Math.min(1, (1 - p) * 1.6) * 0.55
        ctx.beginPath()
        ctx.ellipse(sx(x), cy, Math.max(1, ry * 0.24), ry, 0, 0, Math.PI * 2)
        ctx.strokeStyle = accent
        ctx.globalAlpha = fadeA
        ctx.lineWidth = 1.2
        ctx.stroke()
        ctx.globalAlpha = 1
      }

      // vanishing-point glow
      const glowX = w - padR * 0.55
      const glow = ctx.createRadialGradient(glowX, cy, 0, glowX, cy, 26)
      glow.addColorStop(0, accent)
      // glow must be composed via rgba: CSS minifiers rewrite #ffffff to
      // #fff, and naive hex concatenation then produces an invalid color.
      glow.addColorStop(0.25, withAlpha(accent, 0.33))
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.globalAlpha = 0.5
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(glowX, cy, 26, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    if (!resize()) return
    draw(0)
    const ro = new ResizeObserver(() => {
      resize()
      draw(0)
    })

    let raf = 0
    let running = false
    let inView = true
    let hidden = document.hidden
    let loopStart = 0

    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    const start = () => {
      if (reduce || running || !inView || hidden) return
      running = true
      loopStart = performance.now()
      const loop = (now) => {
        if (!running) return
        draw((now - loopStart) / 1000)
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }

    let io = null
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting
          if (inView) start()
          else stop()
        },
        { threshold: 0.05 },
      )
      io.observe(canvas)
    }
    const onVisibility = () => {
      hidden = document.hidden
      if (hidden) stop()
      else start()
    }
    document.addEventListener('visibilitychange', onVisibility)
    start()

    ro.observe(canvas)
    return () => {
      stop()
      io?.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <figure className="horn" aria-hidden="true">
      <canvas ref={ref} className="horn-canvas" />
      <figcaption>gabriel&apos;s horn - the paradox of the limit</figcaption>
    </figure>
  )
}
