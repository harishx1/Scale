import { Component, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

function supportsWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    )
  } catch {
    return false
  }
}

function Scene({ animate }: { animate: boolean }) {
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const { pointer } = useThree()

  useFrame((state, delta) => {
    if (!group.current) return
    if (animate) {
      group.current.rotation.y += delta * 0.18
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pointer.y * 0.22, 0.04)
      group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, pointer.x * -0.12, 0.04)
      group.current.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.08
    }
    if (core.current) {
      core.current.rotation.y += animate ? delta * 0.35 : 0
      core.current.rotation.x += animate ? delta * 0.12 : 0
    }
  })

  return (
    <group ref={group} scale={1.05}>
      <mesh>
        <icosahedronGeometry args={[1.7, 1]} />
        <meshStandardMaterial
          color="#1F6B5B"
          wireframe
          transparent
          opacity={0.5}
          emissive="#1F6B5B"
          emissiveIntensity={0.25}
        />
      </mesh>
      <mesh ref={core}>
        <icosahedronGeometry args={[0.82, 0]} />
        <meshStandardMaterial color="#C9753F" roughness={0.32} metalness={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 2.15, 0.2, 0]}>
        <torusGeometry args={[2.15, 0.012, 12, 160]} />
        <meshBasicMaterial color="#C9753F" transparent opacity={0.45} />
      </mesh>
      <mesh rotation={[Math.PI / 1.7, -0.4, 0.5]}>
        <torusGeometry args={[1.95, 0.008, 12, 160]} />
        <meshBasicMaterial color="#1F6B5B" transparent opacity={0.35} />
      </mesh>
      {[
        [2.05, 0.5, 0.2],
        [-1.9, -0.7, 0.6],
        [0.4, 2.0, -0.5],
      ].map((position, index) => (
        <mesh key={index} position={position as [number, number, number]}>
          <sphereGeometry args={[index === 1 ? 0.07 : 0.045, 24, 24]} />
          <meshStandardMaterial color={index === 1 ? '#C9753F' : '#1F6B5B'} />
        </mesh>
      ))}
    </group>
  )
}

/** Static decorative fallback used when WebGL is unavailable or fails to initialise. */
function SceneFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 360 360" className="h-full w-full max-w-[420px]" role="presentation" aria-hidden>
        <defs>
          <radialGradient id="hero-core" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#E8A265" />
            <stop offset="100%" stopColor="#C9753F" />
          </radialGradient>
          <linearGradient id="hero-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1F6B5B" />
            <stop offset="100%" stopColor="#5CC4A8" />
          </linearGradient>
        </defs>
        <circle cx="180" cy="180" r="150" fill="var(--primary-soft)" opacity="0.55" />
        <g fill="none" stroke="url(#hero-ring)">
          <ellipse cx="180" cy="180" rx="150" ry="72" strokeWidth="1.4" opacity="0.65" transform="rotate(-18 180 180)" />
          <ellipse cx="180" cy="180" rx="128" ry="128" strokeWidth="1.2" opacity="0.45" />
          <ellipse cx="180" cy="180" rx="104" ry="46" strokeWidth="1.2" opacity="0.6" transform="rotate(34 180 180)" />
          <circle cx="180" cy="180" r="84" strokeWidth="1.6" opacity="0.8" />
        </g>
        <circle cx="180" cy="180" r="54" fill="url(#hero-core)" />
        <circle cx="180" cy="180" r="54" fill="none" stroke="#F7E8DC" strokeWidth="1" opacity="0.6" />
        <circle cx="292" cy="128" r="7" fill="#C9753F" />
        <circle cx="92" cy="246" r="5" fill="#1F6B5B" />
        <circle cx="238" cy="292" r="4" fill="#C9753F" />
      </svg>
    </div>
  )
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    /* WebGL may be unavailable on low-power or restricted devices. */
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function HeroScene({ animate = true }: { animate?: boolean }) {
  const webgl = supportsWebGL()

  return (
    <div className="pointer-events-none relative h-[320px] w-full sm:h-[420px] lg:h-[480px]" aria-hidden>
      {webgl ? (
        <SceneBoundary fallback={<SceneFallback />}>
          <Canvas
            camera={{ position: [0, 0, 6], fov: 42 }}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: true }}
            style={{ background: 'transparent' }}
          >
            <ambientLight intensity={0.85} />
            <directionalLight position={[5, 6, 5]} intensity={1.5} color="#fff6e8" />
            <pointLight position={[-5, -3, -2]} intensity={20} color="#C9753F" distance={12} />
            <Scene animate={animate} />
          </Canvas>
        </SceneBoundary>
      ) : (
        <SceneFallback />
      )}
    </div>
  )
}
