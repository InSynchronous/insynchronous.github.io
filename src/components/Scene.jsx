import { useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry } from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'

const ACCENT = '#4da3ff'

// Deterministic PRNG — stable particle layout on every render.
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

// Torus knot: p=2,q=3 gives the classic cinquefoil — the same family of
// math your knot graphs live in, but as full 3D geometry.
const KNOT = { p: 2, q: 3, radius: 2.1, tube: 0.75, segs: 220, rings: 28 }

function KnotCore() {
  return (
    <>
      {/* solid outer knot in wireframe */}
      <mesh>
        <torusKnotGeometry
          args={[
            KNOT.radius,
            KNOT.tube,
            KNOT.segs,
            KNOT.rings,
            KNOT.p,
            KNOT.q,
          ]}
        />
        <meshBasicMaterial color="#e8e8e8" wireframe transparent opacity={0.38} />
      </mesh>
      {/* inner accent knot, scaled down and counter-rotating */}
      <mesh scale={0.62}>
        <torusKnotGeometry
          args={[KNOT.radius, KNOT.tube, KNOT.segs, KNOT.rings, KNOT.p, KNOT.q]}
        />
        <meshBasicMaterial color={ACCENT} wireframe transparent opacity={0.55} />
      </mesh>
    </>
  )
}

// Vias: glow dots pinned along the outer knot's center curve.
function Vias() {
  const geo = useMemo(() => {
    const { p, q, radius } = KNOT
    const N = 150
    const arr = new Float32Array(N * 3)
    const rand = mulberry32(7)
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2
      // (p,q) torus knot parametrization
      const r = radius * (2 + Math.cos(q * t)) * 0.5
      arr[i * 3] = r * Math.cos(p * t)
      arr[i * 3 + 1] = r * Math.sin(p * t)
      arr[i * 3 + 2] = ((Math.sin(q * t) * radius) / 1.6) * (0.9 + rand() * 0.2)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(arr, 3))
    return g
  }, [])

  return (
    <points geometry={geo}>
      <pointsMaterial
        size={0.07}
        color="#ffffff"
        transparent
        opacity={0.85}
        sizeAttenuation
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </points>
  )
}

function Rig() {
  const outer = useRef(null)
  const inner = useRef(null)
  const rings = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime()
    if (reduce) return
    if (outer.current) {
      outer.current.rotation.y = t * 0.16
      outer.current.rotation.x = 0.4 + Math.sin(t * 0.23) * 0.1 + pointer.y * 0.15
      outer.current.rotation.z = pointer.x * 0.12
    }
    if (inner.current) {
      inner.current.rotation.y = -t * 0.24
      inner.current.rotation.x = -0.3 + Math.cos(t * 0.2) * 0.1
    }
    if (rings.current) rings.current.rotation.y = t * 0.05
  })

  return (
    <group position={[3.1, 0.4, -2.2]}>
      <group ref={outer}>
        <KnotCore />
        <Vias />
      </group>
      <group ref={inner} scale={0.62}>
        <mesh>
          <torusKnotGeometry
            args={[KNOT.radius, KNOT.tube * 0.55, KNOT.segs, KNOT.rings, KNOT.p, KNOT.q]}
          />
          <meshBasicMaterial color={ACCENT} wireframe transparent opacity={0.35} />
        </mesh>
      </group>
      <group ref={rings}>
        <mesh rotation={[Math.PI / 2.3, 0.2, 0]}>
          <torusGeometry args={[3.6, 0.007, 8, 180]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 1.9, -0.3, 0.5]}>
          <torusGeometry args={[4.4, 0.005, 8, 180]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.25} />
        </mesh>
      </group>
      <gridHelper args={[30, 30, '#232323', '#141414']} position={[0, -3.4, 0]} />
    </group>
  )
}

// Keeps the additive-blended via dots from fighting the grid depth-sort.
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
