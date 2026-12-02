import { useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Vector3 } from 'three'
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

// ——— Planet surface: terminator + graticule + fresnel, all in GLSL ———
const PLANET_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const PLANET_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uAccent;
  uniform float uGrid;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float day = dot(N, normalize(uSunDir));
    float lit = smoothstep(-0.18, 0.28, day);
    // ocean surface, steel tint on the sun side
    vec3 dayCol = mix(vec3(0.05, 0.07, 0.10), vec3(0.10, 0.15, 0.20), smoothstep(0.0, 0.75, day));
    vec3 nightCol = vec3(0.012, 0.015, 0.020);
    vec3 col = mix(nightCol, dayCol, lit);
    // hologram graticule, glowing at night, fading in daylight
    vec2 sph = vec2(atan(N.z, N.x), asin(clamp(N.y, -1.0, 1.0)));
    float lat = 1.0 - smoothstep(0.0, 0.035, abs(sin(sph.y * 9.0 * uGrid)));
    float lon = 1.0 - smoothstep(0.0, 0.035, abs(sin(sph.x * 6.0 * uGrid)));
    float grid = max(lat, lon);
    col += uAccent * grid * (0.18 + 0.82 * (1.0 - lit)) * 0.6;
    // fresnel rim light
    float rim = pow(1.0 - max(dot(V, N), 0.0), 2.2);
    col += uAccent * rim * 0.9;
    // sun glint
    col += vec3(0.8, 0.9, 1.0) * pow(max(day, 0.0), 6.0) * 0.12;
    gl_FragColor = vec4(col, 1.0);
  }
`

// ——— Atmosphere halo: classic backside fresnel glow ———
const ATMO_VERT = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const ATMO_FRAG = /* glsl */ `
  uniform vec3 uAccent;
  uniform float uGlow;
  varying vec3 vNormal;
  void main() {
    float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.6);
    gl_FragColor = vec4(uAccent, 1.0) * intensity * uGlow;
  }
`

// ——— City lights: only visible on the night side ———
const CITY_VERT = /* glsl */ `
  attribute float aSize;
  uniform vec3 uSunDir;
  varying float vNight;
  void main() {
    vec3 n = normalize(mat3(modelMatrix) * normalize(position));
    vNight = smoothstep(0.08, -0.32, dot(n, normalize(uSunDir)));
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (140.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`

const CITY_FRAG = /* glsl */ `
  uniform vec3 uAccent;
  varying float vNight;
  void main() {
    if (vNight <= 0.01) discard;
    vec2 d = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.08, length(d));
    vec3 col = mix(vec3(1.0), uAccent, 0.45);
    gl_FragColor = vec4(col, a * vNight * 0.85);
  }
`

// ——— Soft radial haze for background depth ———
const HAZE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const HAZE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = distance(vUv, vec2(0.5));
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * a * uOpacity);
  }
`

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

// Cluster city lights around random surface centers, sit them just above
// the sphere so the planet's own depth hides the far side.
function CityLights({ radius, sunDir, accent }) {
  const geo = useMemo(() => {
    const rand = mulberry32(2024)
    const N = 1100
    const centers = []
    for (let i = 0; i < 26; i++) {
      const u = rand() * 2 - 1
      const th = rand() * Math.PI * 2
      const r = Math.sqrt(1 - u * u)
      centers.push([Math.cos(th) * r, u, Math.sin(th) * r])
    }
    const pos = new Float32Array(N * 3)
    const size = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      const c = centers[Math.floor(rand() * centers.length)]
      const v = [
        c[0] + (rand() - 0.5) * 0.32,
        c[1] + (rand() - 0.5) * 0.32,
        c[2] + (rand() - 0.5) * 0.32,
      ]
      const len = Math.hypot(v[0], v[1], v[2]) || 1
      const R = radius * 1.004
      pos[i * 3] = (v[0] / len) * R
      pos[i * 3 + 1] = (v[1] / len) * R
      pos[i * 3 + 2] = (v[2] / len) * R
      size[i] = 0.4 + rand() * 0.9
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('aSize', new BufferAttribute(size, 1))
    return g
  }, [radius])

  const uniforms = useMemo(
    () => ({
      uSunDir: { value: sunDir },
      uAccent: { value: accent },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1 },
    }),
    [sunDir, accent],
  )

  return (
    <points geometry={geo}>
      <shaderMaterial
        vertexShader={CITY_VERT}
        fragmentShader={CITY_FRAG}
        uniforms={uniforms}
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </points>
  )
}

function Planet({
  radius = 2.8,
  spin = 0.045,
  gridScale = 1,
  glowA = 0.68,
  glowB = 0.28,
  followPointer = true,
  lights = true,
}) {
  const planet = useRef(null)
  const reduce = useReducedMotion()

  const sunDir = useMemo(() => new Vector3(-2.5, 1.0, 1.6).normalize(), [])
  const accent = useMemo(() => new Vector3(0.3, 0.64, 1.0), [])
  const uniforms = useMemo(
    () => ({ uSunDir: { value: sunDir }, uAccent: { value: accent }, uGrid: { value: gridScale } }),
    [sunDir, accent, gridScale],
  )
  const atmoUniforms = useMemo(
    () => ({ uAccent: { value: accent }, uGlow: { value: glowA } }),
    [accent, glowA],
  )
  const haloUniforms = useMemo(
    () => ({ uAccent: { value: accent }, uGlow: { value: glowB } }),
    [accent, glowB],
  )

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime()
    if (reduce || !planet.current) return
    planet.current.rotation.y = t * spin
    if (followPointer) {
      planet.current.rotation.x = 0.42 + pointer.y * 0.08
      planet.current.rotation.z = pointer.x * 0.06
    } else {
      planet.current.rotation.x = 0.35
    }
  })

  return (
    <group>
      <group ref={planet}>
        <mesh>
          <sphereGeometry args={[radius, 96, 96]} />
          <shaderMaterial
            vertexShader={PLANET_VERT}
            fragmentShader={PLANET_FRAG}
            uniforms={uniforms}
          />
        </mesh>
        {lights && <CityLights radius={radius} sunDir={sunDir} accent={accent} />}
      </group>
      <mesh scale={1.13}>
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial
          vertexShader={ATMO_VERT}
          fragmentShader={ATMO_FRAG}
          uniforms={atmoUniforms}
          transparent
          side={BackSide}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={1.34}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          vertexShader={ATMO_VERT}
          fragmentShader={ATMO_FRAG}
          uniforms={haloUniforms}
          transparent
          side={BackSide}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

// Faint colored haze blobs behind the hero for depth.
function Haze() {
  const uniformsA = useMemo(
    () => ({ uColor: { value: new Vector3(0.24, 0.45, 0.85) }, uOpacity: { value: 0.1 } }),
    [],
  )
  const uniformsB = useMemo(
    () => ({ uColor: { value: new Vector3(0.35, 0.55, 0.95) }, uOpacity: { value: 0.06 } }),
    [],
  )
  return (
    <>
      <mesh position={[-6, 2.5, -9]}>
        <planeGeometry args={[16, 16]} />
        <shaderMaterial
          vertexShader={HAZE_VERT}
          fragmentShader={HAZE_FRAG}
          uniforms={uniformsA}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
      <mesh position={[6.5, -3.5, -8]}>
        <planeGeometry args={[14, 14]} />
        <shaderMaterial
          vertexShader={HAZE_VERT}
          fragmentShader={HAZE_FRAG}
          uniforms={uniformsB}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </>
  )
}

// Glowing satellite dots on tilted rings — the "dots, not models" look.
function DotSatellite({
  radius,
  speed,
  phase = 0,
  inclination = 0.4,
  tiltZ = 0.2,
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
        <torusGeometry args={[radius, 0.006, 8, 180]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.4} />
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

  useFrame(({ pointer }) => {
    if (reduce || !rig.current) return
    rig.current.rotation.y += (pointer.x * 0.1 - rig.current.rotation.y) * 0.03
    rig.current.rotation.x += (pointer.y * 0.06 - rig.current.rotation.x) * 0.03
  })

  return (
    <group position={[3.4, -0.2, -2.2]} ref={rig}>
      <Planet />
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
  )
}

export default function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.4, 8], fov: 55 }}
        dpr={[1, 1.25]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Stars radius={70} depth={40} count={2400} factor={3.2} saturation={0} fade speed={0.4} />
        <Haze />
        <SceneContent />
        {/* small dim moon as a counterweight in the upper right */}
        <group position={[7.6, 2.7, -5]}>
          <Planet
            radius={0.5}
            spin={0.02}
            gridScale={0.45}
            glowA={0.3}
            glowB={0.1}
            followPointer={false}
            lights={false}
          />
        </group>
      </Canvas>
    </div>
  )
}
