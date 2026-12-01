import { useId } from 'react'
import { siGithub, type SimpleIcon } from 'simple-icons'

export function BrandIcon({ icon, color, size = 24, className }: { icon: SimpleIcon; color?: string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
      <path d={icon.path} style={{ fill: color ?? 'currentColor' }} />
    </svg>
  )
}

export function GithubIcon({ size = 18, className }: { size?: number; className?: string }) {
  return <BrandIcon icon={siGithub} size={size} className={className} />
}

/** Hand-drawn "in" mark (the official logo isn't in the icon sets we ship). */
export function LinkedinIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
      <rect x="2.2" y="2.2" width="19.6" height="19.6" rx="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="7.6" cy="7.7" r="1.35" fill="currentColor" />
      <rect x="6.4" y="10.1" width="2.4" height="7.4" rx="0.6" fill="currentColor" />
      <path
        d="M11 10.1h2.3v1.05c.55-.8 1.5-1.25 2.6-1.25 2 0 3.1 1.3 3.1 3.6v4h-2.4v-3.7c0-1.15-.5-1.8-1.5-1.8-1 0-1.7.7-1.7 1.9v3.6H11z"
        fill="currentColor"
      />
    </svg>
  )
}

/* AK monogram: the A and K share one stem, and a ringed orbit (with its planet) wraps the pair.
   The orbit's back half passes behind the letters, its front half in front of them.
   One drawing, three looks (styled in index.css under "Logo"):
   - space (dark):      glowing orbit, a few stars; "cut" strokes in the tile colour open the depth gaps
   - blueprint (light): ink line-work on gridded paper, dashed orbit, crop marks, a drafted hollow planet
   - comic (any theme): inked outlines and a hard drop shadow instead of cuts, on a halftone yellow panel
   Elements tagged lv-space / lv-plan / lv-comic / lv-cut only render in the look they belong to. */
const LETTERS = 'M11.5 36 23 12v24M23 26 36 12M27.5 21.2 37 36'
const ORBIT = 'translate(24 27) rotate(-16)'
const ORBIT_BACK = 'M-19 0A19 6.2 0 0 1 19 0'
const ORBIT_FRONT = 'M19 0A19 6.2 0 0 1-19 0'
/** The stretch of the front arc that crosses the letters (cut only there, so the ring's ends stay joined). */
const ORBIT_FRONT_MID = 'M17.2 2.6A19 6.2 0 0 1-17.2 2.6'
const PLANET = { cx: 15.6, cy: 3.6 }

export function LogoMark({ size = 36, className = '' }: { size?: number; className?: string }) {
  const gradient = `logo-ink-${useId().replace(/[^\w-]/g, '')}`
  return (
    <span className={`logo-badge ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 48 48" width="100%" height="100%" focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id={gradient} x1="11" y1="12" x2="37" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0" style={{ stopColor: 'var(--logo-ink-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--logo-ink-b)' }} />
          </linearGradient>
        </defs>

        <g className="lv-space logo-stars">
          <circle cx="8.5" cy="11" r="0.8" />
          <circle cx="40.5" cy="9" r="0.6" />
          <circle cx="40" cy="40.5" r="0.7" />
        </g>
        <path className="lv-plan logo-marks" d="M5 9V5h4M39 5h4v4M43 39v4h-4M9 43H5v-4" />

        <g transform={ORBIT}>
          <path className="lv-space logo-glow" d={ORBIT_BACK} />
          <path className="lv-comic logo-line" d={ORBIT_BACK} strokeWidth="4.6" />
          <path className="logo-orbit" d={ORBIT_BACK} />
        </g>

        <path className="lv-comic logo-line" d={LETTERS} strokeWidth="7.6" transform="translate(1.8 1.8)" />
        <path className="lv-comic logo-line" d={LETTERS} strokeWidth="7.6" />
        <path className="lv-cut logo-cut" d={LETTERS} strokeWidth="7" />
        <path d={LETTERS} stroke={`url(#${gradient})`} strokeWidth="4.2" />

        <g transform={ORBIT}>
          <path className="lv-cut logo-cut" d={ORBIT_FRONT_MID} strokeWidth="4.6" strokeLinecap="butt" />
          <path className="lv-space logo-glow" d={ORBIT_FRONT} />
          <path className="lv-comic logo-line" d={ORBIT_FRONT} strokeWidth="4.6" />
          <path className="logo-orbit" d={ORBIT_FRONT} />
          <circle className="lv-cut logo-cut-fill" {...PLANET} r="4.5" />
          <circle className="logo-planet" {...PLANET} r="3.1" />
          <circle className="lv-plan logo-planet-core" {...PLANET} r="0.8" />
        </g>
      </svg>
    </span>
  )
}
