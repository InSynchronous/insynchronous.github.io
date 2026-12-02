import { useEffect, useRef } from 'react'

// Rule 30 cellular automaton. Wide by nature: one row per generation,
// scrolling downward as new rows evolve. Seeded with a few cells so the
// classic chaotic weave forms immediately.
export default function Rule30() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let cols = 0
    let rows = 0
    let state = null
    let img = null
    let timer = 0

    function init() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      cols = Math.round(w * dpr)
      rows = Math.round(h * dpr)
      canvas.width = cols
      canvas.height = rows
      img = ctx.createImageData(cols, rows)
      for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255

      state = new Uint8Array(cols)
      state[cols >> 1] = 1
      state[(cols >> 1) + Math.floor(cols * 0.12)] = 1

      // pre-fill the strip so it never appears empty
      for (let r = 0; r < rows; r++) stepRow()
      ctx.putImageData(img, 0, 0)
    }

    function stepRow() {
      const next = new Uint8Array(cols)
      for (let x = 0; x < cols; x++) {
        const l = state[(x - 1 + cols) % cols]
        const c = state[x]
        const r = state[(x + 1) % cols]
        next[x] = l ^ (c | r)
      }
      state = next

      // shift existing image up one row, paint the new row at the bottom
      img.data.copyWithin(0, cols * 4)
      const rowStart = (rows - 1) * cols * 4
      for (let x = 0; x < cols; x++) {
        const v = state[x] ? 235 : 0
        const o = rowStart + x * 4
        img.data[o] = v
        img.data[o + 1] = v
        img.data[o + 2] = v
      }
    }

    function tick() {
      stepRow()
      ctx.putImageData(img, 0, 0)
    }

    init()
    if (!reduce) {
      timer = setInterval(tick, 40)
    }

    const ro = new ResizeObserver(() => {
      init()
    })
    ro.observe(canvas)

    return () => {
      clearInterval(timer)
      ro.disconnect()
    }
  }, [])

  return (
    <figure className="rule30" aria-hidden="true">
      <canvas ref={ref} className="rule30-canvas" />
      <figcaption>rule 30 · elementary cellular automaton</figcaption>
    </figure>
  )
}
