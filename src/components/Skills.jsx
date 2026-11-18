import { useEffect, useRef, useState } from 'react'
import Reveal from './Reveal'

const command = 'ls ~/toolkit'

const skills = [
  { name: 'c/c++', tag: 'systems programming & build toolchains' },
  { name: 'python', tag: 'scripting, data & automation' },
  { name: 'kicad', tag: 'schematic to manufactured PCB' },
  { name: 'onshape', tag: 'parametric CAD assemblies' },
  { name: 'esp32', tag: 'firmware, sensors & motor control' },
  { name: 'verilog', tag: 'RTL & digital logic' },
  { name: 'opengl', tag: 'real-time 3D, shaders & camera simulation' },
  { name: 'bgfx', tag: 'cross-backend rendering — OrbitalX over OpenGL/Vulkan/Metal' },
  { name: 'bambu', tag: 'slicing, printing & tuning' },
  { name: 'picoctf', tag: 'CTFs & reverse engineering' },
]

function Terminal() {
  const ref = useRef(null)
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
          {skills.map(({ name, tag }, i) => (
            <div
              className="terminal-row"
              key={name}
              style={{ '--delay': `${0.1 + i * 0.05}s` }}
            >
              <span className="terminal-perms">-rwxr-xr-x</span>
              <span className="terminal-tool">{name}</span>
              <span className="terminal-tag">{tag}</span>
            </div>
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
            <span className="section-note">what I reach for</span>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <Terminal />
        </Reveal>
      </div>
    </section>
  )
}
