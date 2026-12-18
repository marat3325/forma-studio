export const gravityDefaults = { routes: [0, 2, 1, 0], gravityPlaying: false, gravityStep: 0 }
export const period = [4, 8, 4, 8]
export const beats = [0, 1, 2, 7]
const tones = [
  [48, 52, 55],
  [64, 67, 69],
  [55, 59, 62],
  [71, 72, 76],
]
export function pitch(i, path) {
  return tones[i][path]
}
export function noteName(i, path) {
  const m = pitch(i, path)
  return 'C C# D D# E F F# G G# A A# B'.split(' ')[m % 12] + (Math.floor(m / 12) - 1)
}
export function falling(i, clock, gate) {
  // Gravity along a tilted rail, with a short elastic rebound and a return lift.
  const cyc = period[i]
  const p = ((((clock - beats[i]) % cyc) + cyc) % cyc) / cyc
  const offset = (gate - 1) * 0.49
  const bounce = p < 0.105 ? Math.sin((p / 0.105) * Math.PI) * 0.39 : 0
  const press = p < 0.15 ? Math.sin((p / 0.15) * Math.PI) * 0.15 : 0
  if (p < 0.14) return { x: offset, y: -1.24 + bounce - press, z: 0.37 - p * 7.2, press }
  if (p < 0.48) {
    const u = (p - 0.14) / 0.34
    const v = u * u * (3 - 2 * u)
    return {
      x: offset * (1 - v),
      y: -1.24 + v * 3.72,
      z: -0.64 - 0.26 * Math.sin(v * Math.PI),
      press,
    }
  }
  if (p < 0.59) {
    const v = (p - 0.48) / 0.11
    return { x: 0, y: 2.48 + 0.18 * Math.sin(v * Math.PI), z: -0.64 + 1.01 * v, press }
  }
  const u = (p - 0.59) / 0.41
  const a = Math.min(1, Math.max(0, (u - 0.51) * 2.04))
  return { x: offset * a * a * (3 - 2 * a), y: 2.48 - u * u * 3.72, z: 0.37, press }
}
export function impact(bus, i, path, t) {
  const { ctx, gravity } = bus
  const freq = 440 * 2 ** ((pitch(i, path) - 69) / 12)
  for (const [factor, level, decay] of [
    [1, 0.23, 0.85],
    [2.01, 0.085, 0.44],
    [3.95, 0.043, 0.19],
    [6.76, 0.027, 0.088],
  ]) {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.frequency.value = freq * factor
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(level, t + 0.002)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    osc.connect(amp).connect(gravity)
    osc.start(t)
    osc.stop(t + decay + 0.01)
  }
}
