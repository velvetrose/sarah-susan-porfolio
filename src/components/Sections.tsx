import { useState, type ReactNode } from 'react'
import { certifications, education, experience, languages, phone, profile, disciplines, industries, skills, skillsAiNote, stats, strengths } from '../content'
import { scrollToId } from '../lib/motion'
import { TiltCard } from './TiltCard'
import { ArrowDown, Check, Copy, ExternalDoc, LinkedIn, Mail, Phone, Pin } from './Icons'
import { Flag } from './Flags'
import { blobPath } from '../lib/blob'

/**
 * Big outlined background word. Its size is derived from the word length so it
 * always fits inside the viewport (no clipped letters), and it sits on the side
 * opposite the text column. Parallax drift is small and kept inside the gutter.
 */
function OutlineWord({ word, side, dir = 1, className = '' }: { word: string; side: 'left' | 'right'; dir?: 1 | -1; className?: string }) {
  // ~0.62em per glyph for Bricolage ExtraBold; leave ~8vw of breathing room
  const fit = (92 / (word.length * 0.62)).toFixed(1)
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 z-0 flex justify-start overflow-visible px-4 md:px-[4vw] ${side === 'right' ? 'md:justify-end' : ''} ${className}`}>
      <span data-outline={dir} className="outline-word block" style={{ fontSize: `min(17vw, ${fit}vw, 15rem)` }}>
        {word}
      </span>
    </div>
  )
}

/** Layout shell: content sits opposite to where the character stands. */
function Section({
  id,
  side,
  outline,
  outlineDir = 1,
  children,
  className = '',
  labelledBy,
}: {
  id: string
  side: 'left' | 'right'
  outline: string
  outlineDir?: 1 | -1
  children: ReactNode
  className?: string
  labelledBy: string
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`relative px-4 pt-32 pb-16 outline-none md:px-8 md:py-32 ${className}`}>
      <OutlineWord word={outline} side={side === 'left' ? 'right' : 'left'} dir={outlineDir} className="top-8 md:top-16" />
      <div className="relative z-[2] mx-auto flex w-full max-w-6xl">
        <div className={`w-full md:w-[52%] ${side === 'right' ? 'md:ml-auto' : ''}`}>{children}</div>
      </div>
    </section>
  )
}

function Heading({ id, eyebrow, children }: { id: string; eyebrow: string; children: ReactNode }) {
  return (
    <header className="mb-10" data-reveal>
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h2 id={id} className="text-4xl leading-[1.05] font-bold text-cream md:text-6xl">
        {children}
      </h2>
    </header>
  )
}

/* -------------------------------------------------------------------- Hero */
export function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] items-end px-4 pt-[48svh] pb-12 outline-none md:items-center md:px-8 md:pt-28 md:pb-0"
    >
      <OutlineWord word="Hello" side="right" dir={-1} className="top-[16svh] md:top-[14vh]" />
      <div className="relative z-[2] mx-auto w-full max-w-6xl">
        <div className="max-w-xl">
          <p className="eyebrow mb-4 flex items-center gap-2" data-reveal>
            <Pin className="size-4" /> {profile.location}
          </p>
          <h1 id="hero-title" className="text-[2.75rem] leading-[0.95] font-extrabold text-cream sm:text-6xl md:text-7xl lg:text-8xl" data-reveal>
            Sarah <span className="text-sand-300">Susan</span> Abraham
          </h1>
          <p className="mt-4 font-display text-lg font-medium text-sand-100 md:mt-6 md:text-2xl" data-reveal>
            {profile.title}
          </p>
          <p className="mt-3 max-w-lg text-[0.95rem] leading-relaxed text-muted md:mt-4 md:text-lg" data-reveal>
            {profile.summary}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 md:mt-8" data-reveal>
            <a
              href="#projects"
              className="btn btn-primary"
              onClick={(e) => {
                e.preventDefault()
                scrollToId('projects')
              }}
            >
              See my work <ArrowDown className="size-4" />
            </a>
            <a href="#contact" className="btn btn-ghost" onClick={(e) => (e.preventDefault(), scrollToId('contact'))}>
              Get in touch
            </a>
          </div>
        </div>
      </div>
      <div aria-hidden className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs tracking-[0.2em] text-muted uppercase md:flex">
        Scroll
        <span className="h-10 w-6 rounded-full border border-cream/30 p-1">
          <span className="block size-1.5 animate-bounce rounded-full bg-sand-300 mx-auto mt-1" />
        </span>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------- About */
export function About() {
  return (
    <Section id="about" side="right" outline="About" labelledBy="about-title" className="md:min-h-[100svh] md:flex md:items-center">
      <Heading id="about-title" eyebrow="About me">
        Designer and developer, <span className="text-sand-300">in one person.</span>
      </Heading>
      <div className="glass rounded-[2rem] p-6 md:p-8" data-reveal>
        <p className="text-lg leading-relaxed text-cream/90">{profile.summary}</p>
        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.value} className="rounded-3xl bg-sand-300/[0.07] p-4">
              <dt className="sr-only">{s.unit} {s.label}</dt>
              <dd>
                <span className="block font-display text-4xl font-bold text-sand-300">{s.value}</span>
                <span className="mt-0.5 block font-display text-lg font-semibold text-cream">{s.unit}</span>
                <span className="mt-1 block text-sm leading-snug text-muted">{s.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-8" data-reveal>
        <h3 className="mb-3 text-lg font-semibold text-cream">Strengths</h3>
        <ul className="flex flex-wrap gap-2" data-reveal-stagger>
          {strengths.map((s) => (
            <li key={s} className="chip">
              {s}
            </li>
          ))}
        </ul>
        <h3 className="mt-8 mb-3 text-lg font-semibold text-cream">Languages</h3>
        <ul className="flex flex-wrap gap-2" data-reveal-stagger>
          {languages.map((l) => (
            <li key={l.name} className="chip gap-2 !pl-2">
              <Flag code={l.flag} label={l.country} />
                  {l.name}
                  {l.level && (
                    <span className="rounded-full bg-sand-300/20 px-2 py-0.5 text-xs font-semibold text-sand-100" title={`DELF ${l.level}`}>
                      {l.level}
                    </span>
                  )}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------ Skills */
export function Skills() {
  const groups = [
    { title: 'Design tools', items: skills.design },
    { title: 'Development', items: skills.development },
    { title: 'AI in my workflow', items: skills.ai, note: skillsAiNote },
  ]
  return (
    <Section id="skills" side="left" outline="Skills" outlineDir={-1} labelledBy="skills-title" className="md:min-h-[100svh] md:flex md:items-center">
      <Heading id="skills-title" eyebrow="Toolkit">
        What I work with
      </Heading>
      <div className="grid gap-6">
        {groups.map((g) => (
          <div key={g.title} className="glass rounded-[2rem] p-6 md:p-8" data-reveal>
            <h3 className="mb-4 text-xl font-semibold text-cream">{g.title}</h3>
            {'note' in g && g.note && <p className="-mt-2 mb-4 text-sm leading-relaxed text-muted">{g.note}</p>}
            <ul className="flex flex-wrap gap-2" data-reveal-stagger>
              {g.items.map((s) => (
                <li key={s} className="chip transition-colors hover:border-sand-300 hover:bg-sand-300/15">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}

/* -------------------------------------------------------------- Experience */
export function Experience() {
  return (
    <Section id="experience" side="right" outline="Journey" labelledBy="experience-title">
      <Heading id="experience-title" eyebrow="Experience">
        2022 → <span className="text-sand-300">today</span>
      </Heading>
      <ol className="relative ml-2 border-l border-cream/10 pl-8 md:pl-10">
        <span aria-hidden data-rail className="absolute top-0 -left-px h-full w-0.5 origin-top bg-sand-300" />
        {experience.map((r) => (
          <li key={r.title} className="relative mb-12 last:mb-0" data-reveal>
            <span aria-hidden className="absolute top-2 -left-[2.6rem] size-4 rounded-full border-4 border-ink-900 bg-sand-300 md:-left-[3.1rem]" />
            <div className="glass rounded-[2rem] p-6 md:p-8">
              <p className="text-sm font-semibold text-sand-300">{r.period}</p>
              <h3 className="mt-1 text-2xl font-bold text-cream">{r.title}</h3>
              <p className="text-muted">{r.company}</p>
              <ul className="mt-4 grid gap-3 text-[0.95rem] leading-relaxed text-cream/85">
                {r.points.map((p) => (
                  <li key={p} className="flex gap-3">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-sand-300" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/* -------------------------------------------------------------------- Work */
// soft, kink-free blobs; every shape sits fully inside its card header
const blobs = [11, 23, 37, 41, 53, 67, 79].map((seed) => blobPath(seed, { points: 7, wobble: 0.12, r: 70 }))

export function Projects() {
  return (
    <section id="projects" aria-labelledby="projects-title" className="relative px-4 pt-32 pb-16 outline-none md:px-8 md:py-32">
      <OutlineWord word="Work" side="right" className="top-8 md:top-16" />
      <div className="relative z-[2] mx-auto max-w-6xl">
        <div className="md:w-[68%]">
          <Heading id="projects-title" eyebrow="Work">
            The kind of work <span className="text-sand-300">I do</span>
          </Heading>
          <p className="-mt-4 mb-8 max-w-2xl text-lg leading-relaxed text-cream/85" data-reveal>
            Four disciplines, one person: I design products, build their front ends, create print and brand work, and develop WordPress sites.
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            {disciplines.map((d, i) => (
              <TiltCard key={d.title} className="glass flex flex-col overflow-hidden rounded-[2rem] hover:border-sand-300/40">
                <div aria-hidden className="relative h-24 overflow-hidden bg-gradient-to-br from-sand-300/15 via-sand-400/5 to-transparent">
                  <svg viewBox="-100 -100 200 200" className="absolute top-3 right-5 size-[4.5rem] text-sand-300/35 transition-transform duration-700 ease-out group-hover:scale-110 group-hover:rotate-12">
                    <path d={blobs[i % blobs.length]} fill="currentColor" />
                  </svg>
                  <svg viewBox="-100 -100 200 200" className="absolute top-10 right-20 size-9 text-sand-400/40 transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:-rotate-12">
                    <path d={blobs[(i + 3) % blobs.length]} fill="currentColor" />
                  </svg>
                  <span className="absolute bottom-3 left-6 font-display text-4xl font-extrabold text-cream/15">0{i + 1}</span>
                </div>
                <div className="flex flex-1 flex-col p-6 pt-4">
                  <h3 className="text-2xl font-bold text-cream transition-colors group-hover:text-sand-300">{d.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{d.description}</p>
                  <ul className="mt-5 flex flex-1 flex-wrap content-start gap-2" aria-label={`${d.title}: what I make`}>
                    {d.items.map((t) => (
                      <li key={t} className="rounded-full bg-sand-300/10 px-3 py-1 text-xs font-medium text-sand-100">
                        {t}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 border-t border-cream/10 pt-4 text-xs text-muted">
                    <span className="font-semibold text-cream/80">Tools: </span>
                    {d.tools.join(' · ')}
                  </p>
                </div>
                {/* make the whole card focusable for keyboard users (the character looks at it) */}
                <span
                  tabIndex={0}
                  className="absolute inset-0 rounded-[2rem]"
                  aria-label={`${d.title}: ${d.description} Includes ${d.items.join(', ')}. Tools: ${d.tools.join(', ')}.`}
                />
              </TiltCard>
            ))}
          </div>
          <div className="glass mt-6 rounded-[2rem] p-6 md:p-8" data-reveal>
            <h3 className="mb-4 text-xl font-semibold text-cream">Industries I've worked across</h3>
            <ul className="flex flex-wrap gap-2" data-reveal-stagger>
              {industries.map((i) => (
                <li key={i} className="chip">{i}</li>
              ))}
            </ul>
          </div>

        </div>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- Education */
export function EducationSection() {
  return (
    <Section id="education" side="right" outline="Learning" labelledBy="education-title" className="md:min-h-[100svh] md:flex md:items-center">
      <Heading id="education-title" eyebrow="Education">
        Always learning
      </Heading>
      <ol className="grid gap-5" data-reveal-stagger>
        {education.map((e) => (
          <li key={e.degree} className="glass rounded-[2rem] p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-xl leading-snug font-bold text-cream md:text-2xl">{e.degree}</h3>
              <span className="shrink-0 rounded-full bg-sand-300/15 px-3 py-1 font-display text-base font-bold text-sand-300 md:text-lg">
                {e.year}
              </span>
            </div>
            <p className="mt-2 text-base text-muted md:text-lg">{e.school}</p>
            <p className="mt-4 inline-block rounded-full border border-sand-300/30 px-3 py-1 text-sm font-semibold text-sand-100">{e.score}</p>
          </li>
        ))}
      </ol>
      <h3 className="mt-12 mb-5 font-display text-2xl font-bold text-cream md:text-3xl" data-reveal>
        Certifications
      </h3>
      <ul className="grid gap-4" data-reveal-stagger>
        {certifications.map((c) => (
          <li key={c.name} className="glass flex items-center gap-5 rounded-[2rem] p-6">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sand-300/15 text-sand-300">
              <CertIcon area={c.area} />
            </span>
            <div>
              <p className="text-lg leading-snug font-bold text-cream">{c.name}</p>
              {(c.issuer || c.year) && (
                <p className="mt-1 text-sm text-muted">{[c.issuer, c.year].filter(Boolean).join(' · ')}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function CertIcon({ area }: { area: 'design' | 'language' | 'graphic' }) {
  const p = { className: 'size-5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' } as const
  if (area === 'design')
    return (
      <svg {...p}>
        <rect x="3" y="4" width="18" height="14" rx="3" />
        <path d="M3 9h18M8 21h8" />
      </svg>
    )
  if (area === 'language')
    return (
      <svg {...p}>
        <path d="M4 5h8M8 3v2M6 5c0 4 2 7 6 8M10 5c0 3-2 6-6 8M13 21l4-9 4 9M14.5 18h5" />
      </svg>
    )
  return (
    <svg {...p}>
      <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.6 0-1.3-1-1.4-1-2.6 0-.9.7-1.3 1.6-1.3H16a5 5 0 0 0 5-5c0-4.2-4-7.5-9-7.5Z" />
      <circle cx="7.5" cy="11" r="1" />
      <circle cx="10" cy="7" r="1" />
      <circle cx="15" cy="7.5" r="1" />
    </svg>
  )
}

/* ----------------------------------------------------------------- Contact */
export function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
    } catch {
      const t = document.createElement('textarea')
      t.value = profile.email
      document.body.append(t)
      t.select()
      document.execCommand('copy')
      t.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative flex min-h-[100svh] flex-col px-4 pt-32 pb-36 outline-none md:px-8 md:pt-32 md:pb-0"
    >
      <OutlineWord word="Say hi" side="left" dir={-1} className="top-8 md:top-16" />
      <div className="relative z-[2] mx-auto flex w-full max-w-6xl flex-1 items-center">
        <div className="w-full md:w-[52%]">
          <Heading id="contact-title" eyebrow="Contact">
            I'd love to <span className="text-sand-300">hear from you.</span>
          </Heading>
          <div className="glass rounded-[2rem] p-6 md:p-8" data-reveal>
            <p className="text-sm text-muted">Email</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <a href={`mailto:${profile.email}`} className="font-display text-2xl font-bold break-all text-cream underline-offset-4 hover:text-sand-300 hover:underline md:text-3xl">
                {profile.email}
              </a>
              <button type="button" onClick={copy} className="btn btn-ghost !px-4 !py-2 text-sm" aria-describedby="copy-status">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? 'Copied' : 'Copy email'}
              </button>
              <span id="copy-status" role="status" aria-live="polite" className="sr-only">
                {copied ? 'Email address copied to clipboard' : ''}
              </span>
            </div>
            <p className="mt-6 text-sm text-muted">Phone</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <a href={`tel:${phone.tel}`} className="font-display text-2xl font-bold text-cream underline-offset-4 hover:text-sand-300 hover:underline md:text-3xl">
                {phone.display}
              </a>
              <a href={`tel:${phone.tel}`} className="btn btn-ghost !px-4 !py-2 text-sm">
                <Phone className="size-4" /> Call me
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <ExternalDoc className="size-4" /> View resume<span className="sr-only"> (PDF, opens in a new tab)</span>
              </a>
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                <LinkedIn className="size-4" /> LinkedIn<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <a href={`mailto:${profile.email}`} className="btn btn-ghost">
                <Mail className="size-4" /> Email me
              </a>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-muted">
              <Pin className="size-4 text-sand-300" /> {profile.location}
            </p>
          </div>
        </div>
      </div>
      <footer className="relative z-[2] mx-auto mt-16 flex w-full max-w-6xl flex-wrap justify-between gap-2 border-t border-cream/10 py-6 text-sm text-muted">
        <p>© {new Date().getFullYear()} {profile.name}</p>
        <p>{profile.title}</p>
      </footer>
    </section>
  )
}
