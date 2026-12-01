/**
 * Everything is synthesised with the Web Audio API, so there are no audio files to ship.
 * Off by default; the AudioContext is created only after the user turns sound on (a user gesture).
 */
class SoundEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private droneNodes: AudioNode[] = []
  private noiseBuffer: AudioBuffer | null = null
  private whiteBuffer: AudioBuffer | null = null
  /** Separate bus for weather, so thunder plays even while the ambient hum is switched off. */
  private fx: GainNode | null = null
  private stormUntil = 0
  private lastTick = 0
  enabled = false

  private ensure() {
    if (this.ctx) return this.ctx
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctor()
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    this.ctx = ctx
    this.master = master

    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      // brown-ish noise: softer than white noise
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      data[i] = last * 3.5
    }
    this.noiseBuffer = buf

    const white = ctx.createBuffer(1, len, ctx.sampleRate)
    const wd = white.getChannelData(0)
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1
    this.whiteBuffer = white

    const fx = ctx.createGain()
    fx.gain.value = 1
    fx.connect(ctx.destination)
    this.fx = fx
    return ctx
  }

  /** Rain hiss for the length of a storm. Thunder is scheduled separately, after each flash. */
  async storm(durationMs: number) {
    const ctx = this.ensure()
    if (ctx.state === 'suspended') await ctx.resume()
    const t = ctx.currentTime
    const dur = durationMs / 1000
    this.stormUntil = Math.max(this.stormUntil, performance.now() + durationMs + 4500)

    const src = ctx.createBufferSource()
    src.buffer = this.whiteBuffer
    src.loop = true
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 600
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 6500
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.16, t + 1.1)
    g.gain.setValueAtTime(0.16, t + dur - 1.8)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(hp).connect(lp).connect(g).connect(this.fx!)
    src.start(t)
    src.stop(t + dur + 0.1)
    this.scheduleSuspend()
  }

  /** A crack followed by a long, uneven rumble. */
  thunder(strength = 1) {
    if (!this.ctx || !this.fx || !this.noiseBuffer) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(1400, t)
    lp.frequency.exponentialRampToValueAtTime(140, t + 0.7)
    lp.frequency.exponentialRampToValueAtTime(90, t + 3.5)
    const g = ctx.createGain()
    const peak = 1.1 * strength
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + 0.05)
    g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.45)
    g.gain.exponentialRampToValueAtTime(peak * 0.7, t + 0.9) // second roll
    g.gain.exponentialRampToValueAtTime(peak * 0.25, t + 1.8)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2)
    src.connect(lp).connect(g).connect(this.fx)
    src.start(t)
    src.stop(t + 4.3)
  }

  private scheduleSuspend() {
    window.setTimeout(() => {
      if (!this.enabled && performance.now() >= this.stormUntil) void this.ctx?.suspend()
    }, this.stormUntil - performance.now() + 50)
  }

  private startDrone() {
    const ctx = this.ctx!
    const master = this.master!
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 380
    filter.Q.value = 0.7

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.06
    lfoGain.gain.value = 160
    lfo.connect(lfoGain).connect(filter.frequency)

    const droneGain = ctx.createGain()
    droneGain.gain.value = 0.32
    filter.connect(droneGain).connect(master)

    const freqs: [number, OscillatorType, number][] = [
      [55, 'sine', 0.55],
      [82.41, 'sine', 0.35],
      [110.3, 'triangle', 0.12],
    ]
    const oscs = freqs.map(([f, type, g]) => {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = f
      o.detune.value = (Math.random() - 0.5) * 8
      const gain = ctx.createGain()
      gain.gain.value = g
      o.connect(gain).connect(filter)
      o.start()
      return o
    })

    const air = ctx.createBufferSource()
    air.buffer = this.noiseBuffer
    air.loop = true
    const airFilter = ctx.createBiquadFilter()
    airFilter.type = 'bandpass'
    airFilter.frequency.value = 900
    airFilter.Q.value = 0.6
    const airGain = ctx.createGain()
    airGain.gain.value = 0.05
    air.connect(airFilter).connect(airGain).connect(master)
    air.start()
    lfo.start()

    this.droneNodes = [...oscs, lfo, air]
  }

  async enable() {
    const ctx = this.ensure()
    if (ctx.state === 'suspended') await ctx.resume()
    if (this.droneNodes.length === 0) this.startDrone()
    const now = ctx.currentTime
    this.master!.gain.cancelScheduledValues(now)
    this.master!.gain.setTargetAtTime(0.5, now, 0.5)
    this.enabled = true
  }

  disable() {
    this.enabled = false
    if (!this.ctx || !this.master) return
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(0, now, 0.18)
    const ctx = this.ctx
    window.setTimeout(() => {
      if (!this.enabled && performance.now() >= this.stormUntil) void ctx.suspend()
    }, 900)
  }

  private blip(from: number, to: number, duration: number, volume: number, type: OscillatorType = 'sine') {
    if (!this.enabled || !this.ctx || !this.master) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(to, t + duration)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g).connect(this.master)
    o.start(t)
    o.stop(t + duration + 0.02)
  }

  tick() {
    const now = performance.now()
    if (now - this.lastTick < 70) return
    this.lastTick = now
    this.blip(1500, 2300, 0.05, 0.035)
  }

  click() {
    this.blip(620, 240, 0.12, 0.09, 'triangle')
  }

  whoosh() {
    if (!this.enabled || !this.ctx || !this.master || !this.noiseBuffer) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 1.4
    f.frequency.setValueAtTime(180, t)
    f.frequency.exponentialRampToValueAtTime(3200, t + 0.9)
    f.frequency.exponentialRampToValueAtTime(400, t + 1.7)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.75)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8)
    src.connect(f).connect(g).connect(this.master)
    src.start(t)
    src.stop(t + 1.9)
  }
}

export const sound = new SoundEngine()
