import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
} from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'

const ACCENT = '#4da3ff'

// Deterministic PRNG — stable layout on every render.
function mulberry32(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function useReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const BOARD_W = 3.4
const BOARD_H = 2.3
const BOARD_T = 0.14
const TOP = BOARD_T / 2 + 0.005
const PIN_X = 0.68

// One trace: pin -> straight run -> 45° bend -> via. Classic fan-out.
function makeTraces() {
  const rand = mulberry32(42)
  const traces = []
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 7; i++) {
      const y = -0.45 + i * 0.15
      const d1 = 0.3 + rand() * 0.55
      const e = 0.2 + rand() * 0.35
      const dir = rand() > 0.5 ? 1 : -1
      const x0 = side * PIN_X
      const x1 = side * (PIN_X + d1)
      const x2 = side * (PIN_X + d1 + e)
      traces.push({
        points: [
          { x: x0, y },
          { x: x1, y },
          { x: x2, y: y + dir * e },
        ],
      })
    }
  }
  return traces
}

function pathPoints(points) {
  const segs = []
  let total = 0
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x
    const dy = points[i + 1].y - points[i].y
    const len = Math.hypot(dx, dy)
    segs.push({ ax: points[i].x, ay: points[i].y, dx, dy, len, start: total })
    total += len
  }
  return { segs, total }
}

// Signal pulse riding a trace: pure mesh transforms in useFrame.
function Pulse({ trace, speed, offset, size = 0.045 }) {
  const ref = useRef(null)
  const path = useMemo(() => pathPoints(trace.points), [trace])
  const reduce = useReducedMotion()

  useFrame(({ clock }) => {
    if (!ref.current) return
    if (reduce) {
      ref.current.visible = false
      return
    }
    const s = (clock.getElapsedTime() * speed + offset * path.total) % path.total
    const seg = path.segs.find((sg) => s >= sg.start && s <= sg.start + sg.len)
    if (!seg) return
    const k = (s - seg.start) / seg.len
    ref.current.position.set(seg.ax + seg.dx * k, seg.ay + seg.dy * k, TOP + 0.01)
  })

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[size, 10, 10]} />
      <meshBasicMaterial color={ACCENT} blending={AdditiveBlending} transparent depthWrite={false} />
    </mesh>
  )
}

function PCB() {
  const led = useRef(null)
  const reduce = useReducedMotion()
  const traces = useMemo(() => makeTraces(), [])

  // All trace segments as one LineSegments — single draw call.
  const traceGeo = useMemo(() => {
    const arr = []
    for (const t of traces) {
      for (let i = 0; i < t.points.length - 1; i++) {
        arr.push(t.points[i].x, t.points[i].y, TOP, t.points[i + 1].x, t.points[i + 1].y, TOP)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(arr), 3))
    return g
  }, [traces])

  // Vias at trace ends + edge-connector pads along the bottom.
  const dotsGeo = useMemo(() => {
    const arr = []
    for (const t of traces) {
      const end = t.points[t.points.length - 1]
      arr.push(end.x, end.y, TOP)
    }
    for (let i = 0; i < 12; i++) {
      arr.push(-1.5 + i * (3 / 11), -BOARD_H / 2 + 0.12, TOP)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(arr), 3))
    return g
  }, [traces])

  // Silkscreen: board outline + inner border.
  const silksGeo = useMemo(() => {
    const w = BOARD_W / 2
    const h = BOARD_H / 2
    const o = 0.07
    const arr = [
      -w, -h, TOP, w, -h, TOP,
      w, -h, TOP, w, h, TOP,
      w, h, TOP, -w, h, TOP,
      -w, h, TOP, -w, -h, TOP,
      -w + o, -h + o, TOP, w - o, -h + o, TOP,
      w - o, -h + o, TOP, w - o, h - o, TOP,
      w - o, h - o, TOP, -w + o, h - o, TOP,
      -w + o, h - o, TOP, -w + o, -h + o, TOP,
    ]
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(arr), 3))
    return g
  }, [])

  useFrame(({ clock }) => {
    if (!led.current) return
    if (reduce) return
    const t = clock.getElapsedTime() % 1.6
    led.current.material.opacity = t < 0.12 ? 1 : t < 0.24 ? 0.3 : 0.15
  })

  const pinYs = [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]

  return (
    <group>
      {/* substrate */}
      <mesh>
        <boxGeometry args={[BOARD_W, BOARD_H, BOARD_T]} />
        <meshBasicMaterial color="#101010" transparent opacity={0.96} />
      </mesh>
      <lineSegments geometry={traceGeo}>
        <lineBasicMaterial color="#e8e8e8" transparent opacity={0.5} />
      </lineSegments>
      <lineSegments geometry={silksGeo}>
        <lineBasicMaterial color={ACCENT} transparent opacity={0.4} />
      </lineSegments>
      <points geometry={dotsGeo}>
        <pointsMaterial
          size={0.05}
          color="#ffffff"
          transparent
          opacity={0.9}
          sizeAttenuation
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* MCU + top bump */}
      <mesh position={[0, 0, BOARD_T / 2 + 0.05]}>
        <boxGeometry args={[1.15, 1.15, 0.1]} />
        <meshBasicMaterial color="#1c1c1c" />
      </mesh>
      <mesh position={[-0.25, 0.25, BOARD_T / 2 + 0.11]}>
        <boxGeometry args={[0.3, 0.3, 0.03]} />
        <meshBasicMaterial color="#262626" />
      </mesh>

      {/* pins, both sides */}
      {[-1, 1].map((side) =>
        pinYs.map((y) => (
          <mesh key={`${side}-${y}`} position={[side * 0.61, y, BOARD_T / 2 + 0.02]}>
            <boxGeometry args={[0.1, 0.05, 0.03]} />
            <meshBasicMaterial color="#3a3a3a" />
          </mesh>
        )),
      )}

      {/* passive components */}
      <mesh position={[1.05, 0.6, BOARD_T / 2 + 0.03]}>
        <boxGeometry args={[0.28, 0.14, 0.06]} />
        <meshBasicMaterial color="#242424" />
      </mesh>
      <mesh position={[1.05, -0.6, BOARD_T / 2 + 0.03]}>
        <boxGeometry args={[0.14, 0.28, 0.06]} />
        <meshBasicMaterial color="#242424" />
      </mesh>
      <mesh position={[-1.05, -0.55, BOARD_T / 2 + 0.03]}>
        <boxGeometry args={[0.22, 0.22, 0.05]} />
        <meshBasicMaterial color="#242424" />
      </mesh>

      {/* mounting holes */}
      {[
        [-BOARD_W / 2 + 0.18, -BOARD_H / 2 + 0.18],
        [BOARD_W / 2 - 0.18, -BOARD_H / 2 + 0.18],
        [BOARD_W / 2 - 0.18, BOARD_H / 2 - 0.18],
        [-BOARD_W / 2 + 0.18, BOARD_H / 2 - 0.18],
      ].map(([x, y]) => (
        <mesh key={`${x}-${y}`} position={[x, y, BOARD_T / 2 + 0.005]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.07, 0.012, 8, 24]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.7} />
        </mesh>
      ))}

      {/* status LED, heartbeat blink */}
      <mesh ref={led} position={[BOARD_W / 2 - 0.35, BOARD_H / 2 - 0.35, BOARD_T / 2 + 0.03]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.15} />
      </mesh>

      {/* signal pulses on the traces */}
      {traces.map((trace, i) => (
        <Pulse key={i} trace={trace} speed={1.1 + (i % 3) * 0.25} offset={(i * 0.37) % 1} />
      ))}
    </group>
  )
}

function Rig() {
  const rig = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ clock, pointer }) => {
    if (reduce || !rig.current) return
    const t = clock.getElapsedTime()
    rig.current.rotation.x = -1.02 + pointer.y * 0.08
    rig.current.rotation.y = Math.sin(t * 0.25) * 0.28 + pointer.x * 0.18
    rig.current.rotation.z = Math.sin(t * 0.17) * 0.05
    rig.current.position.y = 0.15 + Math.sin(t * 0.55) * 0.1
  })

  return (
    <group position={[2.9, 0.2, -1.8]} ref={rig}>
      <PCB />
      <gridHelper args={[30, 30, '#232323', '#141414']} position={[0, -3.2, -1]} />
    </group>
  )
}

export default function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.6, 8], fov: 55 }}
        dpr={[1, 1.25]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Stars radius={70} depth={40} count={2200} factor={3} saturation={0} fade speed={0.4} />
        <Rig />
      </Canvas>
    </div>
  )
}
