import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { live, ui } from '../lib/store'
import { prefersReducedMotion, isCoarsePointer } from '../lib/device'
import { HERO_INDEX, getStages, readStage, type Clip } from './stages'

export const MODEL_URL = `${import.meta.env.BASE_URL}models/Girl_Glasses_Rigged_v5.glb`

/** Rough ground speed of the Walk clip at timeScale 1 (the exact per-phase speed is measured from the clip at load). */
const WALK_SPEED = 0.8
/** She never travels faster than her legs can carry her (feet stay planted). */
const MAX_SPEED = WALK_SPEED * 1.9
/** How quickly she speeds up / slows down (units/s²): no instant starts or stops. */
const ACCEL = 3.2
const GAIT_N = 120
/** Where the Blink clip's first blink happens (s) — used to blink on demand. */
const BLINK_AT = 0.62
const LOOK = { yaw: 0.7, up: 0.45, down: 0.35 } // radians
/**
 * The baked Wave bends the arm oddly and the hand sinks into her hair, so the
 * right arm is posed procedurally while she waves: elbow out to the side at
 * about shoulder height, forearm upright, hand swinging side to side — all
 * clear of the head. Directions are in character space (+Y up, +Z toward the
 * viewer, her right arm on -X). The rest of the body keeps the baked Wave.
 */
export const WAVE_POSE = {
  upper: new THREE.Vector3(-0.88, 0.08, 0.48).normalize(),
  fore: new THREE.Vector3(-0.5, 1, 0.45),
  swing: 0.3, // side-to-side amplitude of the forearm (never tips in toward the head)
  rate: 9, // rad/s, ~1.4 waves a second
}
const { damp, clamp, lerp, smoothstep } = THREE.MathUtils

const tmpV = new THREE.Vector3()
const tmpV2 = new THREE.Vector3()
const tmpQ = new THREE.Quaternion()
const tmpQ2 = new THREE.Quaternion()
const tmpQ3 = new THREE.Quaternion()
const tmpE = new THREE.Euler(0, 0, 0, 'YXZ')
const IDENTITY = new THREE.Quaternion()
const qFull = new THREE.Quaternion()
const qPart = new THREE.Quaternion()
const ray = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const corner = new THREE.Vector3()

function angleDelta(a: number, b: number) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (d < -Math.PI) d += Math.PI * 2
  return d
}
const dampAngle = (a: number, b: number, lambda: number, dt: number) =>
  a + angleDelta(a, b) * (1 - Math.exp(-lambda * dt))

/** Rotate `bone` by a world-space rotation `r` (keeps its animated pose underneath). */
function rotateBoneWorld(bone: THREE.Object3D, r: THREE.Quaternion) {
  bone.parent!.getWorldQuaternion(tmpQ2)
  tmpQ3.copy(tmpQ2).invert().multiply(r).multiply(tmpQ2)
  bone.quaternion.premultiply(tmpQ3)
  bone.updateMatrixWorld(true)
}

const aimFrom = new THREE.Vector3()
const aimTo = new THREE.Vector3()
/** Rotate `bone` (in world space) so the direction bone→child points along `dir`, blended by `w`. */
export function aimBone(bone: THREE.Object3D, child: THREE.Object3D, dir: THREE.Vector3, w: number) {
  bone.getWorldPosition(aimFrom)
  child.getWorldPosition(aimTo)
  aimTo.sub(aimFrom).normalize()
  qFull.setFromUnitVectors(aimTo, dir)
  rotateBoneWorld(bone, qPart.slerpQuaternions(IDENTITY, qFull, w))
}

const isInteractive = (el: EventTarget | null) =>
  el instanceof Element && !!el.closest('a, button, input, textarea, select, label, [role="button"], [tabindex]')

export function Character({ onReady }: { onReady?: () => void }) {
  const { scene, animations } = useGLTF(MODEL_URL, false, true)
  const group = useRef<THREE.Group>(null!)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  const badge = useRef<THREE.Group>(null)
  const [badgeFill, badgeRing] = useMemo(
    () => [
      new THREE.MeshBasicMaterial({ color: '#2b2b30', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
      new THREE.MeshBasicMaterial({ color: '#f2b8a6', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    ],
    [],
  )

  const reduced = useMemo(prefersReducedMotion, [])
  const coarse = useMemo(isCoarsePointer, [])

  // ---- one-time setup: materials, bones, clips --------------------------------
  const rig = useMemo(() => {
    const bones: Record<string, THREE.Bone> = {}
    scene.traverse((o) => {
      if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone
      const m = o as THREE.SkinnedMesh
      if (m.isSkinnedMesh) {
        m.frustumCulled = false
        const mat = m.material as THREE.MeshStandardMaterial
        mat.envMapIntensity = 0
        if (mat.transparent) {
          // GlassLenses: draw last, don't hide what's behind
          mat.depthWrite = false
          m.renderOrder = 10
        }
      }
    })
    // GLTFLoader strips the dots: Eye.L -> EyeL
    const pick = (...names: string[]) => names.map((n) => bones[n]).find(Boolean)!
    const b = {
      neck: pick('Neck'),
      head: pick('Head'),
      eyeL: pick('EyeL', 'Eye.L', 'Eye_L'),
      eyeR: pick('EyeR', 'Eye.R', 'Eye_R'),
      upperArmR: pick('UpperArmR', 'UpperArm.R', 'UpperArm_R'),
      lowerArmR: pick('LowerArmR', 'LowerArm.R', 'LowerArm_R'),
      handR: pick('HandR', 'Hand.R', 'Hand_R'),
    }
    const rest = {
      neck: b.neck.quaternion.clone(),
      head: b.head.quaternion.clone(),
      eyeL: b.eyeL.quaternion.clone(),
      eyeR: b.eyeR.quaternion.clone(),
    }

    // Body clips also key the eye scale (a baked blink). Strip it so the
    // dedicated Blink clip can run on its own layer without fighting them.
    const clips: Record<string, THREE.AnimationClip> = {}
    for (const c of animations) {
      const clip = c.clone()
      if (clip.name !== 'Blink') clip.tracks = clip.tracks.filter((t) => !/^Eye[._]?[LR]\.scale$/.test(t.name))
      clips[clip.name] = clip
    }

    const mixer = new THREE.AnimationMixer(scene)
    const actions = Object.fromEntries(
      Object.entries(clips).map(([name, clip]) => [name, mixer.clipAction(clip)]),
    ) as Record<Clip | 'Blink', THREE.AnimationAction>
    for (const n of ['Wave', 'HeadTilt'] as const) {
      actions[n].setLoop(THREE.LoopOnce, 1)
      actions[n].clampWhenFinished = true
    }
    // Idle + Walk always run; their weights are blended every frame by speed,
    // so there is never a hard switch between clips.
    // (the looping clips are started in an effect below, so they survive remounts)
    // Root motion for the Walk clip. Its legs swing like a pendulum, so the planted
    // foot sweeps back fast mid-step and slowly at the ends. Sample how fast the
    // planted foot moves at each point of the cycle; moving the body by exactly that
    // much each frame keeps the foot locked to the floor (no sliding).
    const gait = new Float32Array(GAIT_N)
    {
      const tmp = new THREE.AnimationMixer(scene)
      const act = tmp.clipAction(clips.Walk).play()
      const dur = clips.Walk.duration
      const v = new THREE.Vector3()
      const foot = (bone: THREE.Bone) => {
        bone.getWorldPosition(v)
        scene.worldToLocal(v).multiply(scene.scale)
        return [v.y, v.z] as const
      }
      const L: (readonly [number, number])[] = []
      const R: (readonly [number, number])[] = []
      for (let i = 0; i <= GAIT_N; i++) {
        tmp.setTime((i / GAIT_N) * dur)
        scene.updateMatrixWorld(true)
        L.push(foot(bones.FootL))
        R.push(foot(bones.FootR))
      }
      for (let i = 0; i < GAIT_N; i++) {
        // the foot sweeping backward is the one on the floor (the other swings forward;
        // it barely lifts, so height can't tell them apart)
        const back = Math.max(-(L[i + 1][1] - L[i][1]), -(R[i + 1][1] - R[i][1]))
        gait[i] = Math.max(0, back / (dur / GAIT_N))
      }
      act.stop()
      tmp.uncacheRoot(scene)
    }
    const gaitMean = gait.reduce((a, b) => a + b, 0) / GAIT_N || WALK_SPEED
    if (import.meta.env.DEV) (window as unknown as { __rig: unknown }).__rig = { bones, THREE, gaitMean, actions, mixer }
    return { b, rest, mixer, actions, gait, gaitMean }
  }, [scene, animations])

  // Start the looping clips here, not in useMemo: an effect's cleanup stops every
  // action, and React can run cleanup + effect again on the same rig (Strict Mode,
  // fast refresh). Starting them in the memo left her with frozen legs after that.
  useEffect(() => {
    const { actions, mixer } = rig
    actions.Blink.play()
    actions.Idle.play()
    actions.Walk.play().setEffectiveWeight(0)
    return () => void mixer.stopAllAction()
  }, [rig])

  // ---- per-frame state ----------------------------------------------------------
  const st = useRef({
    pos: new THREE.Vector2(),
    prev: new THREE.Vector2(),
    speed: 0,
    vel: new THREE.Vector2(),
    cadence: 0, // Walk clip timeScale; ground speed comes from it via root motion
    walkW: 0,
    yaw: 0,
    stage: 0,
    oneShot: null as null | 'Wave' | 'HeadTilt',
    oneW: 0,
    lastOne: null as null | 'Wave' | 'HeadTilt',
    lastArrived: -1,
    introWaved: false,
    dockW: 0,
    waveT: 0,
    intro: 0, // extra x-offset that walks her in from the side
    started: false,
    startAt: 0,
    look: { yaw: 0, pitch: 0, w: 1 },
    cam: new THREE.Vector3(),
    camLook: new THREE.Vector3(),
    first: true,
    /** her on-screen box in CSS px, for click / hover hit-testing */
    rect: { x0: 0, y0: 0, x1: 0, y1: 0 },
  })

  /** Play a one-shot clip with a smooth blend in (and out when it ends). */
  const playOnce = (clip: 'Wave' | 'HeadTilt') => {
    const s = st.current
    if (s.lastOne && s.lastOne !== clip) s.oneW = Math.min(s.oneW, 0.4)
    s.oneShot = clip
    s.lastOne = clip
    rig.actions[clip].reset().setEffectiveTimeScale(1).play()
  }
  const blink = () => {
    rig.actions.Blink.time = BLINK_AT
  }

  useEffect(() => {
    const onFinished = (e: { action: THREE.AnimationAction }) => {
      const s = st.current
      if (s.oneShot && e.action === rig.actions[s.oneShot]) {
        s.oneShot = null // weight eases back to Idle/Walk in useFrame
        if (!ui.get().introDone) ui.set({ introDone: true })
      }
    }
    rig.mixer.addEventListener('finished', onFinished as never)

    // ---- click / tap her: blink + wave -------------------------------------------
    const hit = (x: number, y: number) => {
      const r = st.current.rect
      return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1
    }
    const greet = () => {
      blink()
      playOnce('Wave')
    }
    live.greet = greet
    if (import.meta.env.DEV) (window as unknown as { __greet: () => void }).__greet = greet
    const onDown = (e: PointerEvent) => {
      if (!st.current.started || isInteractive(e.target)) return
      if (hit(e.clientX, e.clientY)) greet()
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const over = st.current.started && !isInteractive(e.target) && hit(e.clientX, e.clientY)
      document.documentElement.style.cursor = over ? 'pointer' : ''
    }
    addEventListener('pointerdown', onDown)
    addEventListener('pointermove', onMove, { passive: true })

    onReady?.()
    return () => {
      rig.mixer.removeEventListener('finished', onFinished as never)
      removeEventListener('pointerdown', onDown)
      removeEventListener('pointermove', onMove)
      live.greet = null
      document.documentElement.style.cursor = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig])

  useFrame((state, rawDt) => {
    const dt = Math.max(1e-4, Math.min(rawDt, 1 / 20))
    const s = st.current
    const aspect = size.width / size.height
    const stages = getStages(aspect)
    const n = stages.length

    // -- scroll -> continuous path ---------------------------------------------------
    // readStage() is already smooth with Lenis; a light damp also smooths native
    // touch scrolling on phones.
    const raw = readStage()
    s.stage = reduced ? Math.round(raw) : s.first ? raw : damp(s.stage, raw, 9, dt)
    const stage = s.stage
    const i0 = Math.min(Math.floor(stage), n - 1)
    const i1 = Math.min(i0 + 1, n - 1)
    const f = smoothstep(stage - i0, 0, 1) // eases out of one section, into the next
    const A = stages[i0]
    const B = stages[i1]
    const tx = lerp(A.pos[0], B.pos[0], f)
    const tz = lerp(A.pos[1], B.pos[1], f)

    if (s.first) {
      s.first = false
      s.intro = reduced ? 0 : 1.3 // start off to the right and walk in
      s.pos.set(tx + s.intro, tz)
      s.prev.copy(s.pos)
      s.yaw = reduced ? A.rotY : -Math.PI / 2
      s.cam.set(...A.cam)
      s.camLook.set(...A.look)
      s.startAt = state.clock.elapsedTime + 0.5
    }
    s.started ||= ui.get().loaded && state.clock.elapsedTime > s.startAt

    // intro walk-in: the offset shrinks at a natural walking pace
    if (s.started && s.intro > 0) s.intro = Math.max(0, s.intro - WALK_SPEED * 1.15 * dt * clamp(s.intro * 4, 0.35, 1))

    // -- locomotion -----------------------------------------------------------------
    // She *walks* to where the scroll says she should be: speed is capped at what her
    // stride can cover and changes with a limited acceleration, and the Walk clip is
    // timed to the ground she actually covers, so her feet never slide. On fast scrolls
    // she lags a little and catches up on foot, like a person would.
    // Phones (docked): the move into the corner badge is a camera move, not a walk,
    // so there she follows directly and walks on the spot while you scroll.
    const gx = tx + s.intro
    const docking = !!(A.dock || B.dock)
    const dockW = lerp(A.dock ? 1 : 0, B.dock ? 1 : 0, f)
    s.dockW = dockW
    const scrollV = Math.abs(live.scrollVelocity)
    let vx = 0
    let vz = 0
    if (reduced || !s.started) {
      if (reduced) s.pos.set(gx, tz)
      s.vel.set(0, 0)
      s.cadence = 0
    } else if (docking) {
      s.pos.x = damp(s.pos.x, gx, 6, dt)
      s.pos.y = damp(s.pos.y, tz, 6, dt)
      s.vel.set(0, 0)
      s.cadence = 0
    } else {
      // pick a cadence that gets her there (eases in to the stop), change it gently,
      // then let root motion move her: body travel == planted-foot sweep.
      const dx = gx - s.pos.x
      const dz = tz - s.pos.y
      const dist = Math.hypot(dx, dz)
      const wantSpeed = Math.min(MAX_SPEED, Math.sqrt(2 * ACCEL * 0.6 * dist))
      const wantCad = dist < 0.004 ? 0 : clamp(wantSpeed / rig.gaitMean, 0.45, MAX_SPEED / rig.gaitMean)
      const maxDc = ((ACCEL / rig.gaitMean) * dt)
      s.cadence += clamp(wantCad - s.cadence, -maxDc * 1.5, maxDc)
      if (s.cadence < 0.02) s.cadence = 0
      const dur = rig.actions.Walk.getClip().duration
      const ph = (((rig.actions.Walk.time % dur) + dur) % dur) / dur
      const ground = rig.gait[Math.min(GAIT_N - 1, Math.floor(ph * GAIT_N))]
      // walkW: the visible share of the Walk clip; the feet only plant that much
      const step = Math.min(dist, ground * s.cadence * s.walkW * dt)
      if (dist > 1e-5) {
        s.vel.set(dx / dist, dz / dist) // heading (unit)
        s.pos.x += (dx / dist) * step
        s.pos.y += (dz / dist) * step
        vx = (dx / dist) * (step / Math.max(dt, 1e-4))
        vz = (dz / dist) * (step / Math.max(dt, 1e-4))
      }
      if (dist < 0.004 && s.cadence === 0) s.pos.set(gx, tz)
    }
    s.prev.copy(s.pos)
    s.speed = Math.hypot(vx, vz)
    const tread = reduced ? 0 : dockW * smoothstep(scrollV, 60, 500)
    // fully walking as soon as she moves at all: no half-idle blend while travelling
    const moving = docking || reduced ? 0 : smoothstep(s.cadence, 0.05, 0.35)
    s.walkW = damp(s.walkW, Math.max(moving, tread), 10, dt)

    // facing: toward travel (angled a little to camera so we still see her face),
    // back to the section's pose as she settles
    const restYaw = lerp(A.rotY, B.rotY, f)
    // (root-motion speed dips at each footfall, so steer by cadence + heading, not speed)
    if (s.cadence > 0.1 && !docking && !reduced) {
      const travel = Math.atan2(s.vel.x, s.vel.y)
      const toward = travel + angleDelta(travel, 0) * 0.1
      s.yaw = dampAngle(s.yaw, toward, 7, dt)
    } else s.yaw = reduced ? restYaw : dampAngle(s.yaw, restYaw, 4, dt)

    // -- arrival one-shots ---------------------------------------------------------------
    const nearest = Math.round(stage)
    if (s.lastArrived >= 0 && Math.abs(stage - s.lastArrived) > 0.5) s.lastArrived = -1
    if (s.started && s.intro === 0 && s.cadence === 0 && s.speed < 0.05 && Math.abs(stage - nearest) < 0.06 && nearest !== s.lastArrived) {
      s.lastArrived = nearest
      let clip = stages[nearest].arrive
      if (nearest === HERO_INDEX) clip = s.introWaved ? undefined : 'Wave'
      if (nearest === HERO_INDEX) s.introWaved = true
      if (clip) playOnce(clip)
    }
    if (s.oneShot && s.walkW > 0.5) s.oneShot = null // she started walking: let it go

    // -- blend weights -----------------------------------------------------------------
    s.oneW = damp(s.oneW, s.oneShot ? 1 : 0, 7, dt)
    const base = 1 - s.oneW
    rig.actions.Idle.setEffectiveWeight(base * (1 - s.walkW))
    rig.actions.Walk.setEffectiveWeight(base * s.walkW)
    rig.actions.Walk.setEffectiveTimeScale(
      // travelling: cadence drives root motion; on the spot (phones): paced by the scroll
      docking ? clamp(scrollV / 900, 0.8, 1.6) : Math.max(s.cadence, 0.001),
    )
    // the one-shot that is playing (or easing out) gets the blend weight
    rig.actions.Wave.setEffectiveWeight(s.lastOne === 'Wave' ? s.oneW : 0)
    rig.actions.HeadTilt.setEffectiveWeight(s.lastOne === 'HeadTilt' ? s.oneW : 0)

    // Reset look-at bones so our offsets never accumulate, then animate.
    rig.b.neck.quaternion.copy(rig.rest.neck)
    rig.b.head.quaternion.copy(rig.rest.head)
    rig.b.eyeL.quaternion.copy(rig.rest.eyeL)
    rig.b.eyeR.quaternion.copy(rig.rest.eyeR)
    rig.mixer.update(dt)

    if (import.meta.env.DEV)
      (window as unknown as { __char: unknown }).__char = {
        stage: +stage.toFixed(2),
        speed: +s.speed.toFixed(2),
        walkW: +s.walkW.toFixed(2),
        oneShot: s.oneShot,
        oneW: +s.oneW.toFixed(2),
        cad: +s.cadence.toFixed(2),
        walkT: +rig.actions.Walk.time.toFixed(2),
        walkWt: +rig.actions.Walk.getEffectiveWeight().toFixed(2),
      }
    if (import.meta.env.DEV) (window as unknown as { __live: unknown }).__live = rig

    const g = group.current
    g.position.set(s.pos.x, 0, s.pos.y)
    g.rotation.y = s.yaw
    g.updateMatrixWorld(true)

    // round badge behind her while docked (phones); faces the camera
    const bd = badge.current
    if (bd) {
      bd.visible = s.dockW > 0.01
      bd.position.set(s.pos.x, 0.52, s.pos.y - 0.45)
      bd.quaternion.copy(camera.quaternion)
      badgeFill.opacity = s.dockW
      badgeRing.opacity = 0.55 * s.dockW
      bd.scale.setScalar(0.7 + 0.3 * s.dockW)
    }

    // procedural waving arm (blends in/out with the Wave's own weight)
    const waveW = s.lastOne === 'Wave' ? s.oneW : 0
    if (waveW > 0.001) {
      s.waveT += dt
      g.getWorldQuaternion(tmpQ)
      // ease the arm up over the first moments so it never snaps
      const w = waveW * smoothstep(s.waveT, 0, 0.35)
      aimBone(rig.b.upperArmR, rig.b.lowerArmR, tmpV.copy(WAVE_POSE.upper).applyQuaternion(tmpQ), w)
      const sw = Math.sin(s.waveT * WAVE_POSE.rate) * WAVE_POSE.swing * smoothstep(s.waveT, 0.2, 0.5)
      tmpV.set(WAVE_POSE.fore.x + sw, WAVE_POSE.fore.y, WAVE_POSE.fore.z).normalize().applyQuaternion(tmpQ)
      aimBone(rig.b.lowerArmR, rig.b.handR, tmpV, w)
      // hand continues the forearm line, palm facing out
      rig.b.handR.quaternion.slerp(IDENTITY, w * 0.6)
      rig.b.handR.updateMatrixWorld(true)
    } else s.waveT = 0

    // -- camera: gentle, follows her a little like a tracking shot ----------------------
    const heroW = coarse || reduced ? 0 : Math.max(0, 1 - stage)
    const px = live.pointer.x * heroW
    const py = live.pointer.y * heroW
    tmpV.set(
      lerp(A.cam[0], B.cam[0], f) + px * 0.12,
      lerp(A.cam[1], B.cam[1], f) + py * 0.06,
      lerp(A.cam[2], B.cam[2], f),
    )
    tmpV2.set(lerp(A.look[0], B.look[0], f), lerp(A.look[1], B.look[1], f), lerp(A.look[2], B.look[2], f))
    if (reduced) {
      s.cam.copy(tmpV)
      s.camLook.copy(tmpV2)
    } else {
      s.cam.x = damp(s.cam.x, tmpV.x, 3, dt)
      s.cam.y = damp(s.cam.y, tmpV.y, 3, dt)
      s.cam.z = damp(s.cam.z, tmpV.z, 3, dt)
      s.camLook.x = damp(s.camLook.x, tmpV2.x, 3, dt)
      s.camLook.y = damp(s.camLook.y, tmpV2.y, 3, dt)
      s.camLook.z = damp(s.camLook.z, tmpV2.z, 3, dt)
    }
    camera.position.copy(s.cam)
    camera.lookAt(s.camLook)
    camera.updateMatrixWorld()

    // her screen-space box (for click / hover)
    {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const [cx, cy] of [[-0.2, 0], [0.2, 0], [-0.2, 1.02], [0.2, 1.02]]) {
        corner.set(s.pos.x + cx, cy, s.pos.y).project(camera)
        const sx = (corner.x * 0.5 + 0.5) * size.width
        const sy = (-corner.y * 0.5 + 0.5) * size.height
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy)
      }
      s.rect = { x0, y0, x1, y1 }
    }

    // -- head & eyes follow the cursor ------------------------------------------------
    const t = state.clock.elapsedTime
    let lx: number, ly: number
    if (live.lookOverride) ({ x: lx, y: ly } = live.lookOverride)
    else if (live.pointer.active && !coarse) ({ x: lx, y: ly } = live.pointer)
    else {
      // gentle idle glances on touch devices / before the mouse moves
      lx = Math.sin(t * 0.37) * 0.45 + Math.sin(t * 0.13) * 0.25
      ly = Math.sin(t * 0.23) * 0.18 + 0.05
    }
    ndc.set(lx, ly)
    ray.setFromCamera(ndc, camera)
    rig.b.head.getWorldPosition(tmpV)
    // target: where the pointer ray crosses a plane ~1 unit in front of her
    const planeZ = s.pos.y + 1.1
    const k = (planeZ - ray.ray.origin.z) / (ray.ray.direction.z || -1e-4)
    tmpV2.copy(ray.ray.direction).multiplyScalar(Math.max(0, k)).add(ray.ray.origin).sub(tmpV)
    tmpV2.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -s.yaw) // into character space
    const yaw = clamp(Math.atan2(tmpV2.x, tmpV2.z), -LOOK.yaw, LOOK.yaw)
    const pitch = clamp(Math.atan2(tmpV2.y, Math.hypot(tmpV2.x, tmpV2.z)), -LOOK.down, LOOK.up)
    const wTarget = (1 - s.walkW * 0.7) * (s.oneShot === 'Wave' ? 0.55 : 1)
    s.look.w = damp(s.look.w, wTarget, 4, dt)
    s.look.yaw = damp(s.look.yaw, yaw, reduced ? 20 : 6, dt)
    s.look.pitch = damp(s.look.pitch, pitch, reduced ? 20 : 6, dt)

    // world-space rotation = character yaw ∘ (local look) ∘ character yaw⁻¹
    tmpE.set(-s.look.pitch * s.look.w, s.look.yaw * s.look.w, 0)
    tmpQ.setFromEuler(tmpE)
    g.getWorldQuaternion(tmpQ2)
    qFull.copy(tmpQ2).multiply(tmpQ).multiply(tmpQ2.invert())
    rotateBoneWorld(rig.b.neck, qPart.slerpQuaternions(IDENTITY, qFull, 0.35))
    rotateBoneWorld(rig.b.head, qPart.slerpQuaternions(IDENTITY, qFull, 0.65))
    // eyes lead the head a little
    tmpE.set(-s.look.pitch * 0.35 * s.look.w, s.look.yaw * 0.3 * s.look.w, 0)
    tmpQ.setFromEuler(tmpE)
    g.getWorldQuaternion(tmpQ2)
    qFull.copy(tmpQ2).multiply(tmpQ).multiply(tmpQ2.invert())
    rotateBoneWorld(rig.b.eyeL, qFull)
    rotateBoneWorld(rig.b.eyeR, qFull)
  })

  return (
    <>
      <group ref={group}>
        <primitive object={scene} />
      </group>
      <group ref={badge} visible={false} renderOrder={-1}>
        <mesh material={badgeFill} renderOrder={-2}>
          <circleGeometry args={[0.56, 64]} />
        </mesh>
        <mesh material={badgeRing} renderOrder={-1}>
          <ringGeometry args={[0.56, 0.59, 64]} />
        </mesh>
      </group>
    </>
  )
}
