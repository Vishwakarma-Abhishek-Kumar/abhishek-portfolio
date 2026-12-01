import { useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { m, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { hasFinePointer, prefersReducedMotion } from '../../lib/env'
import { sound } from '../../lib/sound'

type Variant = 'primary' | 'ghost' | 'quiet'

interface Props {
  children: ReactNode
  variant?: Variant
  size?: 'md' | 'sm'
  href?: string
  external?: boolean
  /** With href: download the file (under this name) instead of navigating to it. */
  download?: string
  onClick?: (e: MouseEvent<HTMLElement>) => void
  type?: 'button' | 'submit'
  className?: string
  icon?: ReactNode
  ariaLabel?: string
  disabled?: boolean
}

const base =
  'group relative inline-flex select-none items-center justify-center gap-3 rounded-full font-medium tracking-wide transition-[background-color,border-color,box-shadow,color] duration-300 disabled:cursor-not-allowed disabled:opacity-50'

const variants: Record<Variant, string> = {
  primary:
    'btn-primary text-[#fff] bg-[radial-gradient(120%_140%_at_25%_0%,#b47cff_0%,#6d28d9_42%,#1d0f4a_100%)] shadow-[0_0_44px_-10px_rgba(162,89,255,0.85),inset_0_1px_0_rgba(255,255,255,0.28)] hover:shadow-[0_0_64px_-6px_rgba(162,89,255,0.95),inset_0_1px_0_rgba(255,255,255,0.35)]',
  ghost: 'btn-ghost text-fg border border-white/15 bg-white/[0.03] backdrop-blur-md hover:border-cyan/60 hover:bg-white/[0.07]',
  quiet: 'text-fg/90 hover:text-fg',
}

const sizes = { md: 'px-7 py-4 text-[0.92rem]', sm: 'px-5 py-2.5 text-[0.8rem]' }

/** Buttons and links that lean toward the pointer. Inert on touch and with reduced motion. */
export function MagneticButton({
  children,
  variant = 'primary',
  size = 'md',
  href,
  external,
  download,
  onClick,
  type = 'button',
  className = '',
  icon,
  ariaLabel,
  disabled,
}: Props) {
  const ref = useRef<HTMLElement | null>(null)
  const enabled = useRef(hasFinePointer() && !prefersReducedMotion())
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 240, damping: 17, mass: 0.5 })
  const sy = useSpring(y, { stiffness: 240, damping: 17, mass: 0.5 })
  const lx = useTransform(sx, (v) => v * 0.45)
  const ly = useTransform(sy, (v) => v * 0.45)

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!enabled.current || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * 0.32)
    y.set((e.clientY - (r.top + r.height / 2)) * 0.32)
  }
  const onLeave = () => {
    x.set(0)
    y.set(0)
  }
  const handleClick = (e: MouseEvent<HTMLElement>) => {
    sound.click()
    onClick?.(e)
  }

  const cls = `${base} ${variants[variant]} ${variant === 'quiet' ? '' : sizes[size]} ${className}`
  const inner = (
    <>
      {variant === 'primary' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        >
          <span className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-[transform,opacity] duration-700 ease-out group-hover:translate-x-[300%] group-hover:opacity-100" />
        </span>
      )}
      <m.span className="relative inline-flex items-center gap-3" style={{ x: lx, y: ly }}>
        {children}
        {icon}
      </m.span>
    </>
  )

  if (href) {
    return (
      <m.a
        ref={(el: HTMLAnchorElement | null) => {
          ref.current = el
        }}
        href={href}
        download={download}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        aria-label={ariaLabel}
        onClick={handleClick}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ x: sx, y: sy }}
        className={cls}
      >
        {inner}
      </m.a>
    )
  }
  return (
    <m.button
      ref={(el: HTMLButtonElement | null) => {
        ref.current = el
      }}
      type={type}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={handleClick}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ x: sx, y: sy }}
      className={cls}
    >
      {inner}
    </m.button>
  )
}
