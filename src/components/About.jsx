import Reveal from './Reveal'

const specs = [
  { term: 'Location', detail: 'SF Bay Area, California' },
  { term: 'Age', detail: '14 — high-school student' },
  { term: 'Focus', detail: 'Embedded systems, robotics, aerospace GNC' },
  {
    term: 'Range',
    detail: 'Circuit design, PCB layout, firmware, control algorithms',
  },
  { term: 'Currently', detail: 'UltraHawk flight computer + ground station' },
]

export default function About() {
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
                I&apos;m Ahsan Ahmed, a 14-year-old student in the SF Bay Area
                building embedded systems and autonomous robotics — mostly
                where software meets hardware: aerospace, GNC code, and real
                flight hardware.
              </p>
              <p>
                My work spans circuit design and PCB layout through firmware
                and control algorithms. What interests me most is the boundary
                layer: how real-time software, sensors, and actuators come
                together into machines that are stable and predictable in the
                physical world.
              </p>
              <p>
                Everything I build is open source. The log on this site is
                where I write down what worked, what broke, and the numbers
                behind both.
              </p>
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
