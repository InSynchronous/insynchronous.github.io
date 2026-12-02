import { useEffect, useMemo, useRef } from 'react'

// Lorenz attractor — the butterfly. Laid on its side to read as a wide
// strip, colored as a heatmap from cold blue to hot red along the curve.
function integrate() {
  const points = []
  let x = 0.1
  let y = 0
  let z = 0
  const dt = 0.004
  const sigma = 10
  const rho = 28
  const beta = 8 / 3
  const STEPS = 9000
  const SKIP = 1200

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
      minZ,
      maxZ,
    },
  }
}

// Cold blue -> hot red, matched to the site accent at the cold end.
const COLD = [77, 163, 255]
const HOT = [255, 76, 64]
const BUCKETS = 14

function bucketColor(t, alpha) {
  const r = Math.round(COLD[0] + (HOT[0] - COLD[0]) * t)
  const g = Math.round(COLD[1] + (HOT[1] - COLD[1]) * t)
  const b = Math.round(COLD[2] + (HOT[2] - COLD[2]) * t)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export default function Lorenz() {
  const canvasRef = useRef(null)
  const { points, bounds } = useMemo(() => integrate(), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const N = points.length / 3
    // viewing basis: z -> screen x, x -> screen y, y -> depth
    const aVal = (i) => points[i * 3 + 2] - bounds.cz
    const bVal = (i) => points[i * 3] - bounds.cx
    const dVal = (i) => points[i * 3 + 1] - bounds.cy
    const heat = (i) =>
      (points[i * 3 + 2] - bounds.minZ) / (bounds.maxZ - bounds.minZ || 1)

    function projector(w, h) {
      const sx = w / (bounds.spanZ * 1.18)
      const sy = Math.min(sx * 0.75, h / (bounds.spanX * 1.18))
      return { sx, sy }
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

      const { sx, sy } = projector(w, h)
      const theta = t * 0.22
      const cosT = Math.cos(theta)
      const sinT = Math.sin(theta)
      const pitch = 0.3
      const cosP = Math.cos(pitch)
      const sinP = Math.sin(pitch)

      const coords = new Float32Array(N * 2)
      for (let i = 0; i < N; i++) {
        const a = aVal(i)
        const b = bVal(i)
        const d = dVal(i)
        // spin around screen-vertical axis (mix a, d)
        const ar = a * cosT + d * sinT
        const dr = -a * sinT + d * cosT
        // pitch (mix b, dr)
        const br = b * cosP - dr * sinP
        const d2 = b * sinP + dr * cosP
        const s = 1 / (1 + d2 * 0.006)
        coords[i * 2] = w / 2 + ar * sx * s
        coords[i * 2 + 1] = h / 2 - br * sy * s
      }

      ctx.lineWidth = 0.9
      ctx.lineJoin = 'round'

      // batch segments by heat bucket: one path per color
      const bucketOf = new Uint8Array(N)
      for (let i = 0; i < N; i++) {
        bucketOf[i] = Math.min(BUCKETS - 1, Math.floor(heat(i) * BUCKETS))
      }
      for (let k = 0; k < BUCKETS; k++) {
        ctx.beginPath()
        let drawing = false
        for (let i = 0; i < N - 1; i++) {
          if (bucketOf[i] !== k && bucketOf[i + 1] !== k) {
            drawing = false
            continue
          }
          const x0 = coords[i * 2]
          const y0 = coords[i * 2 + 1]
          const x1 = coords[(i + 1) * 2]
          const y1 = coords[(i + 1) * 2 + 1]
          if (!drawing) {
            ctx.moveTo(x0, y0)
            drawing = true
          }
          ctx.lineTo(x1, y1)
        }
        ctx.strokeStyle = bucketColor(k / (BUCKETS - 1), 0.9)
        ctx.stroke()
      }

      // tracing dot in white, for contrast against the heat colors
      const head = Math.floor((t * 700) % N)
      const hx = coords[head * 2]
      const hy = coords[head * 2 + 1]
      ctx.beginPath()
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
      ctx.shadowColor = 'rgba(255, 255, 255, 0.8)'
      ctx.shadowBlur = 7
      ctx.arc(hx, hy, 2.1, 0, Math.PI * 2)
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
      <figcaption>lorenz attractor — σ 10 · ρ 28 · β 8/3 · heat: z</figcaption>
    </figure>
  )
}
