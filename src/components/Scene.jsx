import { useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'

const ACCENT = '#4da3ff'
const X_MIN = -7
const X_MAX = 7
const POINTS = 240

// Deterministic PRNG so the dust field is identical on every render.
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

function waveY(x, f1, a1, p1, f2, a2, p2) {
  return Math.sin(x * f1 + p1) * a1 + Math.sin(x * f2 + p2) * a2
}

// Static waveform ribbon. Shape is baked once; all motion comes from
// group transforms, so nothing is rewritten per frame.
function Trace({ y0, z, f1, a1, p1, f2, a2, p2, color, opacity }) {
  const geo = useMemo(() => {
    const arr = new Float32Array(POINTS * 3)
    for (let i = 0; i < POINTS; i++) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / (POINTS - 1)
      arr[i * 3] = x
      arr[i * 3 + 1] = waveY(x, f1, a1, p1, f2, a2, p2)
      arr[i * 3 + 2] = 0
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(arr, 3))
    return g
  }, [f1, a1, p1, f2, a2, p2])

  return (
    <mesh position={[0, y0, z]}>
      <line geometry={geo}>
        <lineBasicMaterial color={color} transparent opacity={opacity} />
      </line>
    </mesh>
  )
}

// Oscilloscope field: layered static waveforms in a slowly turning,
// gently bobbing group, with a sweep line + glowing dot riding the
// hero trace. Reads as an instrument, not a screensaver.
function Scope() {
  const field = useRef(null)
  const bob = useRef(null)
  const sweep = useRef(null)
  const dot = useRef(null)
  const dust = useRef(null)
  const reduce = useReducedMotion()

  const heroWave = { f1: 0.7, a1: 0.42, p1: 0.4, f2: 1.9, a2: 0.14, p2: 2.1 }

  const dustGeo = useMemo(() => {
    const rand = mulberry32(1337)
    const N = 260
    const arr = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      arr[i * 3] = -8 + rand() * 16
      arr[i * 3 + 1] = -3 + rand() * 7
      arr[i * 3 + 2] = -6 + rand() * 8
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(arr, 3))
    return g
  }, [])

  useFrame(({ clock, pointer }) => {
    if (reduce) return
    const t = clock.getElapsedTime()
    if (field.current) {
      field.current.rotation.y = -0.18 + Math.sin(t * 0.1) * 0.06 + pointer.x * 0.1
      field.current.rotation.x = pointer.y * 0.06
    }
    if (bob.current) bob.current.position.y = Math.sin(t * 0.5) * 0.18
    const sx = X_MIN + ((t * 1.6) % (X_MAX - X_MIN))
    if (sweep.current) sweep.current.position.x = sx
    if (dot.current) {
      dot.current.position.x = sx
      dot.current.position.y = waveY(sx, heroWave.f1, heroWave.a1, heroWave.p1, heroWave.f2, heroWave.a2, heroWave.p2)
    }
    if (dust.current) dust.current.rotation.y = t * 0.015
  })

  return (
    <group position={[2.2, 0.2, -2.5]}>
      <group ref={field} rotation={[0, -0.18, 0]}>
        <group ref={bob}>
          <Trace y0={1.5} z={-1.6} f1={1.1} a1={0.3} p1={1.2} f2={2.7} a2={0.1} p2={0.3} color="#ffffff" opacity={0.28} />
          <Trace y0={0.7} z={-0.8} f1={0.8} a1={0.38} p1={2.6} f2={2.1} a2={0.12} p2={5.1} color="#ffffff" opacity={0.4} />
          <Trace
            y0={-0.2} z={0}
            f1={heroWave.f1} a1={heroWave.a1} p1={heroWave.p1}
            f2={heroWave.f2} a2={heroWave.a2} p2={heroWave.p2}
            color={ACCENT} opacity={0.9}
          />
          <Trace y0={-1.1} z={-0.6} f1={1.4} a1={0.26} p1={4.4} f2={3.1} a2={0.08} p2={2.9} color="#ffffff" opacity={0.3} />
          {/* sweep line + dot ride the hero trace */}
          <mesh ref={sweep} position={[X_MIN, -0.2, 0]}>
            <boxGeometry args={[0.02, 3.4, 0.02]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.35} />
          </mesh>
          <mesh
            ref={dot}
            position={[
              X_MIN,
              waveY(X_MIN, heroWave.f1, heroWave.a1, heroWave.p1, heroWave.f2, heroWave.a2, heroWave.p2),
              0,
            ]}
          >
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshBasicMaterial color={ACCENT} />
          </mesh>
        </group>
        <gridHelper args={[36, 36, '#232323', '#151515']} position={[0, -2.6, 0]} />
      </group>
      <points ref={dust} geometry={dustGeo}>
        <pointsMaterial size={0.035} color="#ffffff" transparent opacity={0.45} sizeAttenuation />
      </points>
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
        <Scope />
      </Canvas>
    </div>
  )
}
