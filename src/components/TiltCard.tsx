import { useRef, type ReactNode } from 'react'
import { live } from '../lib/store'
import { isCoarsePointer, prefersReducedMotion } from '../lib/device'

const canTilt = () => !isCoarsePointer() && !prefersReducedMotion()

/** Card with a subtle 3D tilt + glare; also tells the character to look at it. */
export function TiltCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null)

  const lookAtMe = () => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    live.lookOverride = {
      x: ((r.left + r.width / 2) / innerWidth) * 2 - 1,
      y: -((r.top + r.height / 2) / innerHeight) * 2 + 1,
    }
  }
  const release = () => {
    live.lookOverride = null
    const el = ref.current
    if (el) {
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
  }
  const onMove = (e: React.PointerEvent) => {
    if (!canTilt() || e.pointerType !== 'mouse') return
    const el = ref.current!
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`)
    el.style.setProperty('--gy', `${(y + 0.5) * 100}%`)
  }

  return (
    <article
      ref={ref}
      onPointerEnter={lookAtMe}
      onPointerMove={onMove}
      onPointerLeave={release}
      onFocus={lookAtMe}
      onBlur={release}
      className={`group relative [transform:perspective(900px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] transition-transform duration-300 ease-out will-change-transform ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'radial-gradient(400px circle at var(--gx,50%) var(--gy,50%), rgb(242 184 166 / 0.14), transparent 60%)' }}
      />
      {children}
    </article>
  )
}
