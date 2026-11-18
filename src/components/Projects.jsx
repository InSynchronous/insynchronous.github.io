import Reveal from './Reveal'
import { GITHUB_URL } from './ContactModal'

const base = import.meta.env.BASE_URL

const projects = [
  {
    title: 'OrbitalX spacecraft sim',
    subtitle: 'Orbital analysis & real-time rendering',
    description:
      'Spacecraft orbital sim in C++ on bgfx. Simulated Sony sensors and lenses, geostationary viewpoints, ISS and Tiangong orbits.',
    tech: ['C++', 'bgfx', 'OpenGL', 'GLFW', 'Orbital mechanics'],
    url: 'https://github.com/InSynchronous/OrbitalX',
    image: `${base}projects/orbitalx.png`,
    alt: 'OrbitalX simulating a Dragon capsule over Africa from geostationary orbit',
  },
  {
    title: 'UltraHawk flight computer',
    subtitle: 'Autonomous flight & stabilization',
    description:
      'Custom 2-layer STM32-H7 flight computer for an autonomous drone frame. IMU bring-up over SPI, sensor fusion, stabilization loop. All firmware mine.',
    tech: ['C++', 'STM32-H7', 'Sensor fusion', 'PCB'],
    url: 'https://github.com/InSynchronous/UltraHawk',
    image: `${base}projects/ultrahawk.png`,
    alt: 'UltraHawk rev1 flight controller PCB render',
  },
  {
    title: 'UltraHawk ground station',
    subtitle: 'Telemetry & flight planning',
    description:
      'Ground-station software for the UltraHawk airframe: flight planning, stabilization tuning, live telemetry.',
    tech: ['C++', 'Qt', 'Telemetry', 'Cross-platform'],
    url: 'https://github.com/InSynchronous/UltraHawk-Basestation',
    image: `${base}projects/basestation.png`,
    alt: 'Screenshot of the UltraHawk ground station dashboard',
  },
  {
    title: 'VectorX TVC simulation',
    subtitle: 'Guidance, navigation & control',
    description:
      '6DOF rocket sim with two-axis thrust-vector control and rate-limited gimbals. Built to understand the control problem before hardware.',
    tech: ['Python', '6DOF dynamics', 'matplotlib', 'TVC'],
    url: 'https://github.com/InSynchronous/VectorX',
    image: `${base}projects/vectorx.png`,
    alt: 'Matplotlib output from the VectorX flight simulation',
  },
  {
    title: 'Raytracer',
    subtitle: '3D graphics & rendering',
    description:
      'CPU raytracer with global illumination and .OBJ imports. Plain C++, no GPU.',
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
