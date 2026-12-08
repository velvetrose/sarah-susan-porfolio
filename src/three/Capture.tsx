/**
 * DEV ONLY (/?capture): renders the real model in a fixed pose and saves
 * public/poster.png, public/poster-mobile.png and public/og-image.png through
 * the Vite dev endpoint. Not included in production builds.
 */
import { useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { MODEL_URL, WAVE_POSE, aimBone } from './Character'

function Pose({ onReady }: { onReady: (gl: THREE.WebGLRenderer) => void }) {
  const { scene, animations } = useGLTF(MODEL_URL, false, true)
  const { gl, camera, invalidate } = useThree()
  useMemo(() => {
    scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh
      if (m.isSkinnedMesh) {
        m.frustumCulled = false
        const mat = m.material as THREE.MeshStandardMaterial
        if (mat.transparent) {
          mat.depthWrite = false
          m.renderOrder = 10
        }
      }
    })
    const mixer = new THREE.AnimationMixer(scene)
    const wave = animations.find((a) => a.name === 'Wave')!
    const clip = wave.clone()
    clip.tracks = clip.tracks.filter((t) => !/Eye[._]?[LR]\.scale$/.test(t.name))
    mixer.clipAction(clip).play()
    mixer.setTime(1.25)
    scene.rotation.y = -0.22
    scene.updateMatrixWorld(true)
    // the same procedural waving arm the live site uses (elbow out, hand clear of the hair)
    const bone = (n: string) => scene.getObjectByName(n) ?? scene.getObjectByName(n.replace('R', '.R'))!
    const [upper, lower, hand] = ['UpperArmR', 'LowerArmR', 'HandR'].map(bone)
    const q = scene.getWorldQuaternion(new THREE.Quaternion())
    aimBone(upper, lower, WAVE_POSE.upper.clone().applyQuaternion(q), 1)
    const fore = new THREE.Vector3(WAVE_POSE.fore.x + 0.12, WAVE_POSE.fore.y, WAVE_POSE.fore.z).normalize()
    aimBone(lower, hand, fore.applyQuaternion(q), 1)
    hand.quaternion.slerp(new THREE.Quaternion(), 0.6)
    hand.updateMatrixWorld(true)
  }, [scene, animations])
  useEffect(() => {
    camera.position.set(0, 0.55, 2.5)
    camera.lookAt(0, 0.5, 0)
    invalidate()
    const t = setTimeout(() => onReady(gl), 600)
    return () => clearTimeout(t)
  }, [camera, gl, invalidate, onReady])
  return <primitive object={scene} />
}

async function save(name: string, dataUrl: string) {
  const r = await fetch(`${import.meta.env.BASE_URL}__capture`, { method: 'POST', body: JSON.stringify({ name, dataUrl }) })
  return `${name}: ${await r.text()}`
}

function trim(src: HTMLCanvasElement, maxH: number) {
  // crop transparent margins, then scale to maxH
  const ctx = src.getContext('2d')!
  const { width: w, height: h } = src
  const d = ctx.getImageData(0, 0, w, h).data
  let x0 = w, y0 = h, x1 = 0, y1 = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  const pad = 12
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w, x1 + pad); y1 = Math.min(h, y1 + pad)
  const s = maxH / (y1 - y0)
  const out = document.createElement('canvas')
  out.width = Math.round((x1 - x0) * s)
  out.height = maxH
  out.getContext('2d')!.drawImage(src, x0, y0, x1 - x0, y1 - y0, 0, 0, out.width, out.height)
  return out
}

async function makeOG(char: HTMLCanvasElement) {
  const c = document.createElement('canvas')
  c.width = 1200
  c.height = 630
  const g = c.getContext('2d')!
  const bg = g.createLinearGradient(0, 0, 0, 630)
  bg.addColorStop(0, '#1f1f23')
  bg.addColorStop(1, '#2b2b30')
  g.fillStyle = bg
  g.fillRect(0, 0, 1200, 630)
  const blob = (x: number, y: number, r: number, a: number) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, `rgba(242,184,166,${a})`)
    rg.addColorStop(1, 'rgba(242,184,166,0)')
    g.fillStyle = rg
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  blob(930, 260, 380, 0.28)
  blob(120, 600, 300, 0.12)
  await document.fonts.load('800 80px "Bricolage Grotesque Variable"')
  await document.fonts.load('500 30px "DM Sans Variable"')
  g.fillStyle = '#f2b8a6'
  g.font = '600 22px "DM Sans Variable"'
  g.fillText('CHENNAI, TAMIL NADU', 72, 200)
  g.fillStyle = '#f7ece6'
  g.font = '800 84px "Bricolage Grotesque Variable"'
  g.fillText('Sarah Susan', 68, 290)
  g.fillText('Abraham', 68, 375)
  g.fillStyle = '#fbe3da'
  g.font = '500 32px "DM Sans Variable"'
  g.fillText('Senior UI/UX Developer', 72, 445)
  const ch = trim(char, 600)
  g.drawImage(ch, 1200 - ch.width - 70, 630 - ch.height + 10)
  return c.toDataURL('image/png')
}

export default function Capture() {
  const [log, setLog] = useState<string[]>(['rendering…'])
  return (
    <div style={{ background: '#1f1f23', minHeight: '100vh', color: '#f7ece6', padding: 16 }}>
      <div style={{ width: 900, height: 1400, outline: '1px dashed #555' }}>
        <Canvas
          dpr={1}
          frameloop="demand"
          gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }}
          camera={{ fov: 30, position: [0, 0.55, 2.5] }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping
            gl.toneMappingExposure = 1.05
            gl.setClearColor(0, 0)
          }}
        >
          <hemisphereLight args={['#fff1ea', '#2b2b30', 0.9]} />
          <directionalLight position={[-2.2, 3, 3]} intensity={2.1} color="#ffe3d2" />
          <directionalLight position={[2.5, 2.2, -2.5]} intensity={3.2} color="#f2b8a6" />
          <directionalLight position={[-3, 1.5, -2]} intensity={0.6} color="#c9c4e0" />
          <Pose
            onReady={async (gl) => {
              const src = document.createElement('canvas')
              src.width = gl.domElement.width
              src.height = gl.domElement.height
              src.getContext('2d')!.drawImage(gl.domElement, 0, 0)
              const out = [
                await save('poster.png', trim(src, 1100).toDataURL('image/png')),
                await save('poster-mobile.png', trim(src, 700).toDataURL('image/png')),
                await save('og-image.png', await makeOG(src)),
              ]
              setLog(out)
            }}
          />
        </Canvas>
      </div>
      <pre id="capture-log">{log.join('\n')}</pre>
    </div>
  )
}
