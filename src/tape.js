export const records = [
  { name: 'Dusk Lines', root: 110, color: '#ff6726' },
  { name: 'Polar FM', root: 146.83, color: '#5cbbcb' },
  { name: 'Soft Focus', root: 130.81, color: '#c896d4' },
]

export const tapeDefaults = {
  record: 0,
  tapeName: records[0].name,
  tapePlaying: false,
  tapeAge: 0.36,
  tapeOffset: 0,
  tapeDuration: 16,
  door: false,
  tapeClock: 0,
}

export const stamp = (time) =>
  Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0')

// Eight bars at 120 BPM, rendered once, without network requests or sample files.
export function makeRecord(ctx, index) {
  const rate = 22050
  const buffer = ctx.createBuffer(1, rate * 16, rate)
  const data = buffer.getChannelData(0)
  let seed = 314159 + index
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 1073741823 - 1
  }
  function note(at, f, length, level, decay, drift = 0) {
    for (let i = 0; i < length * rate; i++) {
      const t = i / rate
      const phase = 2 * Math.PI * f * t + drift * (1 - Math.exp(-23 * t))
      const v = Math.sin(phase) + 0.23 * Math.sin(2.002 * phase) + 0.085 * Math.sin(3.01 * phase)
      data[(Math.round(at * rate) + i) % data.length] +=
        v * level * Math.min(1, t * 150) * Math.exp(-t * decay) * Math.min(1, (length - t) * 40)
    }
  }
  for (let bar = 0; bar < 8; bar++) {
    const root =
      records[index].root *
      2 **
        ([
          [0, 3, -5, -2],
          [0, -2, 5, 3],
          [0, 5, -2, -5],
        ][index][bar % 4] /
          12)
    const chord = [1, 1.1892, 1.4983, 2, 2.245]
    for (let k = 0; k < 4; k++) note(2 * bar + 0.02 * k, root * chord[k] * 2, 2.65, 0.051, 1.7)
    for (let n = 0; n < 8; n++) {
      const t = bar * 2 + n / 4
      if (n === 0 || n === 3 || n === 6) note(t, root / 2, 0.54, 0.18, 4.8)
      const key = chord[(n * (index + 1) + bar) % 5]
      if (n % 3 !== 1) {
        note(t, root * key * 4, 1, 0.076, 5 + index)
        note(t + 0.375, root * key * 4, 0.94, 0.028, 4)
      }
      if (n === 0 || n === 4) note(t, 46, 0.43, 0.29, 8, 18)
      for (let i = 0; i < 2800; i++) {
        data[(Math.round(t * rate) + i) % data.length] +=
          rand() * (n % 4 === 2 ? 0.12 : 0.05) * Math.exp(-i / (n % 4 === 2 ? 620 : 210))
      }
    }
  }
  return buffer
}

export class TapeTransport {
  constructor(bus) {
    this.bus = bus
    this.buffers = []
    this.offset = 0
    this.speed = 1
    const { ctx } = bus
    const low = (this.low = ctx.createBiquadFilter())
    low.type = 'lowpass'
    this.level = ctx.createGain()
    this.level.gain.value = 0.86
    low.connect(this.level).connect(bus.tape)
    this.meter = ctx.createAnalyser()
    this.meter.fftSize = 1024
    this.level.connect(this.meter)
    this.trace = new Float32Array(1024)
  }
  sample() {
    this.meter.getFloatTimeDomainData(this.trace)
    return this.trace
  }
  async load(file) {
    this.buffers[3] = await this.bus.ctx.decodeAudioData(await file.arrayBuffer())
    return this.buffers[3].duration
  }
  get position() {
    if (!this.source) return this.offset
    return (
      (this.offset + Math.max(0, this.bus.ctx.currentTime - this.start) * this.speed) %
      this.source.buffer.duration
    )
  }
  seek(offset) {
    const source = this.source
    this.stop()
    this.offset = offset
    if (source) this.play(this.index, this.age, this.speed)
  }
  retime(speed) {
    if (!this.source || this.speed === speed) return
    this.offset = this.position
    this.start = this.bus.ctx.currentTime
    this.speed = speed
    this.source.playbackRate.setValueAtTime(speed, this.start)
  }
  setAge(value) {
    this.age = value
    this.low.frequency.setTargetAtTime(
      17000 * Math.pow(0.069, value),
      this.bus.ctx.currentTime,
      0.022,
    )
    if (this.wow) {
      this.wow.gain.value = value ** 2 * 0.021
      this.hiss.gain.value = 0.014 * value ** 2
    }
  }
  play(index, age, speed = 1, when) {
    this.stop()
    const { ctx } = this.bus
    this.index = index
    this.speed = speed
    const src = (this.source = ctx.createBufferSource())
    src.buffer = this.buffers[index] ??= makeRecord(ctx, index)
    src.loop = true
    src.playbackRate.value = speed
    const mod = (this.mod = ctx.createOscillator())
    mod.frequency.value = 0.86
    this.wow = ctx.createGain()
    mod.connect(this.wow).connect(src.playbackRate)
    const noise = (this.noise = ctx.createBufferSource())
    noise.buffer = this.bus.noise
    noise.loop = true
    this.hiss = ctx.createGain()
    noise.connect(this.hiss).connect(this.level)
    this.setAge(age)
    src.connect(this.low)
    this.start = when ?? ctx.currentTime
    mod.start(this.start)
    noise.start(this.start)
    src.start(this.start, this.offset % src.buffer.duration)
  }
  stop() {
    if (!this.source) return
    this.offset = this.position
    for (const node of [this.source, this.noise, this.mod]) {
      node.stop()
      node.disconnect()
    }
    this.source = this.wow = null
  }
}
