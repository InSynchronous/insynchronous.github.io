import { Suspense, useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars, useTexture } from '@react-three/drei'

const ACCENT = '#4da3ff'
const base = import.meta.env.BASE_URL
const EARTH_MAP = `${base}textures/earth-map.jpg`
const MOON_URL = `${base}textures/moon.jpg`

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

// Plain texture shading for the moon.
const BODY_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const BODY_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uSunDir;
  uniform float uAmbient;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 tex = texture2D(uMap, vUv).rgb;
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float day = dot(N, normalize(uSunDir));
    float lit = smoothstep(-0.06, 0.32, day);
    vec3 col = tex * (uAmbient + (1.0 - uAmbient) * lit);
    float rim = pow(1.0 - max(dot(V, N), 0.0), 3.0);
    col += vec3(0.42, 0.62, 1.0) * rim * 0.30;
    gl_FragColor = vec4(col, 1.0);
  }
`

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

// Sample the equirectangular map and keep dots on land only: skip ocean
// (blue-dominant pixels) and anything nearly black, then convert lon/lat
// to sphere positions. A few dots get the accent color.
function buildLandDots(image, radius) {
  const W = 768
  const H = 384
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0, W, H)
  const { data } = ctx.getImageData(0, 0, W, H)

  const rand = mulberry32(11)
  const positions = []
  const colors = []

  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * 4
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      const blueDominant = b > r + 10 && b > g + 6
      if (blueDominant || lum < 0.1) continue
      if (rand() < 0.35) continue

      const lon = (x / W) * Math.PI * 2 - Math.PI
      const lat = (0.5 - y / H) * Math.PI
      const rr = radius * 1.004
      positions.push(
        rr * Math.cos(lat) * Math.cos(lon),
        rr * Math.sin(lat),
        rr * Math.cos(lat) * Math.sin(lon),
      )
      if (rand() < 0.12) {
        colors.push(0.3, 0.64, 1.0)
      } else {
        colors.push(0.9, 0.94, 1.0)
      }
    }
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geo.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  return geo
}

function DottedEarth({ radius = 2.8 }) {
  const group = useRef(null)
  const reduce = useReducedMotion()
  const map = useTexture(EARTH_MAP)
  const geo = useMemo(() => buildLandDots(map.image, radius), [map, radius])

  useFrame(({ clock, pointer }) => {
    if (reduce || !group.current) return
    const t = clock.getElapsedTime()
    group.current.rotation.y = t * 0.05 + 3.9
    group.current.rotation.x = 0.42 + pointer.y * 0.08
    group.current.rotation.z = pointer.x * 0.06
  })

  return (
    <group ref={group}>
      {/* dark occluder: hides dots on the far side, gives a silhouette */}
      <mesh>
        <sphereGeometry args={[radius * 0.995, 48, 48]} />
        <meshBasicMaterial color="#04060a" />
      </mesh>
      <points geometry={geo}>
        <pointsMaterial
          size={0.028}
          vertexColors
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
  const atmoColor = useMemo(() => new Vector3(0.6, 0.78, 1.0), [])
  const inner = useMemo(
    () => ({ uColor: { value: atmoColor }, uGlow: { value: 0.3 } }),
    [atmoColor],
  )
  const outer = useMemo(
    () => ({ uColor: { value: atmoColor }, uGlow: { value: 0.08 } }),
    [atmoColor],
  )

  return (
    <group>
      <DottedEarth radius={radius} />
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

function TexturedBody({ url, radius, spin, followPointer = true, ambient = 0.15 }) {
  const body = useRef(null)
  const reduce = useReducedMotion()
  const map = useTexture(url)
  const sunDir = useMemo(() => new Vector3(-2.5, 1.0, 1.6).normalize(), [])
  const uniforms = useMemo(
    () => ({ uMap: { value: map }, uSunDir: { value: sunDir }, uAmbient: { value: ambient } }),
    [map, sunDir, ambient],
  )

  useFrame(({ clock, pointer }) => {
    if (reduce || !body.current) return
    const t = clock.getElapsedTime()
    body.current.rotation.y = t * spin
    if (followPointer) {
      body.current.rotation.x = 0.42 + pointer.y * 0.08
      body.current.rotation.z = pointer.x * 0.06
    } else {
      body.current.rotation.x = 0.3
    }
  })

  return (
    <mesh ref={body}>
      <sphereGeometry args={[radius, 96, 96]} />
      <shaderMaterial vertexShader={BODY_VERT} fragmentShader={BODY_FRAG} uniforms={uniforms} />
    </mesh>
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
          dotSize={0.045}
        />
      </group>
      {!narrow && (
        <group position={[7.1, 2.3, -4.4]}>
          <Suspense fallback={null}>
            <TexturedBody url={MOON_URL} radius={0.85} spin={0.012} followPointer={false} ambient={0.15} />
          </Suspense>
        </group>
      )}
    </>
  )
}

export default function Scene() {
  useTexture.preload(EARTH_MAP)
  useTexture.preload(MOON_URL)
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.4, 8], fov: 55 }}
        dpr={[1, 1.25]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Stars radius={70} depth={40} count={2200} factor={3} saturation={0} fade speed={0.3} />
        <SceneContent />
      </Canvas>
    </div>
  )
}
