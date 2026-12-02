import { useRef } from 'react'
import { BackSide } from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'

const ACCENT = '#4da3ff'

function useReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// Wireframe globe: latitude/longitude lines instead of a photo texture.
// Unlit, so it renders at full brightness on any display and stays
// razor sharp — no pixels, no muddy oceans.
function WireGlobe() {
  const ref = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ clock }) => {
    if (reduce || !ref.current) return
    ref.current.rotation.y = clock.getElapsedTime() * 0.05
  })

  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[2, 36, 36]} />
        <meshBasicMaterial color="#d7d7d7" wireframe transparent opacity={0.22} />
      </mesh>
      {/* equator */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2, 0.008, 8, 160]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.55} />
      </mesh>
      {/* fixed vertical ring, armillary-style */}
      <mesh>
        <torusGeometry args={[2, 0.006, 8, 160]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.3} />
      </mesh>
      {/* faint atmosphere shell */}
      <mesh scale={1.12}>
        <sphereGeometry args={[2, 48, 48]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.05} side={BackSide} depthWrite={false} />
      </mesh>
    </group>
  )
}

// A glowing dot on a circular orbit with a fading trail, plus a static
// ring showing the full path. Cheap, legible, hard to make ugly.
function DotSatellite({
  radius,
  speed,
  phase = 0,
  inclination = 0.42,
  tiltZ = 0.18,
  color = '#fafafa',
  dotSize = 0.05,
}) {
  const dot = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ clock }) => {
    if (!dot.current) return
    const t = reduce ? phase : clock.getElapsedTime() * speed + phase
    dot.current.position.set(Math.cos(t) * radius, 0, Math.sin(t) * radius)
  })

  return (
    <group rotation={[inclination, 0, tiltZ]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.006, 8, 160]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.35} />
      </mesh>
      <mesh ref={dot}>
        <sphereGeometry args={[dotSize, 12, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  )
}

function SceneContent() {
  const tilt = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ pointer }) => {
    if (reduce || !tilt.current) return
    tilt.current.rotation.x += (0.18 + pointer.y * 0.1 - tilt.current.rotation.x) * 0.03
    tilt.current.rotation.z += (pointer.x * 0.12 - tilt.current.rotation.z) * 0.03
  })

  return (
    <group position={[2.9, 0.3, -1.6]}>
      <group ref={tilt} rotation={[0.18, 0, 0]}>
        <WireGlobe />
        <DotSatellite radius={3.1} speed={0.5} color="#fafafa" dotSize={0.05} />
        <DotSatellite
          radius={3.7}
          speed={-0.32}
          phase={2.4}
          inclination={-0.3}
          tiltZ={0.4}
          color={ACCENT}
          dotSize={0.04}
        />
      </group>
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
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.4
        }}
      >
        <Stars radius={70} depth={40} count={2200} factor={3} saturation={0} fade speed={0.4} />
        <SceneContent />
      </Canvas>
    </div>
  )
}
