/**
 * Smooth, kink-free organic blob paths. Points sit on a circle with a gently
 * varying radius and are joined with a closed Catmull-Rom spline (as cubic
 * Béziers), so every joint has a continuous tangent — no pinches or corners.
 */
function rand(seed: number) {
  let s = seed * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

export function blobPath(seed: number, { points = 6, wobble = 0.14, r = 80, cx = 0, cy = 0 } = {}) {
  const rnd = rand(seed)
  const pts: [number, number][] = []
  const phase = rnd() * Math.PI * 2
  for (let i = 0; i < points; i++) {
    const a = phase + (i / points) * Math.PI * 2
    const rr = r * (1 - wobble + rnd() * wobble * 2)
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr])
  }
  const p = (i: number) => pts[(i + points) % points]
  const f = (n: number) => n.toFixed(1)
  let d = `M${f(p(0)[0])},${f(p(0)[1])}`
  for (let i = 0; i < points; i++) {
    const [x0, y0] = p(i - 1)
    const [x1, y1] = p(i)
    const [x2, y2] = p(i + 1)
    const [x3, y3] = p(i + 2)
    // Catmull-Rom -> Bézier, tension 1/6 keeps curves round
    const c1x = x1 + (x2 - x0) / 6
    const c1y = y1 + (y2 - y0) / 6
    const c2x = x2 - (x3 - x1) / 6
    const c2y = y2 - (y3 - y1) / 6
    d += `C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(x2)},${f(y2)}`
  }
  return d + 'Z'
}
