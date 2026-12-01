import type { ReactNode } from 'react'
import { RevealText, type TextPart } from './RevealText'

interface Props {
  index: string
  eyebrow: string
  title: TextPart[]
  id: string
  size?: 'lg' | 'md'
  children?: ReactNode
  className?: string
}

export const serif = 'font-serif italic font-normal tracking-[-0.01em] text-aurora pr-[0.08em]'

const sizes = {
  lg: 'text-[clamp(2.6rem,6.6vw,6.2rem)]',
  md: 'text-[clamp(2.4rem,4.4vw,4.4rem)]',
}

export function SectionHeader({ index, eyebrow, title, id, size = 'lg', children, className = '' }: Props) {
  return (
    <header className={className}>
      <p className="eyebrow caption-box mb-6 flex items-center gap-3">
        <span className="text-cyan">{index}</span>
        <span aria-hidden="true" className="h-px w-10 bg-white/25" />
        <span>{eyebrow}</span>
      </p>
      <RevealText
        as="h2"
        id={id}
        parts={title}
        stagger={0.05}
        className={`font-display leading-[0.98] font-bold tracking-[-0.035em] text-fg ${sizes[size]}`}
      />
      {children}
    </header>
  )
}
