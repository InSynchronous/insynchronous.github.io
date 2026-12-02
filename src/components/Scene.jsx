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

// Shared vertex shader: world-space normal + position for lighting.
const SURFACE_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vObjPos;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vObjPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

// ——— Earth surface: continents, ice caps, ocean glint, terminator ———
const PLANET_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vObjPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0.0, 0.0, 0.0)), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 S = normalize(uSunDir);
    float day = dot(N, S);
    float lit = smoothstep(-0.12, 0.22, day);

    // continents: domain-warped fbm for organic coastlines
    vec3 q = normalize(vObjPos) * 2.1;
    float warp = fbm(q * 1.6 + vec3(3.1, 1.7, 5.3));
    float n = fbm(q + warp * 0.4);
    float land = smoothstep(0.515, 0.545, n);
    float coast = smoothstep(0.495, 0.515, n) * (1.0 - land);

    vec3 ocean = mix(vec3(0.010, 0.020, 0.042), vec3(0.032, 0.062, 0.115), lit);
    vec3 landCol = mix(vec3(0.095, 0.105, 0.098), vec3(0.310, 0.330, 0.305), lit);
    vec3 col = mix(ocean, landCol, land);
    col = mix(col, vec3(0.05, 0.08, 0.13), coast * 0.55);

    // polar caps, broken up by noise
    float ice = smoothstep(0.74, 0.88, abs(normalize(vObjPos).y) + (n - 0.5) * 0.35);
    col = mix(col, vec3(0.80, 0.84, 0.88) * (0.30 + 0.70 * lit), ice * 0.9);

    // ocean sun glint
    vec3 R = reflect(-V, N);
    float spec = pow(max(dot(R, S), 0.0), 70.0) * 0.55 * (1.0 - land) * lit;
    col += vec3(0.72, 0.86, 1.0) * spec;

    // day/night shading
    col *= 0.22 + 0.78 * lit;

    // thin atmospheric rim
    float rim = pow(1.0 - max(dot(V, N), 0.0), 3.0);
    col += vec3(0.55, 0.72, 1.0) * rim * 0.45;

    gl_FragColor = vec4(col, 1.0);
  }
`

// ——— Clouds: drifting fbm layer on a slightly larger sphere ———
const CLOUD_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vObjPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0.0, 0.0, 0.0)), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 S = normalize(uSunDir);
    vec3 q = normalize(vObjPos) * 3.4;
    float n = fbm(q + vec3(uTime * 0.006, 0.0, uTime * 0.004));
    float c = smoothstep(0.54, 0.72, n);
    float day = dot(N, S);
    float lit = smoothstep(-0.15, 0.3, day);
    vec3 col = vec3(0.92, 0.94, 0.96) * (0.10 + 0.90 * lit);
    gl_FragColor = vec4(col, c * 0.75);
  }
`

// ——— Atmosphere: thin rim, no orb glow ———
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

// ——— Night-side city lights ———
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
    vec3 col = mix(vec3(1.0), uAccent, 0.4);
    gl_FragColor = vec4(col, a * vNight * 0.8);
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
  followPointer = true,
  speed = 1,
  lights = true,
  clouds = true,
}) {
  const planet = useRef(null)
  const matP = useRef(null)
  const matC = useRef(null)
  const reduce = useReducedMotion()

  const sunDir = useMemo(() => new Vector3(-2.5, 1.0, 1.6).normalize(), [])
  const accent = useMemo(() => new Vector3(0.3, 0.64, 1.0), [])
  const atmoColor = useMemo(() => new Vector3(0.72, 0.82, 0.98), [])

  const surfaceUniforms = useMemo(
    () => ({ uSunDir: { value: sunDir }, uTime: { value: 0 } }),
    [sunDir],
  )
  const cloudUniforms = useMemo(
    () => ({ uSunDir: { value: sunDir }, uTime: { value: 0 } }),
    [sunDir],
  )
  const atmoUniforms = useMemo(
    () => ({ uColor: { value: atmoColor }, uGlow: { value: 0.32 } }),
    [atmoColor],
  )
  const haloUniforms = useMemo(
    () => ({ uColor: { value: atmoColor }, uGlow: { value: 0.1 } }),
    [atmoColor],
  )

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime()
    if (matP.current) matP.current.uniforms.uTime.value = t * speed
    if (matC.current) matC.current.uniforms.uTime.value = t * speed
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
          <sphereGeometry args={[radius, 128, 128]} />
          <shaderMaterial
            ref={matP}
            vertexShader={SURFACE_VERT}
            fragmentShader={PLANET_FRAG}
            uniforms={surfaceUniforms}
          />
        </mesh>
        {clouds && (
          <mesh scale={1.015}>
            <sphereGeometry args={[radius, 96, 96]} />
            <shaderMaterial
              ref={matC}
              vertexShader={SURFACE_VERT}
              fragmentShader={CLOUD_FRAG}
              uniforms={cloudUniforms}
              transparent
              depthWrite={false}
            />
          </mesh>
        )}
        {lights && <CityLights radius={radius} sunDir={sunDir} accent={accent} />}
      </group>
      <mesh scale={1.08}>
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
      <mesh scale={1.22}>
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
        <meshBasicMaterial color="#ffffff" transparent opacity={0.26} />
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
        <Stars radius={70} depth={40} count={2200} factor={3} saturation={0} fade speed={0.3} />
        <SceneContent />
        {/* small moon, upper right */}
        <group position={[7.6, 2.7, -5]}>
          <Planet radius={0.55} spin={0.02} followPointer={false} speed={0.4} lights={false} clouds={false} />
        </group>
      </Canvas>
    </div>
  )
}
