import { useRef, type PointerEvent } from 'react'
import { m, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion'
import { MapPin } from 'lucide-react'
import { journey } from '../data/experience'
import { profile } from '../data/profile'
import { useCoreAnchor } from '../hooks/useCoreAnchor'
import { useFinePointer, useIsDesktop } from '../hooks/useMediaQuery'
import { prefersReducedMotion } from '../lib/env'
import { ScrubText } from '../components/ui/ScrubText'
import { SectionHeader, serif } from '../components/ui/SectionHeader'

const ease = [0.16, 1, 0.3, 1] as const

/** Holographic "AK" monogram standing in for a photo. Strokes draw in, the tile tilts toward the pointer. */
function Monogram() {
  const fine = useFinePointer()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 160, damping: 16 })
  const sry = useSpring(ry, { stiffness: 160, damping: 16 })
  const sheen = useTransform(sry, (v) => `${50 + v * 4}% ${50 - v * 2}%`)

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!fine || prefersReducedMotion()) return
    const r = e.currentTarget.getBoundingClientRect()
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 22)
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 22)
  }
  const reset = () => {
    rx.set(0)
    ry.set(0)
  }

  const draw = (delay: number) => ({
    initial: { pathLength: 0, opacity: 0 },
    whileInView: { pathLength: 1, opacity: 1 },
    viewport: { once: true },
    transition: { duration: 1.4, ease, delay },
  })

  return (
    <m.div
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 700 }}
      className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-3xl border border-white/10 bg-[linear-gradient(145deg,#1a1240,#0a0816)] shadow-[0_20px_60px_-20px_rgba(124,58,237,0.7)] sm:w-28"
      role="img"
      aria-label={`${profile.initials} monogram`}
    >
      <m.div
        aria-hidden="true"
        className="absolute inset-0 opacity-60 mix-blend-screen"
        style={{
          backgroundImage:
            'conic-gradient(from 210deg at 50% 50%, #7c3aed, #2de2f0, #e879f9, #4c8dff, #7c3aed)',
          backgroundSize: '220% 220%',
          backgroundPosition: sheen,
          maskImage: 'radial-gradient(circle at 30% 20%, #000 0%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(circle at 30% 20%, #000 0%, transparent 70%)',
        }}
      />
      <svg viewBox="0 0 120 120" className="absolute inset-0" aria-hidden="true">
        <defs>
          <linearGradient id="mono-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c4a2ff" />
            <stop offset="1" stopColor="#2de2f0" />
          </linearGradient>
        </defs>
        <m.ellipse
          cx="60"
          cy="62"
          rx="52"
          ry="15"
          fill="none"
          stroke="rgba(45,226,240,0.35)"
          strokeWidth="1"
          transform="rotate(-18 60 62)"
          {...draw(0.1)}
        />
        <g fill="none" stroke="url(#mono-g)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <m.path d="M20 92 L42 30 L64 92" {...draw(0.2)} />
          <m.path d="M29 72 L55 72" {...draw(0.5)} />
          <m.path d="M78 30 L78 92" {...draw(0.35)} />
          <m.path d="M102 30 L79 64 L103 92" {...draw(0.6)} />
        </g>
        <circle cx="108" cy="46" r="3" fill="#2de2f0">
          <animate attributeName="opacity" values="1;0.3;1" dur="2.6s" repeatCount="indefinite" />
        </circle>
      </svg>
      <div aria-hidden="true" className="scanlines absolute inset-0 opacity-40" />
    </m.div>
  )
}

function Journey() {
  const ref = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 78%', 'end 55%'] })
  const fill = useSpring(scrollYProgress, { stiffness: 90, damping: 24 })

  return (
    <div className="mt-20">
      <p className="eyebrow mb-8">The learning arc</p>
      <ol ref={ref} className="relative space-y-10 pl-10">
        <span aria-hidden="true" className="absolute top-2 bottom-2 left-[7px] w-px bg-white/10" />
        <m.span
          aria-hidden="true"
          style={{ scaleY: fill }}
          className="absolute top-2 bottom-2 left-[7px] w-px origin-top bg-gradient-to-b from-violet via-cyan to-cyan shadow-[0_0_12px_rgba(45,226,240,0.6)]"
        />
        {journey.map((step, i) => (
          <m.li
            key={step.year + step.title}
            className="relative"
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '0px 0px -15% 0px' }}
            transition={{ duration: 0.9, ease, delay: i * 0.05 }}
          >
            <span
              aria-hidden="true"
              className="absolute top-[0.45rem] -left-10 grid h-[15px] w-[15px] place-items-center rounded-full border border-cyan/60 bg-void"
            >
              <span className="h-[5px] w-[5px] rounded-full bg-cyan" />
            </span>
            <div className="flex flex-col gap-1 sm:flex-row sm:gap-8">
              <span className="w-16 shrink-0 font-display text-xl font-bold text-fg">{step.year}</span>
              <div>
                <h3 className="text-[1.05rem] font-medium text-fg">{step.title}</h3>
                <p className="mt-0.5 font-mono text-[11px] tracking-[0.14em] text-cyan/80 uppercase">{step.place}</p>
                <p className="mt-2 max-w-[48ch] text-[0.95rem] leading-relaxed text-muted">{step.detail}</p>
              </div>
            </div>
          </m.li>
        ))}
      </ol>
    </div>
  )
}

const FACTS = [
  { k: 'Based in', v: profile.location },
  { k: 'Currently', v: `${profile.current.role} @ ${profile.current.company}` },
  { k: 'Education', v: profile.education },
  { k: 'Speaks', v: profile.languages.join(' · ') },
]

export function About() {
  const isDesktop = useIsDesktop()
  const anchor = useCoreAnchor('about')

  return (
    <section
      id="about"
      data-section="about"
      aria-labelledby="about-title"
      tabIndex={-1}
      className="relative py-28 outline-none md:py-40"
    >
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionHeader
            index="01"
            eyebrow="About me"
            id="about-title"
            title={[{ text: 'The human' }, { text: 'behind', className: serif }, { text: 'the code.' }]}
          />

          {!isDesktop && <div ref={anchor} aria-hidden="true" className="mx-auto my-12 aspect-square w-[64vw] max-w-[320px]" />}

          <m.article
            className="glass mt-10 rounded-[28px] p-6 sm:p-9 lg:mt-14"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -10% 0px' }}
            transition={{ duration: 1.1, ease }}
          >
            <div className="flex items-center gap-5">
              <Monogram />
              <div>
                <p className="font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">{profile.name}</p>
                <p className="mt-1 text-sm text-muted">
                  {profile.current.role} · {profile.current.company}
                </p>
                <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-dim uppercase">
                  <MapPin size={12} aria-hidden="true" className="text-cyan" />
                  {profile.location}
                </p>
              </div>
            </div>

            <ScrubText
              text={profile.summary}
              className="mt-9 text-[clamp(1.2rem,1.9vw,1.6rem)] leading-[1.45] font-light text-fg"
            />

            <dl className="mt-9 grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-2">
              {FACTS.map((f) => (
                <div key={f.k} className="bg-ink/80 px-5 py-4">
                  <dt className="font-mono text-[10.5px] tracking-[0.18em] text-dim uppercase">{f.k}</dt>
                  <dd className="mt-1.5 text-[0.95rem] text-fg">{f.v}</dd>
                </div>
              ))}
            </dl>
          </m.article>

          <Journey />
        </div>

        {isDesktop && (
          <div className="lg:col-span-5">
            <div className="sticky top-[12vh] h-[76vh]">
              <div ref={anchor} aria-hidden="true" className="absolute inset-x-[4%] top-[6%] bottom-[16%]" />
              <p className="eyebrow absolute right-0 bottom-0 text-right">
                Fig. 01
                <br />
                <span className="text-dim">Engineering shell · creative core</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
