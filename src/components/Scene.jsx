import { useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry } from 'three'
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

// Flame is three additive cones that flicker — pure transform/mat work.
function Flame() {
  const core = useRef(null)
  const mid = useRef(null)
  const halo = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (reduce) return
    if (core.current) {
      core.current.scale.set(1 + Math.sin(t * 43) * 0.06, 1 + Math.sin(t * 47 + 1) * 0.1, 1 + Math.sin(t * 41 + 2) * 0.06)
      core.current.material.opacity = 0.9 + Math.sin(t * 51) * 0.08
    }
    if (mid.current) {
      mid.current.scale.set(1 + Math.sin(t * 31 + 3) * 0.08, 1 + Math.sin(t * 29 + 4) * 0.14, 1 + Math.sin(t * 33 + 5) * 0.08)
      mid.current.material.opacity = 0.32 + Math.sin(t * 37 + 2) * 0.06
    }
    if (halo.current) {
      halo.current.scale.setScalar(1 + Math.sin(t * 17) * 0.05)
      halo.current.material.opacity = 0.16 + Math.sin(t * 23 + 1) * 0.04
    }
  })

  return (
    <group position={[0, -1.25, 0]}>
      <mesh ref={core}>
        <coneGeometry args={[0.2, 1.7, 20, 1, true]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.9} blending={AdditiveBlending} depthWrite={false} side={2} />
      </mesh>
      <mesh ref={mid}>
        <coneGeometry args={[0.34, 2.7, 20, 1, true]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.32} blending={AdditiveBlending} depthWrite={false} side={2} />
      </mesh>
      <mesh ref={halo} position={[0, -0.5, 0]}>
        <coneGeometry args={[0.55, 3.6, 24, 1, true]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.16} blending={AdditiveBlending} depthWrite={false} side={2} />
      </mesh>
    </group>
  )
}

function Rocket() {
  const nose = useRef(null)
  const fins = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ clock, pointer }) => {
    if (reduce || !nose.current) return
    const t = clock.getElapsedTime()
    nose.current.rotation.z = pointer.x * 0.05 + Math.sin(t * 0.5) * 0.02
    nose.current.rotation.x = -pointer.y * 0.04
    nose.current.position.y = 0.1 + Math.sin(t * 0.7) * 0.08
    if (fins.current) fins.current.rotation.y = t * 0.3
  })

  // fin layout: four thin fins, slowly rotating around the axis
  const finAngles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]

  return (
    <group>
      <group ref={nose}>
        {/* body */}
        <mesh position={[0, 1.6, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 3.6, 28]} />
          <meshBasicMaterial color="#171717" />
        </mesh>
        <mesh position={[0, 1.6, 0]} scale={1.03}>
          <cylinderGeometry args={[0.42, 0.42, 3.6, 28]} />
          <meshBasicMaterial color="#e8e8e8" wireframe transparent opacity={0.16} />
        </mesh>
        {/* nose cone */}
        <mesh position={[0, 3.75, 0]}>
          <coneGeometry args={[0.42, 1.15, 28]} />
          <meshBasicMaterial color="#1e1e1e" />
        </mesh>
        <mesh position={[0, 3.75, 0]} scale={1.03}>
          <coneGeometry args={[0.42, 1.15, 28]} />
          <meshBasicMaterial color="#e8e8e8" wireframe transparent opacity={0.16} />
        </mesh>
        {/* accent rings */}
        <mesh position={[0, 1.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.44, 0.022, 8, 40]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, 2.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.44, 0.018, 8, 40]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.7} />
        </mesh>
        {/* porthole */}
        <mesh position={[0.1, 2.9, 0.42]}>
          <sphereGeometry args={[0.11, 14, 14]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.85} />
        </mesh>
        {/* engine skirt */}
        <mesh position={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.46, 0.42, 0.6, 28]} />
          <meshBasicMaterial color="#202020" />
        </mesh>
        {/* nozzle */}
        <mesh position={[0, -0.85, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.32, 0.55, 28, 1, true]} />
          <meshBasicMaterial color="#3a3a3a" side={2} />
        </mesh>
        {/* fins */}
        <group ref={fins} position={[0, -0.3, 0]}>
          {finAngles.map((a) => (
            <group key={a} rotation={[0, a, 0]}>
              <mesh position={[0.42, -0.15, 0]} rotation={[0, 0, 0.12]}>
                <boxGeometry args={[0.04, 0.85, 0.5]} />
                <meshBasicMaterial color="#1c1c1c" />
              </mesh>
            </group>
          ))}
        </group>
        <Flame />
      </group>
    </group>
  )
}

// Launch tower: static wireframe truss, scrolled past the camera so the
// rocket reads as climbing forever (two instances, seamless wrap).
function Tower({ height }) {
  const geo = useMemo(() => {
    const arr = []
    const hw = 0.5
    const hd = 0.5
    for (let y = 0; y < height; y += 1) {
      const y0 = y
      const y1 = y + 1
      // four verticals
      for (const [x, z] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) {
        arr.push(x, y0, z, x, y1, z)
      }
      // cross braces on two faces
      arr.push(-hw, y0, -hd, hw, y1, -hd)
      arr.push(hw, y0, -hd, -hw, y1, -hd)
      arr.push(-hw, y0, hd, hw, y1, hd)
      arr.push(hw, y0, hd, -hw, y1, hd)
      // horizontal ring
      arr.push(-hw, y0, -hd, hw, y0, -hd)
      arr.push(hw, y0, -hd, hw, y0, hd)
      arr.push(hw, y0, hd, -hw, y0, hd)
      arr.push(-hw, y0, hd, -hw, y0, -hd)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(arr), 3))
    return g
  }, [height])

  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#4a4a4a" transparent opacity={0.55} />
    </lineSegments>
  )
}

function FallingScenery() {
  const towers = useRef(null)
  const sparks = useRef(null)
  const smoke = useRef(null)
  const reduce = useReducedMotion()
  const TOWER_H = 14

  const sparkGeo = useMemo(() => {
    const rand = mulberry32(9)
    const N = 240
    const arr = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      arr[i * 3] = -6 + rand() * 12
      arr[i * 3 + 1] = -10 + rand() * 20
      arr[i * 3 + 2] = -6 + rand() * 8
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(arr, 3))
    return g
  }, [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (reduce) return
    if (towers.current) towers.current.position.y = -((t * 1.1) % TOWER_H)
    if (sparks.current) sparks.current.position.y = -((t * 2.6) % 20)
    if (smoke.current) smoke.current.position.y = -((t * 0.5) % 30)
  })

  return (
    <group>
      <group ref={towers}>
        <group position={[4.6, 0, -3.5]}>
          <Tower height={TOWER_H} />
        </group>
        <group position={[4.6, TOWER_H, -3.5]}>
          <Tower height={TOWER_H} />
        </group>
      </group>
      <points ref={sparks} geometry={sparkGeo}>
        <pointsMaterial
          size={0.045}
          color="#ffffff"
          transparent
          opacity={0.5}
          sizeAttenuation
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </points>
      <group ref={smoke}>
        {[
          [1.2, 2, -1.5, 1.9],
          [3.6, 5, -2.5, 2.6],
          [2.4, 9, -2, 2.1],
          [0.4, 13, -1, 2.8],
          [4.1, 17, -1.8, 2.3],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[r, 20, 20]} />
            <meshBasicMaterial color="#8a8a8a" transparent opacity={0.07} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export default function Scene() {
  const reduce = useReducedMotion()
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.6, 8], fov: 55 }}
        dpr={[1, 1.25]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Stars radius={70} depth={40} count={2600} factor={3.4} saturation={0} fade speed={reduce ? 0 : 0.5} />
        <group position={[2.6, -0.4, 0]}>
          <Rocket />
        </group>
        <FallingScenery />
      </Canvas>
    </div>
  )
}
