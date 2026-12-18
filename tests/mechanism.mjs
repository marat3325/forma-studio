import assert from 'node:assert/strict'
import { readPattern, storePattern } from '../src/patterns.js'
import { stagePosition } from '../src/journey.js'
import { period, beats, pitch, falling } from '../src/gravity.js'
import { delaySeconds, tapeSpeed, wire, syncMix, sources } from '../src/mix.js'
import { makeRecord } from '../src/tape.js'
import { initialState, Transport } from '../src/audio.js'
import { resolution } from '../src/resolution.js'

const sizes = []
const quality = resolution({ setDrawingBufferSize: (w, h, ratio) => sizes.push([w, h, ratio]) })
quality.resize(1440, 900, 1)
quality.update(0, false)
quality.update(0.09, false)
quality.update(1 / 60, false)
assert.deepEqual(sizes, [[1440, 900, 1]], 'One dropped frame must not resize the buffer')
for (let i = 0; i < 20; i++) quality.update(0.044, false)
assert.ok(sizes.at(-1)[2] < 1)
assert.ok(sizes.length <= 4)
quality.update(0.02, true)
assert.equal(sizes.at(-1)[2], 1, 'Restore native detail once motion stops')
quality.resize(3840, 2160, 2)
quality.update(0, true)
assert.ok(3840 * 2160 * sizes.at(-1)[2] ** 2 <= 2250001)
console.log('Adaptive resolution, recovery and 4K pixel budget passed.')

for (const tempo of [60, 88, 120, 138, 180]) {
  const step = 15 / tempo
  for (let i = 0; i < 4; i++) {
    assert.equal(new Set([0, 1, 2].map((gate) => pitch(i, gate))).size, 3)
    for (let gate = 0; gate < 3; gate++) {
      for (let j = 0; j < 64; j++) {
        if (j % period[i] !== beats[i]) continue
        const hit = falling(i, (j * step) / step, gate)
        assert.ok(Math.abs(hit.y + 1.24) < 1e-6)
        assert.ok(Math.abs(hit.x - (gate - 1) * 0.49) < 1e-6)
        assert.ok(falling(i, j + 0.06, gate).press > 0)
      }
    }
  }
}
for (let i = 0; i < 3; i++) {
  const data = makeRecord(
    {
      createBuffer: (_, frames) => {
        const buf = new Float32Array(frames)
        return { getChannelData: () => buf }
      },
    },
    i,
  ).getChannelData()
  assert.equal(data.length, 16 * 22050)
  const peak = data.reduce((m, x) => Math.max(m, Math.abs(x)), 0)
  assert.ok(peak > 0.1 && peak <= 1)
}
const state = initialState()
const transport = new Transport(
  () => state,
  () => {},
)
transport.bus = { ctx: { currentTime: 10 } }
transport.loop = 1
transport.interval = 15 / 120
transport.nextTime = 10.125
transport.nextStep = 17
assert.equal(transport.phase, 16)
console.log(
  'Gravity impacts align across 5 tempi. All 3 cassette loops have signal without clipping.',
)
for (const bpm of [60, 88, 124, 180]) {
  for (const duration of [2, 4, 11, 16, 67.3]) {
    const bars = ((duration / tapeSpeed({ bpm }, duration)) * bpm) / 240
    assert.ok(Math.abs(bars - Math.round(bars)) < 1e-7)
  }
  for (let i = 0; i < 5; i++) {
    const delay = delaySeconds({ bpm, delay: i / 4 })
    assert.ok(delay > 0 && delay < 2)
    assert.ok(Math.abs((delay * bpm) / 60 - [0.25, 0.5, 0.75, 1, 1.5][i]) < 1e-6)
  }
}
const createNode = () => ({
  frequency: {},
  gain: {},
  delayTime: {},
  connections: [],
  connect(node) {
    this.connections.push(node)
    return node
  },
})
const bus = {
  ctx: { createGain: createNode, createDelay: createNode, createBiquadFilter: createNode },
  gain: createNode(),
}
wire(bus)
for (let patchId = 0; patchId < 81; patchId++) {
  const patch = sources.map((_, i) => Math.floor(patchId / 3 ** i) % 3)
  syncMix(bus, { ...state, patch }, true)
  sources.forEach((source, i) => {
    const { level, send } = bus.channels[source]
    assert.equal(level.gain.value, patch[i] ? state.levels[i] : 0)
    assert.equal(send.gain.value, patch[i] === 2 ? 1 : 0)
    assert.ok(bus[source].connections.includes(level))
    assert.ok(level.connections.includes(bus.low))
    assert.ok(send.connections.includes(bus.delay))
  })
}
syncMix(bus, { ...state, echoBypass: true, muted: true }, true)
assert.equal(bus.wet.gain.value, 0)
assert.equal(bus.gain.gain.value, 0)
console.log('All 81 patches, mute, bypass, tape synchronization and tempo divisions passed.')
let previous = 0
for (let j = 0; j <= 9000; j++) {
  const p = stagePosition(j / 1000)
  assert.ok(p >= previous && p <= 9)
  if (j % 1000 === 0) assert.equal(p, j / 1000)
  previous = p
}
const saved = new Map()
globalThis.localStorage = { setItem: (i, v) => saved.set(i, v), getItem: (i) => saved.get(i) }
assert.equal(readPattern(1), undefined)
assert.equal(storePattern(0, state.grid, 108), true)
assert.deepEqual(readPattern(0), { grid: state.grid, bpm: 108 })
storePattern(0, [[]], 108)
assert.equal(readPattern(0), undefined)
storePattern(0, state.grid, -1)
assert.equal(readPattern(0), undefined)
delete globalThis.localStorage
assert.equal(storePattern(0, state.grid, 99), false)
console.log('Scroll position, saved rhythms, corrupted grids and blocked storage passed.')
