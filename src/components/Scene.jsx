import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars, useTexture } from '@react-three/drei'

const ACCENT = '#ffffff'
const base = import.meta.env.BASE_URL
const EARTH_MAP = `${base}textures/earth-map.webp`
const MOON_MAP = `${base}textures/moon.webp`

function useReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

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

const ATMO_VERT = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const ATMO_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uGlow;
  varying vec3 vNormal;
  void main() {
    float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
    gl_FragColor = vec4(uColor, 1.0) * intensity * uGlow;
  }
`

// Sample an equirectangular map and emit points only where the variant's
// filter says there's surface. Earth skips ocean-blue pixels; the moon
// keeps everything above black and tints dots by brightness.
function buildDots(image, radius, variant, seed) {
  const W = variant === 'moon' ? 384 : 512
  const H = W / 2
  const step = variant === 'moon' ? 3 : 2
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0, W, H)
  const { data } = ctx.getImageData(0, 0, W, H)

  const rand = mulberry32(seed)
  const positions = []
  const colors = []

  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const i = (y * W + x) * 4
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255

      if (variant === 'moon') {
        if (lum < 0.045) continue
        if (rand() < 0.45) continue
        const shade = 0.28 + 0.62 * lum
        colors.push(shade, shade, shade * 1.03)
      } else {
        const blueDominant = b > r + 10 && b > g + 6
        if (blueDominant || lum < 0.1) continue
        if (rand() < 0.35) continue
      }

      const lon = (x / W) * Math.PI * 2 - Math.PI
      const lat = (0.5 - y / H) * Math.PI
      const rr = radius * 1.004
      // east must appear to the right when viewed from +z: x = sin(lon),
      // z = cos(lon) — the earlier cos/sin swap mirrored the map.
      positions.push(
        rr * Math.cos(lat) * Math.sin(lon),
        rr * Math.sin(lat),
        rr * Math.cos(lat) * Math.cos(lon),
      )
    }
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  if (variant === 'moon') {
    geo.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  }
  return geo
}

function DottedBody({
  url,
  radius,
  spin,
  variant,
  seed,
  dotSize,
  followPointer = false,
  startAngle = 0,
}) {
  const group = useRef(null)
  const reduce = useReducedMotion()
  const map = useTexture(url)
  const geo = useMemo(
    () => buildDots(map.image, radius, variant, seed),
    [map, radius, variant, seed],
  )

  useFrame(({ clock, pointer }) => {
    if (reduce || !group.current) return
    const t = clock.getElapsedTime()
    group.current.rotation.y = t * spin + startAngle
    if (followPointer) {
      group.current.rotation.x = 0.42 + pointer.y * 0.08
      group.current.rotation.z = pointer.x * 0.06
    } else {
      group.current.rotation.x = 0.3
    }
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[radius * 0.995, 48, 48]} />
        <meshBasicMaterial color="#04060a" />
      </mesh>
      <points geometry={geo}>
        <pointsMaterial
          size={dotSize}
          color={variant === 'moon' ? '#ffffff' : '#ebf2ff'}
          vertexColors={variant === 'moon'}
          sizeAttenuation
          transparent
          opacity={0.95}
          depthWrite={false}
        />
      </points>
    </group>
  )
}

function Earth({ radius = 2.8 }) {
  const atmoColor = useMemo(() => new Vector3(0.85, 0.87, 0.92), [])
  const inner = useMemo(
    () => ({ uColor: { value: atmoColor }, uGlow: { value: 0.22 } }),
    [atmoColor],
  )
  const outer = useMemo(
    () => ({ uColor: { value: atmoColor }, uGlow: { value: 0.05 } }),
    [atmoColor],
  )

  return (
    <group>
      <DottedBody
        url={EARTH_MAP}
        radius={radius}
        spin={0.05}
        variant="earth"
        seed={11}
        dotSize={0.028}
        followPointer
      />
      <mesh scale={1.03}>
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial
          vertexShader={ATMO_VERT}
          fragmentShader={ATMO_FRAG}
          uniforms={inner}
          transparent
          side={BackSide}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={1.09}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          vertexShader={ATMO_VERT}
          fragmentShader={ATMO_FRAG}
          uniforms={outer}
          transparent
          side={BackSide}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

function DotSatellite({ radius, speed, phase = 0, inclination = 0.4, tiltZ = 0.2, color = '#fafafa', dotSize = 0.05 }) {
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
        <torusGeometry args={[radius, 0.006, 8, 180]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.24} />
      </mesh>
      <mesh ref={dot}>
        <sphereGeometry args={[dotSize, 12, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  )
}

function SceneContent() {
  const rig = useRef(null)
  const reduce = useReducedMotion()
  const { size } = useThree()
  const narrow = size.width < 720

  useFrame(({ pointer }) => {
    if (reduce || !rig.current) return
    rig.current.rotation.y += (pointer.x * 0.1 - rig.current.rotation.y) * 0.03
    rig.current.rotation.x += (pointer.y * 0.06 - rig.current.rotation.x) * 0.03
  })

  return (
    <>
      <group
        position={narrow ? [0.9, 0.4, -3.8] : [3.4, -0.2, -2.2]}
        scale={narrow ? 0.72 : 1}
        ref={rig}
      >
        <Suspense fallback={null}>
          <Earth />
        </Suspense>
        <DotSatellite radius={3.9} speed={0.45} color="#fafafa" dotSize={0.05} />
        <DotSatellite
          radius={4.8}
          speed={-0.28}
          phase={2.4}
          inclination={-0.32}
          tiltZ={0.45}
          color={ACCENT}
          dotSize={0.04}
        />
      </group>
      {!narrow && (
        <group position={[7.1, 2.3, -4.4]}>
          <Suspense fallback={null}>
            <DottedBody
              url={MOON_MAP}
              radius={0.85}
              spin={0.012}
              variant="moon"
              seed={23}
              dotSize={0.022}
            />
          </Suspense>
        </group>
      )}
    </>
  )
}

export default function Scene() {
  const wrapRef = useRef(null)
  const [inView, setInView] = useState(true)
  const [hidden, setHidden] = useState(false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const el = wrapRef.current
    if (el && typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        ([entry]) => setInView(entry.isIntersecting),
        { threshold: 0.01 },
      )
      observer.observe(el)
      return () => observer.disconnect()
    }
  }, [])

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden)
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const gl = useMemo(
    () => ({
      antialias: ((typeof window !== 'undefined' && window.devicePixelRatio) || 1) <= 1.5,
      alpha: true,
      powerPreference: 'default',
    }),
    [],
  )

  return (
    <div ref={wrapRef} className="scene" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.4, 8], fov: 55 }}
        dpr={[1, 1.25]}
        gl={gl}
        frameloop={reduce ? 'demand' : inView && !hidden ? 'always' : 'never'}
      >
        <Stars radius={70} depth={40} count={1400} factor={3} saturation={0} fade speed={0.3} />
        <SceneContent />
      </Canvas>
    </div>
  )
}
