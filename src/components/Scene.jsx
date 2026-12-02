import { useMemo, useRef } from 'react'
import { Vector3 } from 'three'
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

// ——— 1-bit dithered planet ———
// Procedural terrain from value noise, quantized to pure black/white with
// a 4x4 Bayer matrix. Reads like a scanned print, not a rendered earth.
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
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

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
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x * 0.5 + a.y * a.y * 0.75);
  }

  float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float day = dot(N, normalize(uSunDir));
    float lit = smoothstep(-0.2, 0.35, day);

    float n = fbm(N * 3.0 + vec3(0.0, uTime * 0.015, 0.0));
    float land = smoothstep(0.46, 0.6, n);

    float lum = 0.03 + land * 0.55 + n * 0.12;
    lum *= 0.2 + 0.8 * lit;

    // keep the silhouette readable
    float rim = pow(1.0 - max(dot(V, N), 0.0), 3.0);
    lum += rim * 0.45;

    float threshold = bayer4(gl_FragCoord.xy);
    vec3 col = lum > threshold ? vec3(0.97) : vec3(0.0);
    gl_FragColor = vec4(col, 1.0);
  }
`

function Planet({
  radius = 2.8,
  spin = 0.045,
  followPointer = true,
  speed = 1,
}) {
  const planet = useRef(null)
  const mat = useRef(null)
  const reduce = useReducedMotion()

  const sunDir = useMemo(() => new Vector3(-2.5, 1.0, 1.6).normalize(), [])
  const uniforms = useMemo(
    () => ({ uSunDir: { value: sunDir }, uTime: { value: 0 } }),
    [sunDir],
  )

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime()
    if (mat.current) mat.current.uniforms.uTime.value = t * speed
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
      <mesh ref={planet}>
        <sphereGeometry args={[radius, 128, 128]} />
        <shaderMaterial
          ref={mat}
          vertexShader={PLANET_VERT}
          fragmentShader={PLANET_FRAG}
          uniforms={uniforms}
        />
      </mesh>
    </group>
  )
}

// Single small accent dot on a hairline ring — the only color in the scene.
function DotSatellite({ radius, speed, phase = 0, inclination = 0.4, tiltZ = 0.2 }) {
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
        <meshBasicMaterial color="#ffffff" transparent opacity={0.28} />
      </mesh>
      <mesh ref={dot}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color={ACCENT} />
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
      <DotSatellite radius={4.1} speed={0.35} phase={1.2} />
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
        <Stars radius={70} depth={40} count={2000} factor={3} saturation={0} fade speed={0.3} />
        <SceneContent />
        {/* small dithered moon, upper right */}
        <group position={[7.6, 2.7, -5]}>
          <Planet radius={0.55} spin={0.02} followPointer={false} speed={0.5} />
        </group>
      </Canvas>
    </div>
  )
}
