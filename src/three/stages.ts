import { sections } from '../content'

export type Clip = 'Idle' | 'Walk' | 'Wave' | 'HeadTilt'

/** One composition per section. Character is 1 unit tall, feet at y=0. */
export type Stage = {
  /** Character position on the floor (x, z) and facing (radians, 0 = camera). */
  pos: [number, number]
  rotY: number
  cam: [number, number, number]
  look: [number, number, number]
  /** One-shot clip to play when she arrives and settles here. */
  arrive?: 'Wave' | 'HeadTilt'
  /** Phones: she sits small in a round badge in the bottom-right corner. */
  dock?: boolean
}

/**
 * Layout per section, in *screen* terms so it holds on any width:
 *  sx   – horizontal spot as a fraction of the half-screen (-1 left … 1 right)
 *  z    – depth on the floor (+ toward camera)
 * Camera distance only varies a little between sections so the move from one
 * to the next reads as one continuous shot, not a cut.
 */
type Spot = { sx: number; z: number; rotY: number; camZ: number; camY: number; lookY: number; arrive?: 'Wave' | 'HeadTilt'; dock?: boolean }

const desktopSpots: Spot[] = [
  { sx: 0.5, z: 0, rotY: -0.3, camZ: 2.6, camY: 0.56, lookY: 0.52 }, // hero
  { sx: -0.55, z: 0.15, rotY: 0.35, camZ: 2.45, camY: 0.64, lookY: 0.58, arrive: 'HeadTilt' }, // about
  { sx: 0.55, z: -0.1, rotY: -0.45, camZ: 2.7, camY: 0.58, lookY: 0.52 }, // skills
  { sx: -0.58, z: -0.2, rotY: 0.4, camZ: 2.8, camY: 0.6, lookY: 0.5 }, // experience
  { sx: 0.7, z: -0.3, rotY: -0.5, camZ: 2.85, camY: 0.6, lookY: 0.5 }, // projects
  { sx: -0.55, z: 0, rotY: 0.35, camZ: 2.65, camY: 0.58, lookY: 0.52 }, // education
  { sx: 0.5, z: 0.15, rotY: -0.25, camZ: 2.5, camY: 0.6, lookY: 0.55, arrive: 'Wave' }, // contact
]

/**
 * Phones / portrait: she opens the page full size at the top (hero), then
 * shrinks into a small companion badge docked bottom-right while you read
 * (so she never covers or hides behind the content). She still waves from the
 * badge when you reach Contact.
 */
const portraitSpots: Spot[] = [0, 0, 0, 0, 0, 0, 0].map((sx, i) => ({
  sx,
  z: 0,
  rotY: i === 0 ? 0 : -0.35,
  camZ: 5,
  camY: 0.35,
  lookY: 0, // filled below
  arrive: desktopSpots[i].arrive,
  dock: i > 0,
}))
/** Camera distance while docked: she is ~16% of the screen height. */
const DOCK_DIST = 12

const TAN_HALF_FOV = Math.tan((30 / 2) * (Math.PI / 180)) // camera fov is 30°

function build(spots: Spot[], aspect: number, portrait: boolean): Stage[] {
  return spots.map((p) => {
    if (p.dock) {
      const h = 2 * DOCK_DIST * TAN_HALF_FOV
      const halfW = (h / 2) * aspect
      const ly = 0.44 * h // feet ~6% above the bottom edge
      const x = halfW - 0.7 // badge (r 0.55) fully on screen with a small margin
      return { pos: [x, 0], rotY: p.rotY, cam: [0, ly, DOCK_DIST], look: [0, ly, 0], arrive: p.arrive, dock: true }
    }
    const d = p.camZ - p.z // distance from camera to her
    const halfW = d * TAN_HALF_FOV * aspect
    let lookY = p.lookY
    if (portrait) {
      const h = 2 * d * TAN_HALF_FOV
      lookY = 1 + 0.12 * h - h / 2 // head ~12% below the top edge, clear of the nav
    }
    // keep her whole body on screen (she is ~0.4 wide)
    const x = Math.max(-halfW + 0.25, Math.min(halfW - 0.25, p.sx * halfW))
    return {
      pos: [x, p.z],
      rotY: p.rotY,
      cam: [x * 0.12, p.camY, p.camZ], // camera drifts slightly with her: a tracking shot
      look: [x * 0.12, lookY, 0],
      arrive: p.arrive,
    }
  })
}

let cache: { key: string; stages: Stage[] } | null = null
export function getStages(aspect: number): Stage[] {
  const portrait = aspect < 0.85
  const key = `${portrait}:${aspect.toFixed(3)}`
  if (cache?.key !== key) cache = { key, stages: build(portrait ? portraitSpots : desktopSpots, aspect, portrait) }
  return cache.stages
}

export const HERO_INDEX = 0

let els: HTMLElement[] = []

/**
 * Continuous stage value: 0 = hero … 6 = contact. Section i "arrives" as its
 * top travels from the bottom of the viewport to 30% from the top, so she
 * walks while the next section scrolls in and is settled by the time you read it.
 */
export function readStage(): number {
  if (els.length !== sections.length) {
    els = sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    if (els.length !== sections.length) return 0
  }
  const vh = window.innerHeight
  let s = 0
  for (let i = 1; i < els.length; i++) {
    const top = els[i].getBoundingClientRect().top
    const p = (vh - top) / (vh * 0.7)
    s += Math.min(1, Math.max(0, p))
  }
  return s
}
