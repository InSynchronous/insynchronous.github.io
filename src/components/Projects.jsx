import Reveal from './Reveal'
import { GITHUB_URL } from './ContactModal'

const base = import.meta.env.BASE_URL

const projects = [
  {
    title: 'OrbitalX spacecraft sim',
    subtitle: 'Orbital analysis & real-time rendering',
    description:
      'Spacecraft orbital analysis and simulation tech demo in C++ on the bgfx rendering abstraction — simulated Sony sensors and lenses, geostationary viewpoints, and a Dragon capsule where no Dragon has gone before.',
    tech: ['C++', 'bgfx', 'OpenGL', 'GLFW', 'Orbital mechanics'],
    url: 'https://github.com/InSynchronous/OrbitalX',
    image: `${base}projects/orbitalx.png`,
    alt: 'OrbitalX simulating a Dragon capsule over Africa from geostationary orbit',
  },
  {
    title: 'UltraHawk flight computer',
    subtitle: 'Autonomous flight & stabilization',
    description:
      'Autonomous drone frame with a custom 2-layer STM32-H7 flight computer running firmware written from scratch — IMU bring-up, sensor fusion, stabilization loop.',
    tech: ['C++', 'STM32-H7', 'Sensor fusion', 'PCB'],
    url: 'https://github.com/InSynchronous/UltraHawk',
    image: `${base}projects/ultrahawk.png`,
    alt: 'UltraHawk rev1 flight controller PCB render',
  },
  {
    title: 'UltraHawk ground station',
    subtitle: 'Telemetry & flight planning',
    description:
      'Ground-station software for the UltraHawk airframe: flight planning, stabilization tuning, and real-time telemetry — built before the airframe flew so tuning existed from day one.',
    tech: ['C++', 'Qt', 'Telemetry', 'Cross-platform'],
    url: 'https://github.com/InSynchronous/UltraHawk-Basestation',
    image: `${base}projects/basestation.png`,
    alt: 'Screenshot of the UltraHawk ground station dashboard',
  },
  {
    title: 'VectorX TVC simulation',
    subtitle: 'Guidance, navigation & control',
    description:
      '6DOF rocket simulation with two-axis thrust-vector control and rate-limited gimbals, written from scratch to study the control problem before building hardware.',
    tech: ['Python', '6DOF dynamics', 'matplotlib', 'TVC'],
    url: 'https://github.com/InSynchronous/VectorX',
    image: `${base}projects/vectorx.png`,
    alt: 'Matplotlib output from the VectorX flight simulation',
  },
  {
    title: 'Raytracer',
    subtitle: '3D graphics & rendering',
    description:
      'Software raytracer with global illumination and .OBJ import support — an exercise in physically-based light transport and performance-minded C++.',
    tech: ['C++', 'Global illumination', '.OBJ', 'CMake'],
    url: 'https://github.com/InSynchronous/raytracer',
    image: `${base}projects/raytracer.png`,
    alt: 'Stanford horse model rendered by the raytracer',
  },
]

export default function Projects() {
  return (
    <section id="projects" className="section">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="section-index">03</span>
            <h2 className="section-title">Projects</h2>
            <span className="section-rule" aria-hidden="true" />
            <span className="section-note">selected work</span>
          </div>
        </Reveal>

        <div className="project-list">
          {projects.map(
            ({ title, subtitle, description, tech, url, image, alt }, i) => (
              <Reveal key={title} delay={Math.min(i * 0.05, 0.15)}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="project-row"
                >
                  <span className="project-index" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="project-main">
                    <span className="project-title">{title}</span>
                    <span className="project-subtitle">{subtitle}</span>
                    <span className="project-desc">{description}</span>
                    <span className="project-tech">{tech.join(' · ')}</span>
                  </span>
                  <img
                    className="project-thumb"
                    src={image}
                    alt={alt}
                    loading="lazy"
                  />
                  <span className="project-arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              </Reveal>
            ),
          )}
        </div>

        <Reveal>
          <p className="more-link">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              Everything else lives on GitHub →
            </a>
          </p>
        </Reveal>
      </div>
    </section>
  )
}
