import { Suspense, useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, Vector3 } from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars, useTexture } from '@react-three/drei'

const ACCENT = '#4da3ff'
const base = import.meta.env.BASE_URL
const EARTH_URL = `${base}textures/earth.jpg`
const MOON_URL = `${base}textures/moon.jpg`

function useReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// Neutral terminator shading over the real NASA imagery. No tinting, no
// tone-mapping tricks: texture in, day/night lighting, thin limb rim.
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
  uniform float uStylize;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  const vec3 ACCENT = vec3(0.302, 0.639, 1.0);

  float lumAt(vec2 uv) {
    return dot(texture2D(uMap, uv).rgb, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float day = dot(N, normalize(uSunDir));
    float lit = smoothstep(-0.06, 0.32, day);

    vec3 col;
    if (uStylize > 0.5) {
      // topographic duotone: ocean -> accent land -> ice, with contour lines
      float l = lumAt(vUv);
      float oceanMix = smoothstep(0.04, 0.14, l);
      float landMix = smoothstep(0.14, 0.28, l);
      float iceMix = smoothstep(0.55, 0.80, l);
      vec3 ocean = mix(vec3(0.008, 0.018, 0.038), vec3(0.020, 0.055, 0.105), oceanMix);
      vec3 land = mix(ocean, ACCENT * 0.55, landMix);
      col = mix(land, vec3(0.86, 0.91, 0.97), iceMix);
      float f = fract(l * 13.0);
      float line = smoothstep(0.09, 0.0, min(f, 1.0 - f));
      col += ACCENT * line * 0.05 * landMix;
    } else {
      col = texture2D(uMap, vUv).rgb;
    }

    col *= uAmbient + (1.0 - uAmbient) * lit;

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

function TexturedBody({
  url,
  radius,
  spin,
  followPointer = true,
  ambient = 0.12,
  stylize = true,
  startAngle = 0,
}) {
  const body = useRef(null)
  const reduce = useReducedMotion()
  const map = useTexture(url)
  const sunDir = useMemo(() => new Vector3(-2.5, 1.0, 1.6).normalize(), [])
  const uniforms = useMemo(
    () => ({
      uMap: { value: map },
      uSunDir: { value: sunDir },
      uAmbient: { value: ambient },
      uStylize: { value: stylize ? 1 : 0 },
    }),
    [map, sunDir, ambient, stylize],
  )

  useFrame(({ clock, pointer }) => {
    if (reduce || !body.current) return
    const t = clock.getElapsedTime()
    body.current.rotation.y = t * spin + startAngle
    if (followPointer) {
      body.current.rotation.x = 0.42 + pointer.y * 0.08
      body.current.rotation.z = pointer.x * 0.06
    } else {
      body.current.rotation.x = 0.3
    }
  })

  return (
    <mesh ref={body}>
      <sphereGeometry args={[radius, 128, 128]} />
      <shaderMaterial
        vertexShader={BODY_VERT}
        fragmentShader={BODY_FRAG}
        uniforms={uniforms}
      />
    </mesh>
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
      <TexturedBody url={EARTH_URL} radius={radius} spin={0.04} startAngle={3.9} />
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
  // On phones the camera's horizontal FOV shrinks, so the planet must
  // move toward center and shrink or it lands off-screen entirely.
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
            <TexturedBody url={MOON_URL} radius={0.85} spin={0.012} followPointer={false} ambient={0.15} stylize={false} />
          </Suspense>
        </group>
      )}
    </>
  )
}

export default function Scene() {
  useTexture.preload(EARTH_URL)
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
