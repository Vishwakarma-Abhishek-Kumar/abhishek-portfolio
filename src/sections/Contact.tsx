import { useId, useState, type FormEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ArrowUpRight, Check, Copy, Download, FileText, Mail, Send } from 'lucide-react'
import { profile } from '../data/profile'
import { useCoreAnchor } from '../hooks/useCoreAnchor'
import { useUniverse } from '../store/universe'
import { GithubIcon, LinkedinIcon } from '../components/ui/Icons'
import { MagneticButton } from '../components/ui/MagneticButton'
import { SectionHeader, serif } from '../components/ui/SectionHeader'

const ease = [0.16, 1, 0.3, 1] as const
const INTENTS = ['Full-time role', 'Freelance project', 'Collaboration', 'Just saying hi'] as const
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000)
    } catch {
      setCopied(null)
    }
  }
  return { copied, copy }
}

/** The portal itself is a link: hover to spin it up, click to open an email. */
function PortalLink() {
  const anchor = useCoreAnchor('contact')
  const setHover = useUniverse((s) => s.setPortalHover)
  const [hover, setLocalHover] = useState(false)
  const on = () => {
    setHover(true)
    setLocalHover(true)
  }
  const off = () => {
    setHover(false)
    setLocalHover(false)
  }

  return (
    <a
      ref={anchor}
      href={`mailto:${profile.email}`}
      onPointerEnter={on}
      onPointerLeave={off}
      onFocus={on}
      onBlur={off}
      data-cursor="view"
      data-cursor-label="Enter"
      aria-label={`Step through the portal: email ${profile.email}`}
      className="relative mx-auto mt-14 grid aspect-square w-[min(78vw,440px)] place-items-center rounded-full lg:mx-0"
    >
      <span
        aria-hidden="true"
        className={`relative font-mono text-[11px] tracking-[0.3em] text-fg uppercase transition-all duration-500 ${hover ? 'scale-110 opacity-100' : 'opacity-60'}`}
      >
        Step through
      </span>
    </a>
  )
}

interface Errors {
  name?: string
  email?: string
  message?: string
}

function ContactForm() {
  const uid = useId()
  const burst = useUniverse((s) => s.burstPortal)
  const [values, setValues] = useState({ name: '', email: '', message: '', intent: INTENTS[0] as string })
  const [errors, setErrors] = useState<Errors>({})
  const [sent, setSent] = useState(false)
  const { copied, copy } = useCopy()

  const validate = (v = values): Errors => {
    const e: Errors = {}
    if (v.name.trim().length < 2) e.name = 'Please tell me your name.'
    if (!EMAIL_RE.test(v.email.trim())) e.email = 'That email doesn’t look right.'
    if (v.message.trim().length < 10) e.message = 'A sentence or two helps (10+ characters).'
    return e
  }

  const subject = `[Portfolio] ${values.intent} — ${values.name.trim()}`
  const body = `${values.message.trim()}\n\n— ${values.name.trim()}\n${values.email.trim()}`

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) {
      const first = (Object.keys(found) as (keyof Errors)[])[0]
      document.getElementById(`${uid}-${first}`)?.focus()
      return
    }
    burst()
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setSent(true)
  }

  const field = (key: 'name' | 'email', label: string, type: string, autoComplete: string) => (
    <div>
      <label htmlFor={`${uid}-${key}`} className="font-mono text-[10.5px] tracking-[0.16em] text-muted uppercase">
        {label}
      </label>
      <input
        id={`${uid}-${key}`}
        type={type}
        autoComplete={autoComplete}
        value={values[key]}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
        onBlur={() => errors[key] && setErrors({ ...errors, [key]: validate()[key] })}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `${uid}-${key}-err` : undefined}
        className="mt-2 w-full rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3.5 text-fg placeholder:text-dim transition-colors focus:border-cyan/60 focus:bg-white/[0.06] focus:outline-none aria-[invalid=true]:border-danger/70"
      />
      {errors[key] && (
        <p id={`${uid}-${key}-err`} className="mt-1.5 text-[13px] text-danger">
          {errors[key]}
        </p>
      )}
    </div>
  )

  return (
    <div className="glass relative overflow-hidden rounded-[28px] p-6 sm:p-8">
      <AnimatePresence mode="wait" initial={false}>
        {sent ? (
          <m.div
            key="sent"
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease }}
            className="py-6"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-cyan/15 text-cyan">
              <Check size={22} aria-hidden="true" />
            </span>
            <p className="mt-6 font-display text-3xl font-bold tracking-[-0.02em]">Transmission ready.</p>
            <p className="mt-3 max-w-[46ch] text-muted">
              Your email app should now be open with everything filled in. Just hit send. If nothing opened, copy the
              message and send it to <span className="text-fg">{profile.email}</span>.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <MagneticButton
                variant="ghost"
                size="sm"
                onClick={() => copy('msg', `To: ${profile.email}\nSubject: ${subject}\n\n${body}`)}
                icon={copied === 'msg' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              >
                {copied === 'msg' ? 'Copied' : 'Copy message'}
              </MagneticButton>
              <MagneticButton
                variant="quiet"
                size="sm"
                onClick={() => {
                  setValues({ name: '', email: '', message: '', intent: INTENTS[0] })
                  setSent(false)
                }}
              >
                Write another
              </MagneticButton>
            </div>
          </m.div>
        ) : (
          <m.form
            key="form"
            noValidate
            onSubmit={onSubmit}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4 }}
            className="space-y-6"
            aria-label="Contact form"
          >
            <fieldset>
              <legend className="font-mono text-[10.5px] tracking-[0.16em] text-muted uppercase">I&apos;m reaching out about</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {INTENTS.map((intent) => (
                  <label key={intent} className="cursor-pointer">
                    <input
                      type="radio"
                      name="intent"
                      value={intent}
                      checked={values.intent === intent}
                      onChange={() => setValues({ ...values, intent })}
                      className="peer sr-only"
                    />
                    <span className="block rounded-full border border-white/12 px-4 py-2 text-[13px] text-muted transition-colors peer-checked:border-cyan/70 peer-checked:bg-cyan/10 peer-checked:text-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan hover:text-fg">
                      {intent}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              {field('name', 'Your name', 'text', 'name')}
              {field('email', 'Your email', 'email', 'email')}
            </div>

            <div>
              <label htmlFor={`${uid}-message`} className="font-mono text-[10.5px] tracking-[0.16em] text-muted uppercase">
                Your idea
              </label>
              <textarea
                id={`${uid}-message`}
                rows={5}
                value={values.message}
                onChange={(e) => setValues({ ...values, message: e.target.value })}
                onBlur={() => errors.message && setErrors({ ...errors, message: validate().message })}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? `${uid}-message-err` : undefined}
                placeholder="What are we building?"
                className="mt-2 w-full resize-y rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3.5 text-fg placeholder:text-dim transition-colors focus:border-cyan/60 focus:bg-white/[0.06] focus:outline-none aria-[invalid=true]:border-danger/70"
              />
              {errors.message && (
                <p id={`${uid}-message-err`} className="mt-1.5 text-[13px] text-danger">
                  {errors.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-[34ch] text-[13px] text-dim">Opens your email app with the message ready to send.</p>
              <MagneticButton type="submit" icon={<Send size={16} aria-hidden="true" />}>
                Send transmission
              </MagneticButton>
            </div>
          </m.form>
        )}
      </AnimatePresence>
    </div>
  )
}

function Channels() {
  const { copied, copy } = useCopy()
  const handle = profile.links.linkedin.replace(/\/$/, '').split('/').pop()
  const gh = profile.links.github.split('/').pop()
  const row =
    'group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-4 transition-colors hover:border-white/20 hover:bg-white/[0.05]'

  return (
    <ul className="space-y-3">
      <li className={row}>
        <Mail size={18} aria-hidden="true" className="shrink-0 text-cyan" />
        <a href={`mailto:${profile.email}`} className="min-w-0 flex-1">
          <span className="block font-mono text-[10px] tracking-[0.16em] text-dim uppercase">Email</span>
          <span className="block truncate text-fg">{profile.email}</span>
        </a>
        <button
          type="button"
          onClick={() => copy('email', profile.email)}
          aria-label={copied === 'email' ? 'Email address copied' : 'Copy email address'}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 text-muted transition-colors hover:text-fg"
        >
          {copied === 'email' ? <Check size={15} className="text-cyan" /> : <Copy size={15} />}
        </button>
      </li>
      <li>
        <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className={row}>
          <LinkedinIcon size={18} className="shrink-0 text-cyan" />
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[10px] tracking-[0.16em] text-dim uppercase">LinkedIn</span>
            <span className="block truncate text-fg">/in/{handle}</span>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </li>
      <li>
        <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className={row}>
          <GithubIcon size={18} className="shrink-0 text-cyan" />
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[10px] tracking-[0.16em] text-dim uppercase">GitHub</span>
            <span className="block truncate text-fg">@{gh}</span>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </li>
      <li>
        <a href={profile.resume.href} download={profile.resume.fileName} className={row}>
          <FileText size={18} aria-hidden="true" className="shrink-0 text-cyan" />
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[10px] tracking-[0.16em] text-dim uppercase">Resume</span>
            <span className="block truncate text-fg">Download PDF · 1 page</span>
          </span>
          <Download size={18} aria-hidden="true" className="text-muted transition-transform group-hover:translate-y-0.5" />
        </a>
      </li>
    </ul>
  )
}

export function Contact() {
  return (
    <section
      id="contact"
      data-section="contact"
      aria-labelledby="contact-title"
      tabIndex={-1}
      className="relative py-28 outline-none md:py-40"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-14 px-5 md:px-10 lg:grid-cols-12 lg:gap-16">
        <div className="min-w-0 lg:col-span-6">
          <SectionHeader
            index="05"
            eyebrow="Contact · Open a portal"
            id="contact-title"
            size="md"
            title={[{ text: 'Have an idea?' }, { text: "Let's build something" }, { text: 'extraordinary.', className: serif }]}
          />
          <PortalLink />
        </div>
        <div className="min-w-0 space-y-8 lg:col-span-6 lg:pt-4">
          <Channels />
          <ContactForm />
        </div>
      </div>
    </section>
  )
}
