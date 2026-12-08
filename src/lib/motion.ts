import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { live } from './store'
import { isCoarsePointer, prefersReducedMotion } from './device'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4 })
  else el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  // move focus for keyboard / screen-reader users without a second jump
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

/** Lenis + GSAP ticker + pointer tracking. Returns a cleanup. */
export function initMotion(): () => void {
  const reduced = prefersReducedMotion()
  const cleanups: (() => void)[] = []

  if (!reduced) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 })
    lenis.on('scroll', (l: Lenis) => {
      ScrollTrigger.update()
      live.scrollVelocity = l.velocity * 60
    })
    const raf = (t: number) => lenis?.raf(t * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    cleanups.push(() => {
      gsap.ticker.remove(raf)
      lenis?.destroy()
      lenis = null
    })
  } else {
    // still track velocity for completeness (treadmill is disabled anyway)
    let last = scrollY
    let lastT = performance.now()
    const onScroll = () => {
      const now = performance.now()
      live.scrollVelocity = ((scrollY - last) / Math.max(1, now - lastT)) * 1000
      last = scrollY
      lastT = now
    }
    addEventListener('scroll', onScroll, { passive: true })
    cleanups.push(() => removeEventListener('scroll', onScroll))
  }

  // decay velocity when nothing scrolls (native touch momentum ends silently)
  const decay = setInterval(() => {
    live.scrollVelocity *= 0.6
    if (Math.abs(live.scrollVelocity) < 1) live.scrollVelocity = 0
  }, 120)
  cleanups.push(() => clearInterval(decay))

  if (!isCoarsePointer()) {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      live.pointer.x = (e.clientX / innerWidth) * 2 - 1
      live.pointer.y = -(e.clientY / innerHeight) * 2 + 1
      live.pointer.active = true
    }
    const onLeave = () => (live.pointer.active = false)
    addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    cleanups.push(() => {
      removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    })
  }

  return () => cleanups.forEach((c) => c())
}

/** Scroll reveals + outlined-type parallax + blob depth layers. */
export function initScrollEffects(root: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {}
  const ctx = gsap.context(() => {
    gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
      gsap.from(el, {
        y: 36,
        autoAlpha: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      })
    })
    gsap.utils.toArray<HTMLElement>('[data-reveal-stagger]').forEach((el) => {
      gsap.from(el.children, {
        y: 28,
        autoAlpha: 0,
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      })
    })
    // big outlined words drift slower than the content (and a little sideways)
    gsap.utils.toArray<HTMLElement>('[data-outline]').forEach((el) => {
      const dir = Number(el.dataset.outline ?? 1)
      gsap.fromTo(
        el,
        // small drift only, so the word never slides out of the viewport
        { yPercent: 30, x: () => -0.02 * innerWidth * dir },
        {
          yPercent: -30,
          x: () => 0.02 * innerWidth * dir,
          ease: 'none',
          scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
        },
      )
    })
    // fixed blob layers: deeper layers move less
    gsap.utils.toArray<HTMLElement>('[data-depth]').forEach((el) => {
      const depth = Number(el.dataset.depth)
      gsap.to(el, {
        y: () => -depth * innerHeight * 1.6,
        ease: 'none',
        scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
      })
    })
    // timeline rail fills as you read
    const rail = document.querySelector<HTMLElement>('[data-rail]')
    if (rail)
      gsap.fromTo(
        rail,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: rail.parentElement, start: 'top 70%', end: 'bottom 60%', scrub: true },
        },
      )
  }, root)
  return () => ctx.revert()
}

export { gsap, ScrollTrigger }
