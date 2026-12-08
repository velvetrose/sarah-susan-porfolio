import { useSyncExternalStore } from 'react'

/**
 * Hot, per-frame values live in `live` (mutated, never triggers React).
 * Rare UI state (loading, render mode) lives in a tiny subscribable store.
 */
export const live = {
  /** Pointer in NDC (-1..1), y up. */
  pointer: { x: 0, y: 0, active: false },
  /** Optional look target in NDC, e.g. the hovered project card. */
  lookOverride: null as null | { x: number; y: number },
  /** Smoothed scroll velocity in px/s. */
  scrollVelocity: 0,
  /** Make the character blink + wave (set by the 3D scene once loaded). */
  greet: null as null | (() => void),
}

type UIState = {
  progress: number
  loaded: boolean
  mode: '3d' | 'poster'
  introDone: boolean
}

let state: UIState = { progress: 0, loaded: false, mode: '3d', introDone: false }
const listeners = new Set<() => void>()

export const ui = {
  get: () => state,
  set(patch: Partial<UIState>) {
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export function useUI<T>(select: (s: UIState) => T): T {
  return useSyncExternalStore(ui.subscribe, () => select(ui.get()))
}
