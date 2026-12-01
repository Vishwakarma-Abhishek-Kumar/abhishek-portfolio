import { useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../lib/env'
import { gsap } from '../../lib/scroll'

/** Paragraph whose words light up as you scroll through it (GSAP ScrollTrigger, scrubbed). */
export function ScrubText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !ref.current) return
    const ctx = gsap.context(() => {
      const words = ref.current!.querySelectorAll('[data-w]')
      gsap.fromTo(
        words,
        { opacity: 0.16 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: { trigger: ref.current, start: 'top 82%', end: 'bottom 52%', scrub: 0.6 },
        },
      )
    }, ref)
    return () => ctx.revert()
  }, [text])

  return (
    <p ref={ref} className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} data-w className="transition-none">
          {w}{' '}
        </span>
      ))}
    </p>
  )
}
