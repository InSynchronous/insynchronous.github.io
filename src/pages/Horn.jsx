import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'

const PI = Math.PI

// V(n) = pi * (1 - 1/n): paint the inside up to x = n.
function volume(n) {
  return PI * (1 - 1 / n)
}

// A(n) = 2*pi * integral(1, n) (1/x) * sqrt(1 + 1/x^4) dx, midpoint rule.
function surface(n) {
  const steps = 600
  const dx = (n - 1) / steps
  let sum = 0
  for (let i = 0; i < steps; i++) {
    const x = 1 + (i + 0.5) * dx
    sum += (1 / x) * Math.sqrt(1 + 1 / Math.pow(x, 4)) * dx
  }
  return 2 * PI * sum
}

export default function Horn() {
  const [n, setN] = useState(6)

  const v = volume(n)
  const a = surface(n)

  // horn silhouette in an SVG viewport, upper profile y = 1/x
  const W = 760
  const H = 240
  const padX = 24
  const top = 26
  const maxR = 92
  const xMin = 1
  const xMax = 60
  const sx = (x) => padX + ((x - xMin) / (xMax - xMin)) * (W - padX * 2)
  const ry = (x) => (maxR * 1) / x
  const conf = (x) => top + maxR - ry(x)
  const lower = (x) => top + maxR + ry(x)

  const points = (() => {
    const N = 220
    const up = []
    const down = []
    for (let i = 0; i <= N; i++) {
      // densify near the mouth where the profile curves hardest
      const t = Math.pow(i / N, 1.6)
      const x = xMin + (xMax - xMin) * t
      up.push([sx(x), conf(x)])
      down.push([sx(x), lower(x)])
    }
    return { up, down }
  })()

  const pathFrom = (pts) =>
    pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

  const cutX = sx(Math.min(n, xMax))
  const mouthX = sx(1)

  return (
    <>
      <Navbar />
      <main id="main" className="page">
        <div className="wrap">
          <Reveal immediate>
            <Link to="/" className="back-link">
              ← Home
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              analytic geometry · calculus
            </p>
            <h1 className="page-title">Gabriel&apos;s horn: finite volume, infinite surface area</h1>
            <p className="page-sub">
              Revolve y = 1/x around the x-axis and you get a horn with finite
              volume and infinite surface area. You could fill it with paint,
              but no amount of paint covers the outside.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="horn-play">
              <svg className="horn-figure" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gabriel's horn silhouette with a paint level">
                {/* paint inside the horn up to the cut */}
                <clipPath id="horn-clip">
                  <path
                    d={`${pathFrom(points.up.filter(([x]) => x <= cutX))} ${pathFrom(
                      points.down
                        .filter(([x]) => x <= cutX)
                        .reverse(),
                    ).replace(/^M/, 'L')} Z`}
                  />
                </clipPath>
                <rect x={0} y={0} width={W} height={H} fill="transparent" />
                <g clipPath="url(#horn-clip)">
                  <rect x={mouthX} y={top} width={Math.max(0, cutX - mouthX)} height={H - top} fill="rgba(255,255,255,0.10)" />
                </g>

                {/* silhouette */}
                <path d={pathFrom(points.up)} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="1.2" />
                <path d={pathFrom(points.down)} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                <ellipse cx={mouthX} cy={top + maxR} rx={9} ry={maxR} fill="none" stroke="rgba(255,255,255,0.6)" />

                {/* cut line */}
                <line x1={cutX} y1={top - 6} x2={cutX} y2={H - 6} stroke="rgba(255,255,255,0.55)" strokeDasharray="3 4" />
                <text
                  x={cutX > W - 110 ? cutX - 8 : cutX + 6}
                  y={top - 12}
                  textAnchor={cutX > W - 110 ? 'end' : 'start'}
                  fill="rgba(255,255,255,0.75)"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  x = {n.toFixed(1)}
                </text>
              </svg>

              <label className="horn-slider">
                <span>cut at x = {n.toFixed(1)}</span>
                <input
                  type="range"
                  min="1.2"
                  max="60"
                  step="0.1"
                  value={n}
                  onChange={(e) => setN(parseFloat(e.target.value))}
                  aria-label="Cut position on the x axis"
                />
              </label>

              <dl className="horn-readout">
                <div>
                  <dt>volume inside</dt>
                  <dd>{v.toFixed(5)}</dd>
                </div>
                <div>
                  <dt>surface area</dt>
                  <dd>{a.toFixed(2)}</dd>
                </div>
                <div>
                  <dt>volume limit</dt>
                  <dd>{PI.toFixed(5)}</dd>
                </div>
                <div>
                  <dt>area limit</dt>
                  <dd>∞</dd>
                </div>
              </dl>

              <p className="horn-note">
                Volume climbs toward π and stops. Surface area never does. The
                horn is the standard counterexample to the intuition that
                enclosing finite volume bounds the boundary.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="prose post-body horn-proof">
              <h2>the integrals</h2>
              <pre className="horn-math">
{`volume  = π ∫₁^∞  1/x² dx            = π
area    = 2π ∫₁^∞ (1/x)√(1 + 1/x⁴) dx  → ∞`}
              </pre>
              <p>
                The volume integral converges by the p-test, p = 2. The area
                integral behaves like ∫ 1/x, which diverges logarithmically.
                Slice the horn off at x = n and the numbers above are exactly
                what you get: a paint fill that closes in on 3.14159, and a
                shell that keeps growing.
              </p>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}
