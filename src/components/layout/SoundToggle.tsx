import { sound } from '../../lib/sound'
import { useUniverse } from '../../store/universe'

/** Off by default. The equaliser bars double as the on/off indicator. */
export function SoundToggle() {
  const on = useUniverse((s) => s.soundOn)
  const setOn = useUniverse((s) => s.setSoundOn)

  const toggle = async () => {
    if (on) {
      sound.disable()
      setOn(false)
    } else {
      try {
        await sound.enable()
        setOn(true)
        sound.click()
      } catch {
        setOn(false)
      }
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Turn ambient sound off' : 'Turn ambient sound on'}
      className="glass flex h-10 items-center gap-2.5 rounded-full px-3.5 text-[11px] tracking-[0.18em] text-muted uppercase transition-colors hover:text-fg"
    >
      <span aria-hidden="true" className="flex h-3.5 items-end gap-[3px]">
        {[0.55, 1, 0.7, 0.4].map((h, i) => (
          <span
            key={i}
            className="w-[2px] origin-bottom rounded-full bg-cyan transition-[height] duration-300"
            style={{
              height: on ? `${h * 100}%` : '2px',
              animation: on ? `eq 0.9s ${i * 0.12}s ease-in-out infinite alternate` : 'none',
            }}
          />
        ))}
      </span>
      <span className="hidden font-mono sm:inline">{on ? 'Sound on' : 'Sound off'}</span>
    </button>
  )
}
