import { useEffect, useState } from 'react'

// Small live telemetry readout for the About margin. Values drift like a
// flight controller reporting state; static under reduced-motion.
export default function Telemetry() {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setTick((t) => t + 0.5), 900)
    return () => clearInterval(id)
  }, [])

  const alt = 412 + Math.round(Math.sin(tick) * 6)
  const vel = (3.2 + Math.sin(tick * 0.7) * 0.4).toFixed(1)
  const hdg = String((271 + Math.round(Math.cos(tick * 0.5) * 4)) % 360).padStart(3, '0')

  return (
    <figure className="telemetry" aria-hidden="true">
      <div className="telemetry-row">
        <span className="telemetry-key">ALT</span>
        <span className="telemetry-val">{String(alt).padStart(4, '0')} m</span>
      </div>
      <div className="telemetry-row">
        <span className="telemetry-key">VEL</span>
        <span className="telemetry-val">{vel} m/s</span>
      </div>
      <div className="telemetry-row">
        <span className="telemetry-key">HDG</span>
        <span className="telemetry-val">{hdg}°</span>
      </div>
      <div className="telemetry-row telemetry-link">
        <span className="telemetry-key">LINK</span>
        <span className="telemetry-val">
          <span className="telemetry-dot" /> up
        </span>
      </div>
    </figure>
  )
}
