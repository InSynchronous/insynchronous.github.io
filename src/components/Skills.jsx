import { Link } from 'react-router-dom'
import { toolkit } from '../data/projects'

function ToolkitItems({ duplicate = false }) {
  return toolkit.map(({ name, tag }) => (
    <Link
      key={name}
      className="toolkit-item"
      to={`/projects/?stack=${encodeURIComponent(name)}`}
      title={tag}
      tabIndex={duplicate ? -1 : undefined}
    >
      {name}
    </Link>
  ))
}

export default function Skills() {
  return (
    <section id="skills" className="toolkit-strip" aria-label="Toolkit">
      <div className="wrap toolkit-inner">
        <span className="toolkit-label">
          <span className="section-index">01</span>
          Toolkit
        </span>
        <div className="toolkit-marquee">
          <div className="toolkit-track">
            <div className="toolkit-set">
              <ToolkitItems />
            </div>
            <div className="toolkit-set" aria-hidden="true">
              <ToolkitItems duplicate />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
