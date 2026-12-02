import { useEffect, useRef } from 'react'

// Logistic map bifurcation diagram. Horizontal by nature: the x axis is
// the growth parameter r in [2.4, 4], and each column plots the attractor.
// Rendered once to an offscreen canvas with a blue->red heat gradient,
// then a thin sweep line animates over it.

const R0 = 2.4
const R1 = 4.0
const ITER = 380
const PLOT = 160

const COLD = [77, 163, 255]
const HOT = [255, 76, 64]

function heat(t, alpha) {
  const r = Math.round(COLD[0] + (HOT[0] - COLD[0]) * t)
  const g = Math.round(COLD[1] + (HOT[1] - COLD[1]) * t)
  const b = Math.round(COLD[2] + (HOT[2] - COLD[2]) * t)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export default function Bifurcation() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const base = document.createElement('canvas')

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const bw = Math.round(w * dpr)
      const bh = Math.round(h * dpr)
      base.width = bw
      base.height = bh
      canvas.width = bw
      canvas.height = bh

      const bctx = base.getContext('2d')
      bctx.clearRect(0, 0, bw, bh)

      for (let px = 0; px < bw; px++) {
        const r = R0 + (px / (bw - 1)) * (R1 - R0)
        let x = 0.5
        for (let i = 0; i < ITER; i++) x = r * x * (1 - x)
        bctx.fillStyle = heat(1 - px / (bw - 1), 0.16)
        for (let i = 0; i < PLOT; i++) {
          x = r * x * (1 - x)
          const y = bh - 2 - x * (bh - 4)
          bctx.fillRect(px, y, 1, 1)
        }
      }
    }

    function paint(t) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(base, 0, 0)

      if (reduce) return

      const w = canvas.width
      const h = canvas.height
      const sx = (t * 70) % w
      const g = ctx.createLinearGradient(sx - 48, 0, sx + 1, 0)
      g.addColorStop(0, 'rgba(77, 163, 255, 0)')
      g.addColorStop(1, 'rgba(77, 163, 255, 0.30)')
      ctx.fillStyle = g
      ctx.fillRect(sx - 48, 0, 49, h)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
      ctx.fillRect(sx, 0, 1, h)
    }

    build()
    paint(0)

    const ro = new ResizeObserver(() => {
      build()
      paint(0)
    })
    ro.observe(canvas)

    let raf = 0
    if (!reduce) {
      const start = performance.now()
      const loop = (now) => {
        paint((now - start) / 1000)
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  return (
    <figure className="bif" aria-hidden="true">
      <canvas ref={ref} className="bif-canvas" />
      <figcaption>logistic map · bifurcation · r 2.4 → 4</figcaption>
    </figure>
  )
}
