// Decorative signal-trace strip: a square-wave "channel" with a live dot.
// Sits in the About margin as a quiet instrument detail.
export default function SignalStrip() {
  return (
    <figure className="signal" aria-hidden="true">
      <svg viewBox="0 0 260 52" preserveAspectRatio="none" className="signal-svg">
        {/* baseline */}
        <line x1="0" y1="44" x2="260" y2="44" className="signal-base" />
        {/* ticks */}
        {[20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240].map((x) => (
          <line key={x} x1={x} y1="44" x2={x} y2="48" className="signal-tick" />
        ))}
        {/* waveform */}
        <path
          className="signal-wave"
          d="M0 34 H16 V18 H30 V26 H46 V10 H62 V22 H76 V14 H92 V30 H108 V16 H124 V24 H140 V12 H156 V28 H172 V18 H188 V26 H204 V16 H220 V30 H236 V20 H252"
        />
        <circle cx="252" cy="20" r="3" className="signal-dot" />
      </svg>
      <figcaption className="signal-meta">
        <span>CH1</span>
        <span className="signal-live">live</span>
      </figcaption>
    </figure>
  )
}
