import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, PerformanceMonitor, useProgress } from '@react-three/drei'
import * as THREE from 'three'
import { Character } from './Character'
import { ui } from '../lib/store'
import { isCoarsePointer } from '../lib/device'

function ProgressBridge() {
  const { progress, active } = useProgress()
  useEffect(() => {
    ui.set({ progress: Math.round(progress) })
  }, [progress, active])
  return null
}

function Lights() {
  return (
    <>
      {/* soft warm fill so shadows never go muddy on the dark grey */}
      <hemisphereLight args={['#fff1ea', '#2b2b30', 0.9]} />
      {/* warm key from front-left */}
      <directionalLight position={[-2.2, 3, 3]} intensity={2.1} color="#ffe3d2" />
      {/* sandy-pink rim from behind-right, carves her out of the background */}
      <directionalLight position={[2.5, 2.2, -2.5]} intensity={3.2} color="#f2b8a6" />
      {/* faint cool kick from the left back so the silhouette reads on both sides */}
      <directionalLight position={[-3, 1.5, -2]} intensity={0.6} color="#c9c4e0" />
    </>
  )
}

export default function Scene() {
  const coarse = isCoarsePointer()
  const [dpr, setDpr] = useState<number>(Math.min(window.devicePixelRatio, coarse ? 1.25 : 1.5))
  const strikes = useRef(0)
  // phones: the canvas sits above the content so the docked badge is never hidden behind cards
  const [portrait, setPortrait] = useState(() => innerWidth / innerHeight < 0.85)
  useEffect(() => {
    const on = () => setPortrait(innerWidth / innerHeight < 0.85)
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])

  return (
    <Canvas
      className="!fixed inset-0 !h-[100lvh] !w-screen"
      style={{ position: 'fixed', pointerEvents: 'none', zIndex: portrait ? 30 : 1 }}
      dpr={dpr}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 30, near: 0.1, far: 20, position: [0, 0.6, 2.6] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
        gl.setClearColor(0x000000, 0)
      }}
      role="img"
      aria-label="Stylised 3D character of Sarah with dark hair, round glasses and a red sweater. She follows your cursor and walks between sections as you scroll."
    >
      <PerformanceMonitor
        bounds={() => [30, 50]}
        flipflops={Infinity}
        onDecline={({ fps }) => {
          // Step 1: drop resolution. Step 2: only if it is *still* clearly too
          // slow (and the tab is actually visible) swap to the static poster.
          if (document.visibilityState !== 'visible') return
          if (dpr > 1) return setDpr(1)
          if (fps < 24 && ++strikes.current >= 4) ui.set({ mode: 'poster' })
        }}
        onIncline={() => (strikes.current = 0)}
      >
        <ProgressBridge />
        <Lights />
        <Suspense fallback={null}>
          <Character onReady={() => ui.set({ loaded: true, progress: 100 })} />
        </Suspense>
        <ContactShadows
          position={[0, 0.001, 0]}
          scale={5}
          width={5}
          height={3}
          resolution={coarse ? 256 : 512}
          blur={2.6}
          far={1.2}
          opacity={0.55}
          color="#0d0909"
        />
      </PerformanceMonitor>
    </Canvas>
  )
}
