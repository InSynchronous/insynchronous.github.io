import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Reveal from './Reveal'
import { toolkit } from '../data/projects'

const command = 'ls ~/toolkit'

function Terminal() {
  const ref = useRef(null)
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [typed, setTyped] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.3 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setTyped(command.length)
      return
    }
    const id = setInterval(() => {
      setTyped((n) => {
        if (n >= command.length) {
          clearInterval(id)
          return n
        }
        return n + 1
      })
    }, 45)
    return () => clearInterval(id)
  }, [visible])

  const done = typed >= command.length

  return (
    <div className="terminal" ref={ref}>
      <div className="terminal-bar">
        <span className="terminal-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="terminal-title">ahsan@bench: ~/toolkit</span>
      </div>
      <div className="terminal-body">
        <p className="terminal-line">
          <span className="terminal-prompt">$</span>{' '}
          {command.slice(0, typed)}
          {!done && visible && <span className="terminal-caret" />}
        </p>
        <div className={`terminal-output${done ? ' is-ready' : ''}`}>
          {toolkit.map(({ name, tag }, i) => (
            <button
              type="button"
              className="terminal-row"
              key={name}
              style={{ '--delay': `${0.1 + i * 0.05}s` }}
              onClick={() => navigate(`/projects?stack=${encodeURIComponent(name)}`)}
              title={`Show projects built with ${name}`}
            >
              <span className="terminal-perms">-rwxr-xr-x</span>
              <span className="terminal-tool">{name}</span>
              <span className="terminal-tag">{tag}</span>
            </button>
          ))}
        </div>
        <p className="terminal-line" aria-hidden="true">
          <span className="terminal-prompt">$</span>{' '}
          {done && <span className="terminal-caret" />}
        </p>
      </div>
    </div>
  )
}

export default function Skills() {
  return (
    <section id="skills" className="section">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="section-index">02</span>
            <h2 className="section-title">Toolkit</h2>
            <span className="section-rule" aria-hidden="true" />
            <span className="section-note">what I reach for — click to filter projects</span>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <Terminal />
        </Reveal>
      </div>
    </section>
  )
}
