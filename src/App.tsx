import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { Backdrop, Loader, Nav, Poster } from './components/Chrome'
import { About, Contact, EducationSection, Experience, Hero, Projects, Skills } from './components/Sections'
import { detectRenderMode } from './lib/device'
import { initMotion, initScrollEffects, ScrollTrigger } from './lib/motion'
import { ui, useUI } from './lib/store'

const Scene = lazy(() => import('./three/Scene'))
// Dev-only poster/OG capture tool; tree-shaken out of production builds.
const Capture = import.meta.env.DEV ? lazy(() => import('./three/Capture')) : null
const isCapture = !!Capture && new URLSearchParams(location.search).has('capture')

export default function App() {
  const mode = useUI((s) => s.mode)
  const main = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    ui.set({ mode: detectRenderMode() })
  }, [])

  useEffect(() => {
    const stopMotion = initMotion()
    const stopFx = initScrollEffects(main.current!)
    // If the model hasn't arrived in 20s (very slow network), stop waiting.
    const t = setTimeout(() => !ui.get().loaded && ui.set({ mode: 'poster' }), 20000)
    const onLoad = () => ScrollTrigger.refresh()
    addEventListener('load', onLoad)
    return () => {
      stopMotion()
      stopFx()
      clearTimeout(t)
      removeEventListener('load', onLoad)
    }
  }, [])

  if (isCapture && Capture)
    return (
      <Suspense fallback={null}>
        <Capture />
      </Suspense>
    )

  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-[60] -translate-y-20 rounded-full bg-sand-300 px-4 py-2 font-semibold text-ink-900 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Loader />
      <Backdrop />
      {mode === '3d' ? (
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      ) : (
        <Poster />
      )}
      <Nav />
      <main id="main" ref={main} className="relative">
        <Hero />
        <About />
        <Skills />
        <Experience />
        <Projects />
        <EducationSection />
        <Contact />
      </main>
    </>
  )
}
