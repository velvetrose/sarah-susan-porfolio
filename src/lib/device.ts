export type RenderMode = '3d' | 'poster'

type NavigatorExtras = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean; effectiveType?: string }
}

const mq = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches

export const prefersReducedMotion = () => mq('(prefers-reduced-motion: reduce)')
export const isCoarsePointer = () => mq('(pointer: coarse)') || !mq('(hover: hover)')
export const isNarrow = () => mq('(max-width: 767px)')

function hasWebGL2() {
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2')
  } catch {
    return false
  }
}

/**
 * Decide up-front whether to boot the 3D scene or show the static poster.
 * Override for testing with ?3d=1 or ?3d=0.
 */
export function detectRenderMode(): RenderMode {
  const q = new URLSearchParams(location.search).get('3d')
  if (q === '1') return '3d'
  if (q === '0') return 'poster'

  const n = navigator as NavigatorExtras
  const cores = n.hardwareConcurrency ?? 4
  const mem = n.deviceMemory ?? 4
  const saveData = !!n.connection?.saveData
  const slowNet = /(^|-)2g$/.test(n.connection?.effectiveType ?? '')
  const mobile = isCoarsePointer()

  if (!hasWebGL2() || saveData || slowNet) return 'poster'
  if (cores <= 2 || mem <= 2) return 'poster'
  if (mobile && (cores < 6 || mem < 4)) return 'poster'
  return '3d'
}
