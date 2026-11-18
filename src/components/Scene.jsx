import { Suspense, useEffect, useRef } from 'react'
import { SRGBColorSpace, BackSide } from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars, useTexture } from '@react-three/drei'

const TEX_URL = `${import.meta.env.BASE_URL}textures/earth.jpg`
const ACCENT = '#ffffff'

function useReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// Textured earth. Lives in its own Suspense boundary so a slow texture
// can never blank the rest of the scene — it just pops in when ready.
function Earth() {
  const map = useTexture(TEX_URL)
  useEffect(() => {
    // Three.js requires setting colorSpace imperatively after load;
    // there is no declarative equivalent in this R3F version.
    // eslint-disable-next-line react-hooks/immutability
    map.colorSpace = SRGBColorSpace
    map.needsUpdate = true
  }, [map])
  const ref = useRef(null)
  const reduce = useReducedMotion()

  useFrame(({ clock }) => {
    if (reduce || !ref.current) return
    ref.current.rotation.y = clock.getElapsedTime() * 0.05
  })

  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[2, 48, 48]} />
        <meshStandardMaterial map={map} roughness={0.9} metalness={0} color={[1.2, 1.2, 1.2]} />
      </mesh>
      <mesh scale={1.14}>
        <sphereGeometry args={[2, 48, 48]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.07} side={BackSide} depthWrite={false} />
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

  useTexture.preload(TEX_URL)

  useFrame(({ pointer }) => {
    if (reduce || !tilt.current) return
    tilt.current.rotation.x += (0.18 + pointer.y * 0.1 - tilt.current.rotation.x) * 0.03
    tilt.current.rotation.z += (pointer.x * 0.12 - tilt.current.rotation.z) * 0.03
  })

  return (
    <group position={[2.9, 0.3, -1.6]}>
      <group ref={tilt} rotation={[0.18, 0, 0]}>
        <Suspense fallback={null}>
          <Earth />
        </Suspense>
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
        <ambientLight intensity={0.9} />
        <directionalLight position={[-6, 3, 4]} intensity={3.2} color="#ffffff" />
        <directionalLight position={[3, 1, 7]} intensity={1.1} color="#ffffff" />
        <directionalLight position={[5, -2, -3]} intensity={0.3} color={ACCENT} />
        <Stars radius={70} depth={40} count={2200} factor={3} saturation={0} fade speed={0.4} />
        <SceneContent />
      </Canvas>
    </div>
  )
}
