import { Fragment } from 'react'
import { m } from 'framer-motion'

export interface TextPart {
  text: string
  className?: string
}

type Tag = 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div'

interface Props {
  parts: TextPart[] | string
  as?: Tag
  id?: string
  className?: string
  delay?: number
  stagger?: number
  /** Controlled mode (e.g. hero intro). Omit to reveal when scrolled into view. */
  show?: boolean
  tabIndex?: number
}

const ease = [0.16, 1, 0.3, 1] as const

/** Masked word-by-word rise. Words stay real text nodes, so screen readers and search see the sentence. */
export function RevealText({ parts, as = 'p', id, className, delay = 0, stagger = 0.06, show, tabIndex }: Props) {
  const list: TextPart[] = typeof parts === 'string' ? [{ text: parts }] : parts
  const MotionTag = m[as]
  const controlled = show !== undefined

  let index = 0
  const words = list.flatMap((part, pi) =>
    part.text
      .split(' ')
      .filter(Boolean)
      .map((word, wi) => ({ word, cls: part.className, key: `${pi}-${wi}`, i: index++ })),
  )

  return (
    <MotionTag
      id={id}
      className={className}
      tabIndex={tabIndex}
      initial="hidden"
      {...(controlled
        ? { animate: show ? 'show' : 'hidden' }
        : { whileInView: 'show', viewport: { once: true, margin: '0px 0px -12% 0px' } })}
    >
      {words.map(({ word, cls, key, i }) => (
        <Fragment key={key}>
          <span className="reveal-mask -mb-[0.1em] inline-block overflow-hidden pb-[0.1em] align-bottom">
            <m.span
              className={`inline-block will-change-transform ${cls ?? ''}`}
              variants={{
                hidden: { y: '110%', rotate: 2 },
                show: { y: '0%', rotate: 0, transition: { duration: 1, ease, delay: delay + i * stagger } },
              }}
            >
              {word}
            </m.span>
          </span>{' '}
        </Fragment>
      ))}
    </MotionTag>
  )
}
