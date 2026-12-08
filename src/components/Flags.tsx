/**
 * Small inline SVG flags (emoji flags don't render on Windows).
 * Rounded so they sit nicely inside the pill chips.
 */
type Code = 'gb' | 'in' | 'fr' | 'jp'

const flags: Record<Code, React.ReactNode> = {
  gb: (
    <>
      <rect width="60" height="40" fill="#012169" />
      <path d="M0,0 60,40 M60,0 0,40" stroke="#fff" strokeWidth="8" />
      <path d="M0,0 60,40 M60,0 0,40" stroke="#C8102E" strokeWidth="3" />
      <path d="M30,0V40 M0,20H60" stroke="#fff" strokeWidth="12" />
      <path d="M30,0V40 M0,20H60" stroke="#C8102E" strokeWidth="7" />
    </>
  ),
  in: (
    <>
      <rect width="60" height="40" fill="#fff" />
      <rect width="60" height="13.34" fill="#FF9933" />
      <rect y="26.66" width="60" height="13.34" fill="#138808" />
      <circle cx="30" cy="20" r="5" fill="none" stroke="#000080" strokeWidth="1.2" />
      <circle cx="30" cy="20" r="1" fill="#000080" />
      <path
        d="M30,15V25M25,20H35M26.5,16.5 33.5,23.5M33.5,16.5 26.5,23.5"
        stroke="#000080"
        strokeWidth="0.6"
      />
    </>
  ),
  fr: (
    <>
      <rect width="20" height="40" fill="#002654" />
      <rect x="20" width="20" height="40" fill="#fff" />
      <rect x="40" width="20" height="40" fill="#CE1126" />
    </>
  ),
  jp: (
    <>
      <rect width="60" height="40" fill="#fff" />
      <circle cx="30" cy="20" r="12" fill="#BC002D" />
    </>
  ),
}

export function Flag({ code, label }: { code: Code; label: string }) {
  return (
    <svg
      viewBox="0 0 60 40"
      className="h-4 w-6 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-cream/20"
      role="img"
      aria-label={`${label} flag`}
    >
      <clipPath id={`flag-${code}`}>
        <rect width="60" height="40" rx="6" />
      </clipPath>
      <g clipPath={`url(#flag-${code})`}>{flags[code]}</g>
    </svg>
  )
}
