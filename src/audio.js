import { wire, syncMix, mixDefaults, melody, synth, tapeSpeed } from './mix.js'
import { gravityDefaults, period, beats, impact } from './gravity.js'
import { TapeTransport, tapeDefaults } from './tape.js'
export const instruments = [
  'Chime',
  'Bell',
  'Pluck',
  'Bass',
  'Tom H',
  'Tom L',
  'Clave',
  'Rim',
  'Snap',
  'Clap',
  'Shaker',
  'Crash',
  'Kick',
  'Snare',
  'Hi-hat',
  'Open hat',
]
export const keys = '1234qwerasdfzxcv'.split('')
export const kits = [
  {
    name: 'Carbon',
    bpm: 124,
    pitch: 1,
    decay: 1,
    wave: 'sine',
    pattern: {
      12: [0, 4, 8, 12],
      13: [4, 12],
      14: [2, 6, 7, 10, 14],
      15: [6, 14],
      9: [12],
      7: [3, 11],
      3: [0, 3, 7, 10, 11, 14],
      2: [2, 6, 10, 15],
      0: [9],
    },
  },
  {
    name: 'Velvet',
    bpm: 88,
    pitch: 0.8,
    decay: 1.3,
    wave: 'triangle',
    pattern: {
      12: [0, 3, 7, 10],
      13: [4, 12],
      14: [0, 2, 4, 6, 7, 8, 10, 12, 14, 15],
      10: [3, 11, 13],
      3: [0, 7, 10],
      0: [2, 6, 14],
      2: [1, 5, 10, 13],
    },
  },
  {
    name: 'Neon',
    bpm: 138,
    pitch: 1.21,
    decay: 0.72,
    wave: 'sawtooth',
    pattern: {
      12: [0, 4, 8, 10, 12],
      9: [4, 12],
      15: [2, 6, 10, 14],
      14: [1, 3, 5, 7, 9, 11, 13, 15],
      6: [2, 5, 11],
      3: [2, 3, 6, 9, 10, 11, 14, 15],
      1: [0, 7, 12],
      5: [13],
    },
  },
  {
    name: 'Echo',
    bpm: 106,
    pitch: 0.91,
    decay: 1.5,
    wave: 'sine',
    pattern: {
      12: [0, 6, 8, 11],
      8: [4, 12],
      10: [2, 3, 7, 10, 11, 15],
      13: [12],
      5: [1, 9],
      7: [5, 14],
      0: [0, 5, 9, 12],
      2: [1, 6, 8, 14],
      3: [0, 6, 11],
    },
  },
]

export function pattern(kit) {
  return Array.from({ length: 16 }, (_, i) =>
    Array.from({ length: 16 }, (_, j) => kits[kit].pattern[i]?.includes(j) ?? false),
  )
}

export function initialState() {
  return {
    ...tapeDefaults,
    ...gravityDefaults,
    ...mixDefaults,
    kit: 0,
    name: kits[0].name,
    bpm: kits[0].bpm,
    tone: 0.55,
    volume: 0.7,
    grid: pattern(0),
    step: -1,
    playing: false,
    flashes: Array(16).fill(-100),
    muted: false,
  }
}

function output(ctx) {
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.ratio.value = 5
  limiter.attack.value = 0.002
  limiter.release.value = 0.15
  const gain = ctx.createGain()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  gain.connect(limiter).connect(analyser).connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const bus = { ctx, gain, noise, analyser, trace: new Float32Array(analyser.fftSize) }
  wire(bus)
  return bus
}

function drum(bus, state, id, t, step = 0) {
  const { ctx, noise, pulse: gain } = bus
  const kit = kits[state.kit]
  const pitch = kit.pitch * (0.74 + 0.48 * state.tone),
    tail = kit.decay
  const note = [0, 0, 7, 0, 3, 3, 7, 10, -2, -2, 5, -2, 3, 5, 10, 7][step]
  const root = 55 * Math.pow(2, note / 12) * pitch
  function envelope(source, start, level, length, cutoff = 0, type = 'lowpass') {
    const volume = ctx.createGain()
    volume.gain.setValueAtTime(0.0001, start)
    volume.gain.linearRampToValueAtTime(level, start + 0.003)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + length)
    if (cutoff > 0) {
      const filter = ctx.createBiquadFilter()
      filter.type = type
      filter.frequency.value = Math.min(19000, cutoff * pitch)
      source.connect(filter).connect(volume)
    } else source.connect(volume)
    volume.connect(gain)
    source.start(start)
    source.stop(start + length + 0.01)
  }
  function tone(hz, end, level, length, type = 'sine', cutoff = 0) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + Math.min(length * 0.47, 0.084))
    envelope(osc, t, level, length, cutoff)
  }
  function hiss(level, length, hz, type = 'highpass', delay = 0) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    envelope(src, t + delay, level, length, hz, type)
  }
  switch (id) {
    case 12:
      tone(162 * pitch, 47 * pitch, 0.98, 0.55 * tail)
      tone(400, 50, 0.4, 0.052)
      hiss(0.1, 0.037, 3500)
      break
    case 13:
      tone(238 * pitch, 147 * pitch, 0.42, 0.17)
      hiss(0.64, 0.3 * tail, 2650, 'bandpass')
      hiss(0.23, 0.19 * tail, 4800)
      break
    case 14:
    case 15:
    case 10:
    case 11:
      hiss(
        [0.2, 0.31, 0.25, 0.28][[10, 11, 14, 15].indexOf(id)] * (step % 2 ? 0.68 : 1),
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.11, 0.92, 0, 0, 0.073, 0.37][id] * tail,
        id === 10 ? 10000 : 6780,
      )
      break
    case 8:
    case 9:
      for (let j = 0; j < (id === 9 ? 3 : 1); j++)
        hiss(0.55, j === 2 ? 0.29 * tail : 0.1, 1480, 'bandpass', 0.012 * j)
      if (id === 8) tone(1100, 610, 0.25, 0.077)
      break
    case 7:
    case 6:
      tone(660 * pitch, 590 * pitch, 0.27, 0.09, 'triangle')
      tone(1530 * pitch, 1230 * pitch, 0.12, id === 6 ? 0.14 : 0.041)
      break
    case 5:
    case 4:
      tone(222 * pitch, (id === 5 ? 76 : 118) * pitch, 0.6, 0.47 * tail)
      break
    case 3:
      tone(root * 1.06, root, 0.48, 0.48 * tail, kit.wave, 580)
      tone(root * 2, root * 2, 0.11, 0.28, 'triangle', 580)
      break
    default: {
      const freq = root * [8, 6, 4][id]
      tone(freq, freq, 0.17, 0.58 * tail, kit.wave, 1400)
      tone(2.01 * freq, 2.01 * freq, 0.061, 0.21)
      if (id === 0) tone(freq * 3, freq * 3, 0.041, 0.5)
    }
  }
}

export class Transport {
  constructor(read, onStep) {
    this.read = read
    this.onStep = onStep
    this.timers = new Set()
  }
  init() {
    if (!this.bus) {
      this.bus = output(new AudioContext())
      this.tape = new TapeTransport(this.bus)
      syncMix(this.bus, this.read(), true)
    }
    if (this.bus.ctx.state === 'suspended') this.bus.ctx.resume()
    this.volume()
    return this.bus
  }
  sample() {
    const bus = this.bus
    if (!bus) return null
    bus.analyser.getFloatTimeDomainData(bus.trace)
    return bus.trace
  }
  volume() {
    if (!this.bus) return
    const s = this.read()
    syncMix(this.bus, s)
    if (s.ensemble) this.tape.retime(tapeSpeed(s, s.tapeDuration))
  }
  setWave(on) {
    this.waveOn = on
    if (on) this.clock()
    else this.silence('wave')
  }
  testEcho() {
    const bus = this.init()
    const wave = bus.ctx.createGain()
    wave.connect(bus.delay)
    wave.connect(bus.low)
    synth(
      { ctx: bus.ctx, wave },
      { ...this.read(), waveType: 2, release: 0.02 },
      19,
      bus.ctx.currentTime,
    )
  }
  note(id) {
    const bus = this.init()
    synth(bus, this.read(), id, bus.ctx.currentTime)
    this.onStep(null, [], id)
  }
  all(on) {
    this.stop()
    this.setGravity(false)
    this.setWave(false)
    this.tape?.stop()
    if (!on) return
    this.init()
    const s = this.read()
    this.tape.seek(0)
    this.tape.play(
      s.record,
      s.tapeAge,
      tapeSpeed(s, s.tapeDuration),
      this.bus.ctx.currentTime + 0.045,
    )
    this.pulseOn = this.waveOn = this.gravityOn = true
    this.clock(this.tape.start)
  }
  hit(id) {
    const bus = this.init()
    drum(bus, this.read(), id, bus.ctx.currentTime)
    this.onStep(null, [id])
  }
  get phase() {
    if (!this.loop || !this.bus) return 0
    const step = Math.max(0, this.nextStep - 1)
    return Math.max(0, step + 1 + (this.bus.ctx.currentTime - this.nextTime) / this.interval)
  }
  clock(when) {
    const bus = this.init()
    if (this.loop) return
    this.nextTime = when ?? bus.ctx.currentTime + 0.018
    this.nextStep = 0
    this.interval = 15 / this.read().bpm
    const schedule = () => {
      const now = bus.ctx.currentTime
      if (this.nextTime < now - 0.15) {
        this.nextStep += Math.ceil((now - this.nextTime) / this.interval)
        this.nextTime = now + 0.012
      }
      while (this.nextTime < now + 0.08) {
        const state = this.read(),
          current = this.nextStep % 16,
          t = this.nextTime
        const ids = []
        if (this.pulseOn)
          state.grid.forEach((track, id) => {
            if (track[current]) {
              drum(bus, state, id, t, current)
              ids.push(id)
            }
          })
        if (this.gravityOn)
          state.routes.forEach((path, i) => {
            if (current % period[i] === beats[i]) impact(bus, i, path, t)
          })
        const key = this.waveOn && current % 2 === 0 ? melody[current / 2] : null
        if (key !== null) synth(bus, state, key, t)
        const timer = setTimeout(
          () => {
            this.timers.delete(timer)
            if (this.pulseOn || this.waveOn) this.onStep(this.pulseOn ? current : null, ids, key)
          },
          Math.max(0, t - now) * 1000,
        )
        this.timers.add(timer)
        this.interval = 15 / state.bpm
        this.nextTime += this.interval
        this.nextStep++
      }
    }
    schedule()
    this.loop = setInterval(schedule, 24)
  }
  start() {
    this.pulseOn = true
    this.clock()
  }
  setGravity(on) {
    this.gravityOn = on
    if (on) this.clock()
    else this.silence('gravity')
  }
  silence(name) {
    if (!this.pulseOn && !this.gravityOn && !this.waveOn) {
      clearInterval(this.loop)
      this.loop = 0
      this.timers.forEach(clearTimeout)
      this.timers.clear()
    }
    if (!this.bus) return
    const old = this.bus[name],
      { ctx, gain } = this.bus
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.013)
    this.bus[name] = ctx.createGain()
    this.bus[name].connect(this.bus.channels[name].level)
    setTimeout(() => old.disconnect(), 120)
  }
  stop() {
    this.pulseOn = false
    this.silence('pulse')
  }
  close() {
    clearInterval(this.loop)
    this.timers.forEach(clearTimeout)
    if (this.bus && this.bus.ctx.state !== 'closed') this.bus.ctx.close()
  }
}

// Print the three repeating parts into discrete channels. Warm them up for
// a bar so the last notes of the pattern already ring on the downbeat.
async function printLoops(state, rate) {
  const step = 15 / state.bpm
  const frames = Math.round(16 * step * rate)
  const ctx = new OfflineAudioContext(3, frames * 2, rate)
  const bus = output(ctx)
  const merger = ctx.createChannelMerger(3)
  merger.connect(ctx.destination)
  const names = ['pulse', 'gravity', 'wave']
  names.forEach((name, i) => {
    bus[name].disconnect()
    bus[name].connect(merger, 0, i)
  })
  for (let i = 0; i < 32; i++) {
    if (state.patch[2])
      state.routes.forEach((path, lane) => {
        if (i % period[lane] === beats[lane]) impact(bus, lane, path, i * step)
      })
    if (state.patch[3] && i % 2 === 0) synth(bus, state, melody[(i / 2) % 8], i * step)
    if (state.patch[0])
      state.grid.forEach((track, id) => {
        if (track[i % 16]) drum(bus, state, id, i * step, i % 16)
      })
  }
  const stems = await ctx.startRendering()
  return names.map((name, i) => ({ name, samples: stems.getChannelData(i).subarray(frames) }))
}
export async function renderWave(state, full = false, buffers = []) {
  const sampleRate = 44100
  const step = 15 / state.bpm
  const bars = full ? 8 : 1
  const frames = Math.round(16 * step * sampleRate * bars)
  const ctx = new OfflineAudioContext(1, frames * 2, sampleRate)
  const bus = output(ctx)
  bus.gain.gain.value = state.volume
  if (!full)
    syncMix(
      bus,
      { ...state, muted: false, patch: [1, 0, 0, 0], low: 0.5, levels: [1, 0, 0, 0] },
      true,
    )
  if (full) {
    syncMix(bus, { ...state, muted: false }, true)
    if (state.patch[1]) {
      const tape = new TapeTransport(bus)
      tape.buffers = buffers.slice()
      const speed = tapeSpeed(state, state.tapeDuration)
      tape.offset =
        (state.tapeDuration - (((frames / sampleRate) * speed) % state.tapeDuration)) %
        state.tapeDuration
      tape.play(state.record, state.tapeAge, speed, 0)
    }
    for (const { name, samples } of await printLoops(state, sampleRate)) {
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(1, samples.length, sampleRate)
      src.buffer.copyToChannel(samples, 0)
      src.loop = true
      src.playbackRate.value = samples.length / (16 * step * sampleRate)
      src.connect(bus[name])
      src.start(0)
    }
  } else {
    for (let i = 0; i < 32; i++) {
      state.grid.forEach((track, id) => {
        if (track[i % 16]) drum(bus, state, id, i * step, i % 16)
      })
    }
  }
  const audio = await ctx.startRendering()
  const samples = audio.getChannelData(0).subarray(frames, frames * 2)
  const bytes = new ArrayBuffer(44 + frames * 2)
  const view = new DataView(bytes)
  function word(offset, s) {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
  }
  word(0, 'RIFF')
  view.setUint32(4, 36 + frames * 2, true)
  word(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  word(36, 'data')
  view.setUint32(40, frames * 2, true)
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  return new Blob([bytes], { type: 'audio/wav' })
}
