import { Link } from 'react-router-dom'
import Reveal from './Reveal'

const specs = [
  {
    term: 'Focus',
    detail: 'Aerospace, Simulation, Robotics, Graphics Programming, Circuit design',
  },
  { term: 'Base', detail: 'SF Bay Area' },
  { term: 'Handle', detail: 'InSynchronous (GitHub)' },
]

export default function About() {
  return (
    <section id="about" className="section">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="section-index">02</span>
            <h2 className="section-title">About</h2>
            <span className="section-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="about-grid">
          <Reveal delay={0.08}>
            <div className="prose">
              <p>
                I&apos;m Ahsan Ahmed. I&apos;m 14 and live in the SF Bay Area.
                I build flight computers, the firmware and control loops that
                run on them, and graphics and simulation code.
              </p>
              <p>
                Right now I&apos;m working on an orbital simulation with
                satellite paths, maneuvers, and rendered camera views. I&apos;ve
                also built a 2-layer STM32-H7 flight computer for an autonomous
                drone and its ground station, handling circuit design, PCB
                layout, firmware, SPI IMU bring-up, sensor fusion, and the
                stabilization loop.
              </p>
              <p>
                Everything is on GitHub. I also write heavily in my{' '}
                <Link to="/blog/">blog</Link> for fun.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.14}>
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
