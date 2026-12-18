export const names = ['Pulse-01', 'Tape-02', 'Gravity', 'Wave-03']
export const colors = ['#ff6426', '#f1c367', '#8ecbff', '#96d9b5']
export const sources = ['pulse', 'tape', 'gravity', 'wave']
export const waveTypes = ['sawtooth', 'square', 'triangle']
export const typeNames = ['Пила', 'Меандр', 'Треугольник']
export const params = ['cutoff', 'release', 'delay', 'feedback', 'low', 'volume']
export const melody = [0, 7, 12, 15, 10, 7, 3, 5]
export const keyNotes = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23]
export const playing = (s) => s.playing || s.wavePlaying || s.gravityPlaying || s.tapePlaying
export const mixDefaults = {
  waveType: 0,
  cutoff: 0.47,
  release: 0.42,
  delay: 0.5,
  feedback: 0.46,
  low: 0.55,
  wavePlaying: false,
  key: -1,
  keyTime: -1,
  ensemble: false,
  echoBypass: false,
  patch: [1, 1, 2, 2],
  levels: [0.93, 0.64, 0.83, 0.72],
}

export function wire(bus) {
  const { ctx, gain } = bus
  const low = ctx.createBiquadFilter()
  low.type = 'lowshelf'
  low.frequency.value = 146
  low.connect(gain)
  const delay = ctx.createDelay(2)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 4200
  const feedback = ctx.createGain(),
    wet = ctx.createGain()
  delay.connect(filter)
  filter.connect(feedback).connect(delay)
  filter.connect(wet).connect(low)
  const channels = {}
  for (const channel of sources) {
    const level = ctx.createGain(),
      send = ctx.createGain()
    level.connect(low)
    level.connect(send).connect(delay)
    channels[channel] = { level, send }
    bus[channel] = ctx.createGain()
    bus[channel].connect(level)
  }
  Object.assign(bus, { channels, delay, feedback, low, wet })
}

export function syncMix(bus, s, snap = false) {
  const change = (p, v) => {
    if (snap) p.value = v
    else if (p.value !== v) p.setTargetAtTime(v, bus.ctx.currentTime, 0.018)
  }
  sources.forEach((name, i) => {
    const { level, send } = bus.channels[name]
    change(level.gain, s.patch[i] ? s.levels[i] : 0)
    change(send.gain, s.patch[i] === 2 ? 1 : 0)
  })
  change(bus.low.gain, (s.low - 0.5) * 22)
  change(bus.wet.gain, s.echoBypass ? 0 : 0.57)
  change(bus.feedback.gain, s.feedback * 0.81)
  change(bus.delay.delayTime, delaySeconds(s))
  change(bus.gain.gain, s.muted ? 0 : s.volume)
}
export const delaySeconds = (s) => ([0.25, 0.5, 0.75, 1, 1.5][Math.round(s.delay * 4)] * 60) / s.bpm
export const tapeSpeed = (s, duration) =>
  (s.bpm * duration) / (240 * Math.max(1, Math.round(duration / 2)))
export function synth(bus, state, note, t) {
  const { ctx, wave } = bus
  const cutoff = ctx.createBiquadFilter()
  cutoff.type = 'lowpass'
  cutoff.Q.value = 2.1
  const length = 0.19 + state.release * 0.97
  const hz = 110 * 2 ** (note / 12)
  cutoff.frequency.setValueAtTime(290 + state.cutoff ** 2 * 8100, t)
  cutoff.frequency.exponentialRampToValueAtTime(150 + state.cutoff * 600, t + 0.45 * length)
  const amp = ctx.createGain()
  amp.gain.setValueAtTime(0.00001, t)
  amp.gain.linearRampToValueAtTime(0.128, t + 0.018)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
  cutoff.connect(amp).connect(wave)
  for (const cents of [-6, 6]) {
    const osc = ctx.createOscillator()
    osc.type = waveTypes[state.waveType]
    osc.frequency.value = hz
    osc.detune.value = cents
    osc.connect(cutoff)
    osc.start(t)
    osc.stop(t + length + 0.01)
  }
}
