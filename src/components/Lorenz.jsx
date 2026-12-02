import { useEffect, useMemo, useRef } from 'react'

// Lorenz attractor — the butterfly. Integrated once, then drawn on a 2D
// canvas with a slow 3D spin. Small, decorative, no WebGL context cost.
function integrate() {
  const points = []
  let x = 0.1
  let y = 0
  let z = 0
  const dt = 0.004
  const sigma = 10
  const rho = 28
  const beta = 8 / 3
  const STEPS = 22000
  const SKIP = 1500

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity

  for (let i = 0; i < STEPS; i++) {
    const dx = sigma * (y - x)
    const dy = x * (rho - z) - y
    const dz = x * y - beta * z
    x += dx * dt
    y += dy * dt
    z += dz * dt
    if (i >= SKIP) {
      points.push(x, y, z)
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      if (z < minZ) minZ = z
      if (z > maxZ) maxZ = z
    }
  }

  return {
    points: new Float32Array(points),
    bounds: {
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      cz: (minZ + maxZ) / 2,
      spanX: maxX - minX,
      spanY: maxY - minY,
      spanZ: maxZ - minZ,
    },
  }
}

function hexToRgba(hex, alpha) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return `rgba(255,255,255,${alpha})`
  const n = parseInt(m[1], 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export default function Lorenz() {
  const canvasRef = useRef(null)
  const { points, bounds } = useMemo(() => integrate(), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const styles = getComputedStyle(document.documentElement)
    const ink = styles.getPropertyValue('--ink') || '#fafafa'
    const accent = styles.getPropertyValue('--accent') || '#4da3ff'
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const N = points.length / 3
    // viewing basis: x -> screen x, z -> screen y (up), y -> depth
    const worldX = (i) => points[i * 3] - bounds.cx
    const worldY = (i) => points[i * 3 + 2] - bounds.cz
    const worldZ = (i) => points[i * 3 + 1] - bounds.cy

    function project(i, cosT, sinT, cosP, sinP, scale, w, h) {
      const x = worldX(i)
      const y = worldY(i)
      const z = worldZ(i)
      // spin around the screen-vertical axis
      const xr = x * cosT + z * sinT
      const zr = -x * sinT + z * cosT
      // fixed pitch
      const yr = y * cosP - zr * sinP
      const zr2 = y * sinP + zr * cosP
      const s = 1 / (1 + zr2 * 0.007)
      return [w / 2 + xr * scale * s, h / 2 - yr * scale * s]
    }

    function draw(t) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const scale = Math.min(
        w / (bounds.spanX * 1.25),
        h / (bounds.spanY * 1.18),
      )
      const theta = t * 0.22
      const cosT = Math.cos(theta)
      const sinT = Math.sin(theta)
      const pitch = 0.25
      const cosP = Math.cos(pitch)
      const sinP = Math.sin(pitch)

      ctx.beginPath()
      for (let i = 0; i < N; i++) {
        const [px, py] = project(i, cosT, sinT, cosP, sinP, scale, w, h)
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.strokeStyle = hexToRgba(ink, 0.55)
      ctx.lineWidth = 0.9
      ctx.lineJoin = 'round'
      ctx.stroke()

      // tracing dot
      const head = Math.floor((t * 850) % N)
      const [hx, hy] = project(head, cosT, sinT, cosP, sinP, scale, w, h)
      ctx.beginPath()
      ctx.fillStyle = hexToRgba(accent, 0.95)
      ctx.shadowColor = hexToRgba(accent, 0.9)
      ctx.shadowBlur = 8
      ctx.arc(hx, hy, 2.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }

    draw(0)
    if (reduce) return

    let raf = 0
    const start = performance.now()
    const loop = (now) => {
      draw((now - start) / 1000)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [points, bounds])

  return (
    <figure className="lorenz" aria-hidden="true">
      <canvas ref={canvasRef} className="lorenz-canvas" />
      <figcaption>lorenz attractor — σ 10 · ρ 28 · β 8/3</figcaption>
    </figure>
  )
}
