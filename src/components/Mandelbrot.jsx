import { useEffect, useRef } from 'react'

// Mandelbrot slice — Seahorse Valley. Computed per pixel with smooth
// escape-time coloring (blue field, red filaments, dark interior).
// Wide-native: the view window is 3:1 so nothing gets squashed.

const X0 = -0.76
const X1 = -0.74
const Y0 = 0.096
const Y1 = 0.1027
const MAX_ITER = 170

const COLD = [50, 120, 220]
const HOT = [255, 92, 74]

export default function Mandelbrot() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const bw = Math.round(w * dpr)
      const bh = Math.round(h * dpr)
      canvas.width = bw
      canvas.height = bh
      const img = ctx.createImageData(bw, bh)
      const data = img.data

      for (let py = 0; py < bh; py++) {
        const cIm = Y0 + (py / (bh - 1)) * (Y1 - Y0)
        for (let px = 0; px < bw; px++) {
          const cRe = X0 + (px / (bw - 1)) * (X1 - X0)
          let zr = 0
          let zi = 0
          let i = 0
          while (zr * zr + zi * zi <= 4 && i < MAX_ITER) {
            const tr = zr * zr - zi * zi + cRe
            zi = 2 * zr * zi + cIm
            zr = tr
            i++
          }

          const o = (py * bw + px) * 4
          if (i >= MAX_ITER) {
            // interior: near-black with a hint of blue
            data[o] = 6
            data[o + 1] = 8
            data[o + 2] = 12
          } else {
            const mag = Math.sqrt(zr * zr + zi * zi)
            const smooth = i + 1 - Math.log(Math.log(mag)) / Math.LN2
            let t = Math.max(0, Math.min(1, smooth / MAX_ITER))
            t = Math.pow(t, 0.6)
            // break banding with a deterministic per-pixel nudge
            t = Math.min(1, Math.max(0, t + ((px * 7 + py * 13) % 11) * 0.003))
            data[o] = Math.round(COLD[0] + (HOT[0] - COLD[0]) * t)
            data[o + 1] = Math.round(COLD[1] + (HOT[1] - COLD[1]) * t)
            data[o + 2] = Math.round(COLD[2] + (HOT[2] - COLD[2]) * t)
          }
          data[o + 3] = 255
        }
      }
      ctx.putImageData(img, 0, 0)
    }

    build()
    const ro = new ResizeObserver(() => build())
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [])

  return (
    <figure className="mandel" aria-hidden="true">
      <canvas ref={ref} className="mandel-canvas" />
      <figcaption>mandelbrot · c −0.75 + 0.10i</figcaption>
    </figure>
  )
}
