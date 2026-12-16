// direction: dark tool (existing site tokens, monochrome)
// who:     a visitor scanning the projects once, phone or laptop
// job:     flip through real screenshots and judge whether the builds are real
// surface: reading page section, one board at a time
// limits:  static GitHub Pages, existing tokens only; auto-rotates every
//           2.5s, pausing on hover, focus, offscreen, and reduced motion

import { useCallback, useEffect, useRef, useState } from 'react'
import { showcase } from '../data/showcase'

export default function ShotCarousel() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(true)
  const [reduceMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const touchX = useRef(null)
  const figureRef = useRef(null)
  const total = showcase.length
  const slide = showcase[index]

  const goTo = useCallback(
    (next) => setIndex(((next % total) + total) % total),
    [total],
  )
  // Functional updates so rapid presses in one tick still advance each time.
  const prev = useCallback(
    () => setIndex((i) => (((i - 1) % total) + total) % total),
    [total],
  )
  const next = useCallback(
    () => setIndex((i) => (i + 1) % total),
    [total],
  )

  // Preload the neighbouring shots so flipping never flashes a blank frame.
  useEffect(() => {
    for (const offset of [1, -1]) {
      const src = showcase[(((index + offset) % total) + total) % total].image
      const img = new Image()
      img.src = src
    }
  }, [index, total])

  // Auto-rotate every 2.5s. Pauses while hovered or focused, while the
  // carousel is offscreen, while the tab is hidden, and for reduced motion.
  useEffect(() => {
    const el = figureRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.25 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (paused || reduceMotion || !inView) return
    const id = setInterval(() => {
      if (!document.hidden) next()
    }, 2500)
    return () => clearInterval(id)
  }, [paused, reduceMotion, inView, index, next])

  function onKeyDown(e) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      prev()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      next()
    } else if (e.key === 'Home') {
      e.preventDefault()
      goTo(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      goTo(total - 1)
    }
  }

  function onTouchStart(e) {
    setPaused(true)
    touchX.current = e.touches[0].clientX
  }

  function onTouchEnd(e) {
    if (touchX.current === null) return
    const delta = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    setPaused(false)
    if (delta <= -40) next()
    else if (delta >= 40) prev()
  }

  return (
    <div className="shot-wrap">
      <div className="shot-head">
        <h3 className="shot-heading">Screenshots</h3>
        <span className="section-note">{total} shots · rotates every 2.5s</span>
      </div>

      <figure
        ref={figureRef}
        className="shot-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="Project screenshots"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false)
        }}
      >
        <div
          className="shot-viewport"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <img
            key={slide.image}
            className="shot-img"
            src={slide.image}
            alt={slide.alt}
            draggable={false}
            loading={index === 0 ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : 'auto'}
          />
        </div>

        <figcaption className="shot-bar">
          <div className="shot-meta">
            <a
              className="shot-title"
              href={slide.url}
              target="_blank"
              rel="noreferrer"
            >
              {slide.title} <span aria-hidden="true">↗</span>
            </a>
            <p className="shot-caption">{slide.caption}</p>
          </div>

          <div className="shot-controls">
            <button type="button" className="shot-btn" onClick={prev} aria-label="Previous screenshot">
              ← Prev
            </button>
            <div className="shot-dots" role="group" aria-label="Choose screenshot">
              {showcase.map((s, i) => (
                <button
                  key={s.slug}
                  type="button"
                  className="shot-dot"
                  onClick={() => goTo(i)}
                  aria-label={`Go to screenshot ${i + 1}: ${s.title}`}
                  aria-current={i === index ? 'true' : undefined}
                >
                  <span className="shot-dot-mark" aria-hidden="true" />
                </button>
              ))}
            </div>
            <button type="button" className="shot-btn" onClick={next} aria-label="Next screenshot">
              Next →
            </button>
            <span className="shot-count">
              {index + 1} / {total}
            </span>
          </div>
        </figcaption>
      </figure>

      <p className="shot-live" aria-live="polite">
        Screenshot {index + 1} of {total}: {slide.title}
      </p>
    </div>
  )
}
