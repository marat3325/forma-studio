import * as T from 'three'
import {
  group,
  contact,
  panel,
  text,
  rect,
  dial,
  control,
  chrome,
  screws,
  ring,
  orange,
} from './hardware.js'
import { slab, cylinder, paint, part, batch } from './geometry.js'
import { keyNotes, params, delaySeconds } from './mix.js'
import { print } from './printing.js'

const graphite = '#232427',
  linen = '#f4efe0'
function meter(parent, x, y, z, w, h, draw) {
  const map = print(Math.round(w * 100), Math.round(h * 100), () => {})
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const c = map.image.getContext('2d')
  const bezel = paint('#181919', { gloss: 0.32 })
  slab(parent, bezel, x, y, z, w + 0.16, h + 0.16, 0.1, 0.094)
  slab(
    parent,
    paint('#141412', { map, led: 1, finish: 'GLASS', gloss: 0.2 }),
    x,
    y,
    z + 0.06,
    w,
    h,
    0.026,
    0.039,
  )
  let last = -1
  return (t, state) => {
    if (t - last < 0.05) return
    last = t
    rect(c, 0, 0, w * 100, h * 100, '#171918')
    draw(c, state)
    map.needsUpdate = true
  }
}
function turnEars(dials, state, offset = 0) {
  dials.forEach((knob, i) => (knob.rotation.z = (0.5 - state[params[offset + i]]) * 4.47))
}
function scale(c, x, y, r, color = graphite) {
  contact(c, x, y, r * 0.81)
  for (let k = -12; k <= 12; k++) {
    const a = (k * Math.PI) / 16
    rect(c, x + r * Math.sin(a) - 1, y - r * Math.cos(a) - 1, 2.2, k % 3 ? 2.4 : 5, color)
  }
}

export function makeWave() {
  const root = new T.Group(),
    body = group(root)
  const dark = paint('#101115'),
    wood = paint('#a75d35', { finish: 'WALNUT', gloss: 0.25 })
  slab(body, dark, 0, 0, -0.34, 9.06, 4.71, 0.68, 0.176, 0.088)
  for (const s of [-1, 1]) {
    slab(body, wood, s * 4.44, 0, -0.15, 0.246, 4.73, 1.06, 0.114, 0.043)
    slab(body, dark, s * 4.28, 0, 0.014, 0.051, 4.65, 0.16, 0.024)
  }
  panel(
    body,
    0,
    1.25,
    0.06,
    8.45,
    2.09,
    0.28,
    '#b1c5be',
    (c) => {
      text(c, 'Wave-03', 24, 39, 33, graphite)
      text(c, 'FORMA     /     ANALOG SYNTH', 23, 70, 10, graphite, 'left', 'monospace')
      text(c, 'ARP', 65, 184, 11, graphite, 'center')
      for (let i = 0; i < 3; i++)
        text(c, ['SAW', 'SQR', 'TRI'][i], 155 + i * 67, 184, 11, graphite, 'center')
      for (let i = 0; i < 2; i++) {
        scale(c, 627 + i * 132, 95, 55)
        text(c, ['CUTOFF', 'RELEASE'][i], 627 + i * 132, 179, 12, graphite, 'center')
      }
      rect(c, 548, 28, 2, 151, '#778982')
      for (let j = 0; j < 15; j++) rect(c, 323 + j * 14, 170, 9, 5, j % 3 ? '#798581' : '#303330')
    },
    0.083,
  )
  const trim = chrome()
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      cylinder(body, trim, side * 4.438, end * 2.11, 0.383, 0.064, 0.026, 18)
      cylinder(body, dark, side * 4.438, end * 2.11, 0.4, 0.031, 0.012, 6)
    }
  slab(body, dark, 0, 0.163, 0.148, 8.51, 0.12, 0.17, 0.028)
  slab(body, paint('#862d23', { finish: 'RUBBER' }), 0, 0.111, 0.224, 8.37, 0.056, 0.036, 0.017)
  const knobs = [0, 1].map((i) => dial(root, 2.05 + i * 1.32, 1.34, 0.195, 0.396, 'dial', i))
  const lcd = meter(body, 0.02, 1.42, 0.227, 2, 0.97, (c, s) => {
    const green = '#b6f7be'
    text(c, ['SAW', 'SQUARE', 'TRIANGLE'][s.waveType], 8, 13, 12, green, 'left', 'monospace')
    text(c, s.bpm + ' BPM', 192, 13, 12, green, 'right', 'monospace')
    c.strokeStyle = green
    c.lineWidth = 2.6
    c.beginPath()
    for (let j = 0; j < 180; j++) {
      const a = (j / 59 + (s.wavePlaying ? s.gravityStep * 0.1 : 0)) % 1
      c.lineTo(
        j + 10,
        57 + 23 * [1 - 2 * a, a < 0.5 ? -1 : 1, 4 * Math.abs(a - 0.5) - 1][s.waveType],
      )
    }
    c.stroke()
  })
  const toggles = []
  for (let j = 0; j < 4; j++) {
    const x = [-3.572, -2.675, -2.005, -1.335][j]
    const sw = panel(
      root,
      x,
      0.932,
      0.289,
      0.546,
      0.483,
      0.217,
      j ? '#35373a' : orange,
      (c) => {
        if (!j) text(c, 'ON', 27, 24, 14, graphite, 'center')
        else {
          c.beginPath()
          c.strokeStyle = linen
          c.lineWidth = 2
          for (let n = 0; n <= 33; n++) {
            const u = (n / 17) % 1
            c.lineTo(
              11 + n,
              25 + 10 * [1 - 2 * u, u < 0.5 ? -1 : 1, 4 * Math.abs(u - 0.5) - 1][j - 1],
            )
          }
          c.stroke()
        }
      },
      0.045,
      'RUBBER',
    )
    control(sw, j ? 'shape' : 'wave', j - 1)
    toggles.push(sw)
  }
  const keyboard = []
  for (let i = 0; i < 14; i++) {
    const x = -3.9 + i * 0.6
    const key = slab(
      root,
      paint(linen, { depth: 0.21, gloss: 0.18, finish: 'IVORY' }),
      x,
      -1.042,
      0.129,
      0.566,
      2.32,
      0.218,
      0.057,
      0.034,
    )
    keyboard.push(control(key, 'key', keyNotes[i]))
    if (keyNotes[i + 1] - keyNotes[i] === 2) {
      const accidental = slab(
        root,
        paint('#242528', { finish: 'RUBBER' }),
        x + 0.3,
        -0.535,
        0.317,
        0.353,
        1.39,
        0.26,
        0.044,
        0.033,
      )
      keyboard.push(control(accidental, 'key', keyNotes[i] + 1))
    }
  }
  batch(body)
  const impulses = new Float32Array(24).fill(-1)
  return {
    root,
    update(t, state, phase, reduced) {
      if (state.key >= 0) impulses[state.key] = state.keyTime
      lcd(t, state)
      turnEars(knobs, state)
      toggles.forEach((sw, i) => {
        const down = i === 0 ? state.wavePlaying : i - 1 === state.waveType
        sw.position.z = down ? 0.223 : 0.289
        sw.material.uniforms.hit.value = down ? 0.61 : 0
      })
      keyboard.forEach((key) => {
        const elapsed = Math.max(0, t - impulses[key.userData.id])
        const a = Math.max(0, 1 - elapsed / 0.26)
        const push = reduced ? 0 : Math.min(1, elapsed / 0.027) * a * a
        key.rotation.x = push * 0.062
        key.position.z = (key.material.defines.IVORY ? 0.129 : 0.317) - push * 0.06
        key.material.uniforms.hit.value = a * 0.82
      })
    },
  }
}

export function makeEcho() {
  const root = new T.Group(),
    body = group(root)
  const steel = chrome(),
    black = paint(graphite),
    foot = paint('#141517')
  slab(body, foot, 0, 0, -0.48, 5.49, 6.12, 0.72, 0.31, 0.12)
  slab(body, black, 0, 0, -0.245, 5.57, 6.17, 0.31, 0.23, 0.081)
  panel(
    body,
    0,
    0,
    0.032,
    5.64,
    6.22,
    0.48,
    '#ff682d',
    (c) => {
      text(c, 'Echo-04', 42, 62, 49, graphite)
      text(c, 'forma', 515, 59, 28, graphite, 'right')
      rect(c, 40, 111, 480, 2, graphite)
      for (let i = 0; i < 2; i++) {
        scale(c, 154 + 254 * i, 230, 81)
        text(c, ['TIME', 'FEEDBACK'][i], 154 + 254 * i, 327, 16, graphite, 'center')
      }
      text(c, 'IN', 27, 368, 13, graphite)
      text(c, 'OUT', 537, 368, 13, graphite, 'right')
      contact(c, 282, 511, 51)
      text(c, '1/16', 64, 257, 10, graphite, 'center', 'monospace')
      text(c, '3/8', 242, 257, 10, graphite, 'center', 'monospace')
      text(c, 'MIN', 321, 257, 10, graphite, 'center', 'monospace')
      text(c, 'MAX', 494, 257, 10, graphite, 'center', 'monospace')
      text(c, 'BYPASS', 282, 580, 13, graphite, 'center')
      for (let i = 0; i < 9; i++) {
        rect(c, 52, 469 + i * 11, 105, 5, '#722d16', 2)
        rect(c, 407, 469 + i * 11, 105, 5, '#722d16', 2)
      }
    },
    0.235,
  )
  screws(body, 5.12, 5.7, 0.278)
  const knobs = [0, 1].map((i) =>
    dial(root, -1.28 + 2.54 * i, 0.81, 0.28, 0.63, 'dial', i + 2, '#f7f5d8'),
  )
  for (const x of [-1, 1]) {
    const socket = group(body, 2.84 * x, -0.58, -0.15)
    socket.rotation.y = (x * Math.PI) / 2
    cylinder(socket, steel, 0, 0, 0, 0.285, 0.17, 6)
    cylinder(socket, black, 0, 0, 0.105, 0.188, 0.1)
    cylinder(socket, steel, 0, 0, 0.182, 0.156, 0.07)
  }
  const display = meter(body, 0, -0.79, 0.302, 3.74, 0.649, (c, s) => {
    text(
      c,
      s.echoBypass ? 'BYPASS' : Math.round(delaySeconds(s) * 1000) + ' ms',
      15,
      32,
      28,
      '#ffbe64',
      'left',
      'monospace',
    )
    for (let j = 0; j < 23; j++) {
      const h =
        (16 + 27 * Math.abs(s.trace?.[j * 10] || 0.01)) *
        Math.pow(s.feedback * 0.91 + 0.06, j * 0.105)
      rect(c, 160 + 8.6 * j, 32 - h, 5, 2 * h, s.echoBypass ? '#63432b' : '#ffb04e')
    }
  })
  cylinder(body, foot, 0, -2.01, 0.305, 0.512, 0.075)
  cylinder(body, steel, 0, -2.01, 0.431, 0.461, 0.211, 6)
  const sw = group(root, 0, -2.01, 0.426)
  cylinder(sw, steel, 0, 0, 0.157, 0.322, 0.292)
  cylinder(sw, paint('#dddacf'), 0, 0, 0.31, 0.291, 0.023)
  ring(sw, steel, 0, 0, 0.314, 0.252, 0.023)
  for (let i = 0; i < 3; i++) ring(sw, steel, 0, 0, 0.324, 0.084 + i * 0.045, 0.005, 28)
  batch(sw)
  control(sw, 'bypass')
  const light = paint('#98fcad', { led: 1 })
  cylinder(body, black, 0.72, -2.02, 0.293, 0.122, 0.082)
  cylinder(body, light, 0.72, -2.02, 0.35, 0.077, 0.06)
  batch(body)
  return {
    root,
    update(t, state, phase, reduced) {
      turnEars(knobs, state, 2)
      const press =
        state.press === 'bypass' && !reduced ? Math.max(0, 1 - (t - state.pressTime) / 0.165) : 0
      sw.position.z = (state.echoBypass ? 0.375 : 0.427) - press * 0.092
      light.uniforms.ink.value.set(state.echoBypass ? '#24241e' : '#91ff96').convertLinearToSRGB()
      display(t, state)
    },
  }
}
export function makeBass() {
  const root = new T.Group(),
    speakers = [],
    knobs = []
  const rim = paint('#373739'),
    black = paint('#151617'),
    steel = chrome(),
    amber = paint('#ff6527', { gloss: 0.39 })
  let envelope = 0,
    lastTime = 0
  const fabric = paint('#49494a', { finish: 'DRIVER', gloss: 0.18 })
  for (const side of [-1, 1]) {
    const cab = group(root, side * 2.26, 0, 0)
    cab.rotation.y = side * -0.145
    slab(
      cab,
      paint('#343537', { finish: 'RUBBER', grain: 0.059 }),
      0,
      0,
      -1.1,
      4.01,
      6.22,
      2.61,
      0.294,
      0.146,
    )
    panel(
      cab,
      0,
      0,
      0.178,
      3.92,
      6.1,
      0.16,
      '#353538',
      (c) => {
        contact(c, 196, 138, 97)
        contact(c, 196, 402, 155, 0.48)
        contact(c, 323, 566, 23)
        text(c, side < 0 ? 'LOW' : 'LEVEL', 278, 567, 12, linen, 'right', 'monospace')
        text(c, side < 0 ? 'forma' : 'Bass-05', 32, 566, 25, linen)
        rect(c, 31, 594, 82, 2, orange)
        for (let j = 0; j < 11; j++) rect(c, 56 + 26 * j, 258, 13, 3, '#777771')
      },
      0.224,
      'RUBBER',
    )
    screws(cab, 3.56, 5.73, 0.264)
    cylinder(cab, black, 0, 1.67, 0.315, 0.99, 0.15)
    for (let j = 0; j < 7; j++) ring(cab, rim, 0, 1.67, 0.395, 0.58 + j * 0.05, 0.018)
    ring(cab, amber, 0, 1.67, 0.413, 0.47, 0.031)
    part(cab, new T.SphereGeometry(0.38, 36, 20), steel, 0, 1.67, 0.352)
    cylinder(cab, black, 0, -0.97, 0.291, 1.557, 0.073)
    ring(cab, rim, 0, -0.97, 0.367, 1.492, 0.073, 80)
    ring(cab, amber, 0, -0.97, 0.366, 1.361, 0.025, 80)
    ring(cab, black, 0, -0.97, 0.442, 1.222, 0.129, 80)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3
      cylinder(cab, steel, 1.478 * Math.sin(a), -0.97 + 1.478 * Math.cos(a), 0.436, 0.054, 0.028, 6)
    }
    // A shallow paper diaphragm with a rolled outer surround and a dust cap.
    const cone = group(cab, 0, -0.97, 0.41)
    const profile = [
      [1.19, 0.03],
      [1.1, 0.068],
      [1.054, 0.071],
      [1.033, 0.063],
      [1.012, 0.061],
    ]
    for (let i = 0; i < 18; i++)
      profile.push([0.99 - i * 0.034, 0.055 - 0.112 * Math.sin((i / 17) * 1.57) + 0.004 * (i % 2)])
    const paper = new T.LatheGeometry(
      profile.map(([r, z]) => new T.Vector2(r, z)),
      72,
    )
    paper.rotateX(Math.PI / 2)
    part(cone, paper, fabric)
    const cap = part(cone, new T.SphereGeometry(0.475, 40, 24), black, 0, 0, -0.058)
    cap.scale.z = 0.58
    ring(cone, rim, 0, 0, -0.014, 0.465, 0.027)
    ring(cone, rim, 0, 0, 0.067, 1.03, 0.018)
    batch(cone)
    speakers.push(control(cone, 'mix'))
    knobs.push(dial(cab, 1.27, -2.611, 0.28, 0.21, 'dial', side < 0 ? 4 : 5))
    batch(cab)
  }
  return {
    root,
    update(t, state, phase, reduced) {
      turnEars(knobs, state, 4)
      const dt = Math.min(0.1, t - lastTime)
      lastTime = t
      let energy = 0
      const trace = state.trace
      if (trace) for (let i = 0; i < 512; i += 8) energy += trace[i] * trace[i]
      const target = Math.min(1, Math.sqrt(energy / 64) * 3.4)
      envelope += (target - envelope) * (1 - Math.exp(-dt * (target > envelope ? 58 : 16)))
      const displacement = reduced ? 0 : envelope * (0.052 + 0.036 * Math.sin(t * 79))
      speakers.forEach((cone) => (cone.position.z = 0.41 + displacement))
    },
  }
}
