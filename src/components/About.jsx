import Reveal from './Reveal'

const BOARDS_URL = 'https://github.com/InSynchronous/UltraHawk'

const specs = [
  { term: 'Location', detail: 'SF Bay Area, California' },
  { term: 'Age', detail: '14 — high-school student' },
  { term: 'Focus', detail: 'Embedded systems, robotics, aerospace GNC' },
  {
    term: 'Work',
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
                I&apos;m Ahsan Ahmed, 14, in the SF Bay Area. I build embedded
                systems and autonomous robots: flight computers, drones,
                rocket sims. Mostly the part where software touches hardware.
              </p>
              <p>
                Circuit design, PCB layout, firmware, control loops. I like
                the boundary: sensors in, actuators out, and the math in
                between that keeps it from crashing.
              </p>
              <p>
                Everything&apos;s open source. I write up what worked and
                what broke in the blog.
              </p>
              <figure className="about-photo">
                <a href={BOARDS_URL} target="_blank" rel="noreferrer">
                  <img
                    src={`${import.meta.env.BASE_URL}about/ultrahawk-cad.png`}
                    alt="CAD render of the UltraHawk quadcopter frame"
                    loading="lazy"
                  />
                </a>
                <figcaption>
                  <span>UltraHawk frame — CAD</span>
                  <span aria-hidden="true">↗</span>
                </figcaption>
              </figure>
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
