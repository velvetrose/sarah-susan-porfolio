import { useEffect, useRef, useState } from 'react'
import { profile, sections } from '../content'
import { scrollToId } from '../lib/motion'
import { live, useUI } from '../lib/store'
import { isCoarsePointer, prefersReducedMotion } from '../lib/device'
import { Close, ExternalDoc, Menu } from './Icons'

/* ------------------------------------------------------------------ Loader */
export function Loader() {
  const progress = useUI((s) => s.progress)
  const loaded = useUI((s) => s.loaded)
  const mode = useUI((s) => s.mode)
  const done = loaded || mode === 'poster'
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(t)
  }, [done])
  if (gone) return null
  return (
    <div
      className={`fixed inset-0 z-50 grid place-items-center bg-ink-900 transition-opacity duration-700 ${done ? 'pointer-events-none opacity-0' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={done ? 'Loaded' : `Loading, ${progress} percent`}
    >
      <div className="flex w-64 flex-col items-center gap-6">
        <div className="relative size-24">
          <div className="absolute inset-0 animate-[spin_3s_linear_infinite] rounded-[42%_58%_55%_45%/50%_45%_55%_50%] bg-sand-300/20" />
          <div className="absolute inset-3 animate-[spin_5s_linear_infinite_reverse] rounded-[55%_45%_40%_60%/45%_55%_45%_55%] bg-sand-300/40" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex items-baseline gap-0.5 font-display font-bold leading-none tabular-nums text-cream">
              <span className="text-2xl">{progress}</span>
              <span className="text-sm text-sand-300">%</span>
            </span>
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700" aria-hidden>
          <div className="h-full rounded-full bg-sand-300 transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
        <p className="text-sm text-muted">Sarah is getting ready…</p>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------- Nav */
export function Nav() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string>('hero')

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    scrollToId(id)
  }

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 md:px-8">
      <nav aria-label="Main" className="glass mx-auto flex max-w-6xl items-center justify-between rounded-full py-2 pr-2 pl-5">
        <a href="#hero" onClick={go('hero')} className="font-display text-lg font-bold tracking-tight text-cream">
          Sarah<span className="text-sand-300">.</span>
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {sections.slice(1).map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={go(s.id)}
                aria-current={active === s.id ? 'true' : undefined}
                className={`rounded-full px-3 py-2 text-sm transition-colors ${active === s.id ? 'bg-sand-300/15 text-sand-300' : 'text-muted hover:text-cream'}`}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="btn btn-primary !px-4 !py-2 text-sm">
            <ExternalDoc className="size-4" /> View resume<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-cream md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <Close className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>
      <div
        id="mobile-menu"
        hidden={!open}
        className="glass mx-auto mt-2 max-w-6xl rounded-[1.75rem] p-3 md:hidden"
      >
        <ul className="grid gap-1">
          {sections.slice(1).map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} onClick={go(s.id)} className="block rounded-2xl px-4 py-3 text-cream hover:bg-sand-300/10">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}

/* ---------------------------------------------------------------- Backdrop */
/**
 * Layered soft sandy-pink shapes behind the 3D canvas. Each layer has a depth:
 * GSAP moves it on scroll (deeper = slower) and the mouse nudges it on desktop.
 */
export function Backdrop() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (prefersReducedMotion() || isCoarsePointer()) return
    let raf = 0
    const cur = { x: 0, y: 0 }
    const tick = () => {
      const heroW = Math.max(0, 1 - scrollY / innerHeight) * 0.7 + 0.3
      cur.x += (live.pointer.x - cur.x) * 0.06
      cur.y += (live.pointer.y - cur.y) * 0.06
      ref.current?.querySelectorAll<HTMLElement>('[data-mouse]').forEach((el) => {
        const d = Number(el.dataset.mouse) * heroW
        el.style.translate = `${-cur.x * d}px ${cur.y * d}px`
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* far layer: huge, very soft */}
      <div data-depth="0.08" className="absolute inset-0">
        <div data-mouse="10" className="absolute -top-[15vh] -right-[10vw] size-[70vmax] rounded-full bg-sand-300/[0.07] blur-3xl" />
        <div data-mouse="10" className="absolute top-[110vh] -left-[20vw] size-[60vmax] rounded-full bg-sand-400/[0.06] blur-3xl" />
        <div data-mouse="10" className="absolute top-[260vh] right-[-15vw] size-[65vmax] rounded-full bg-sand-300/[0.06] blur-3xl" />
      </div>
      {/* mid layer: blobby rounded shapes */}
      <div data-depth="0.22" className="absolute inset-0">
        <div data-mouse="24" className="absolute top-[18vh] right-[8vw] size-[34vmin] rounded-[46%_54%_60%_40%/52%_40%_60%_48%] bg-sand-300/[0.13] blur-xl" />
        <div data-mouse="24" className="absolute top-[95vh] left-[6vw] size-[28vmin] rounded-[60%_40%_45%_55%/45%_55%_45%_55%] bg-sand-400/[0.12] blur-lg" />
        <div data-mouse="24" className="absolute top-[175vh] right-[20vw] size-[22vmin] rounded-[40%_60%_55%_45%/60%_40%_60%_40%] bg-sand-300/[0.12] blur-lg" />
        <div data-mouse="24" className="absolute top-[250vh] left-[30vw] size-[30vmin] rounded-[50%_50%_40%_60%/55%_45%_55%_45%] bg-sand-300/[0.1] blur-xl" />
      </div>
      {/* near layer: small crisp rings & pills */}
      <div data-depth="0.45" className="absolute inset-0">
        <div data-mouse="48" className="absolute top-[12vh] left-[46vw] size-16 rounded-full border-2 border-sand-300/30" />
        <div data-mouse="48" className="absolute top-[70vh] right-[6vw] h-10 w-24 rounded-full bg-sand-300/20" />
        <div data-mouse="48" className="absolute top-[130vh] left-[42vw] size-10 rounded-xl border-2 border-sand-300/25 rotate-12" />
        <div data-mouse="48" className="absolute top-[200vh] left-[8vw] size-20 rounded-full border-2 border-sand-300/20" />
        <div data-mouse="48" className="absolute top-[290vh] right-[12vw] h-8 w-20 rounded-full bg-sand-400/20" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Poster */
export function Poster() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[1] flex items-start justify-center md:items-end md:justify-end">
      <picture>
        <source media="(max-width: 767px)" srcSet={`${import.meta.env.BASE_URL}poster-mobile.png`} />
        <img
          src={`${import.meta.env.BASE_URL}poster.png`}
          alt="Stylised 3D character of Sarah with dark hair, round glasses and a red sweater, waving"
          className="mt-[11svh] h-[36svh] w-auto object-contain opacity-95 md:mt-0 md:mr-[6vw] md:h-[86vh]"
          decoding="async"
        />
      </picture>
    </div>
  )
}
