import { useNavigate } from 'react-router-dom'
import Reveal from './Reveal'
import ErrorBoundary from './ErrorBoundary'
import GabrielsHorn from './GabrielsHorn'

const specs = [
  { term: 'Location', detail: 'SF Bay Area, California' },
  { term: 'Age', detail: '14 — high-school student' },
  { term: 'Focus', detail: 'Embedded systems, robotics, aerospace GNC, agent tooling' },
  {
    term: 'Work',
    detail: 'Circuit design, PCB layout, firmware, control algorithms',
  },
  { term: 'Currently', detail: 'UltraHawk flight computer + ground station' },
]

export default function About() {
  const navigate = useNavigate()

  function openHorn() {
    navigate('/horn')
  }

  return (
    <section id="about" className="section">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="section-index">01</span>
            <h2 className="section-title">About</h2>
            <span className="section-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="about-grid">
          <Reveal delay={0.08}>
            <div className="prose">
              <p>
                I&apos;m Ahsan Ahmed. I&apos;m 14, live in the SF Bay Area, and
                build systems that sense, think, and act: flight computers,
                drones, agent tooling, and graphics engines.
              </p>
              <p>
                I do the whole stack for those: circuit design, PCB layout,
                firmware, control loops. Sensors in, actuators out, and the
                control code that keeps the machine from falling over.
              </p>
              <p>
                Everything is open source. When something works or breaks, I
                write it down in the blog.
              </p>
              <div
                className="horn-secret"
                onClick={openHorn}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openHorn()
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Gabriel's horn"
              >
                <ErrorBoundary>
                  <GabrielsHorn />
                </ErrorBoundary>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.16}>
            <dl className="spec">
              {specs.map(({ term, detail }) => (
                <div className="spec-row" key={term}>
                  <dt>{term}</dt>
                  <dd>{detail}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
