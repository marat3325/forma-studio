import * as T from 'three'
import { paint, part, slab, cylinder, batch } from './geometry.js'
import {
  group,
  contact,
  chrome,
  control,
  text,
  rect,
  panel,
  screws,
  ring,
  glass,
  orange,
  dial,
  route,
} from './hardware.js'
import { records } from './tape.js'

const mix = (a, b, t) => a + (b - a) * t
const ease = (n) => {
  const u = Math.min(1, Math.max(0, n))
  return u * u * (3 - 2 * u)
}
export function makeDeck() {
  const root = new T.Group(),
    deck = group(root),
    frame = group(deck)
  const ink = paint('#171719'),
    bright = chrome(),
    edge = paint('#53565a'),
    fire = paint(orange, { led: 0.65 })
  const silver = paint('#cbc8bd', { finish: 'ALLOY' }),
    dark = paint('#303136')
  slab(frame, ink, 0, 0, -0.41, 8.68, 5.86, 0.85, 0.32, 0.145)
  slab(frame, edge, 0, 0, -0.12, 8.72, 5.88, 0.2, 0.25, 0.042)
  panel(
    frame,
    0,
    0,
    0.028,
    8.69,
    5.86,
    0.22,
    '#46484b',
    (c) => {
      rect(c, 36, 58, 579, 392, '#111215', 17)
      rect(c, 622, 23, 1, 421, '#949497')
      text(c, 'forma', 41, 30, 26)
      text(c, 'STEREO CASSETTE DECK', 597, 31, 12, '#efede4', 'right', 'monospace')
      text(c, 'Tape-02', 657, 49, 37)
      text(c, 'TYPE I     •     NORMAL', 660, 87, 12, '#c5c4c0', 'left', 'monospace')
      text(c, 'OUTPUT    /    VU', 657, 129, 13)
      for (let j = 0; j < 2; j++) {
        text(c, j === 0 ? 'L' : 'R', 649, 162 + 24 * j, 10)
        rect(c, 661, 153 + 24 * j, 162, 17, '#141315', 4)
      }
      text(c, '−20     −10      0   +6', 658, 212, 11, '#e5e3da', 'left', 'monospace')
      contact(c, 739, 326, 62)
      rect(c, 644, 230, 191, 1, '#828181')
      for (let i = 0; i < 15; i++) rect(c, 660 + i * 11.2, 145, 1.5, i % 4 ? 3 : 6, '#b9bbb6')
      text(c, 'TAPE AGE', 740, 422, 13, '#faf6eb', 'center')
      for (let i = 0; i < 29; i++) {
        const a = ((i - 14) * Math.PI) / 19
        rect(c, 738 + 76 * Math.sin(a), 326 - 76 * Math.cos(a), 3, 4, i > 23 ? orange : '#dfded8')
      }
      for (let j = 0; j < 6; j++) {
        rect(c, 52 + j * 95, 475, 88, 67, '#141417', 7)
        text(
          c,
          ['REW', 'PLAY', 'STOP', 'FF', 'EJECT', 'TAPE'][j],
          97 + j * 95,
          558,
          11,
          '#faf6eb',
          'center',
        )
      }
      for (let i = 0; i < 10; i++) rect(c, 652, 467 + i * 9, 172, 5, '#111213', 2)
    },
    0.235,
  )
  screws(frame, 8.22, 5.42, 0.144)
  const door = group(deck, -1.09, -1.5, 0.62)
  slab(door, glass('#8395a5', 0.145), 0, 1.84, 0.04, 5.56, 3.73, 0.08, 0.12)
  for (const s of [-1, 1]) {
    slab(door, edge, 2.79 * s, 1.84, 0.04, 0.12, 3.83, 0.145, 0.056)
    slab(door, edge, 0, 1.84 + s * 1.86, 0.04, 5.63, 0.1, 0.145, 0.049)
  }
  slab(door, bright, 0, 3.71, 0.071, 0.86, 0.085, 0.126, 0.036)
  batch(door)
  // Keep the label under the lid interactive. The metal rim operates the hinge.
  for (const obj of door.children) {
    if (obj.material.transparent) obj.raycast = () => {}
    else control(obj, 'eject')
  }
  const rotor = dial(deck, 3.04, -0.33, 0.14, 0.57, 'age', 0)
  const indicators = []
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 14; i++) {
      const led = slab(
        frame,
        paint('#ff6522', { led: 1 }),
        2.36 + i * 0.112,
        1.31 - 0.24 * j,
        0.15,
        0.077,
        0.093,
        0.026,
        0.015,
      )
      led.userData.action = 'meter'
      indicators.push(led)
    }
  const transport = []
  for (let i = 0; i < 6; i++) {
    const cap = panel(
      deck,
      -3.38 + i * 0.95,
      -2.155,
      0.26,
      0.806,
      0.595,
      0.272,
      i === 1 ? orange : '#e4e0d5',
      (c) => {
        const black = '#222225'
        if (i === 2) rect(c, 32, 20, 18, 18, black, 1)
        else if (i === 5) text(c, 'A/B', 40, 30, 17, black, 'center')
        else {
          c.translate(40, 29)
          if (i === 4) {
            rect(c, -12, 9, 24, 4, black)
            c.rotate(-Math.PI / 2)
          }
          if (i === 0) c.scale(-1, 1)
          for (const u of [0, 3].includes(i) ? [-7, 7] : [0]) {
            c.fillStyle = black
            c.beginPath()
            c.moveTo(u - 7, -10)
            c.lineTo(u + 7, 0)
            c.lineTo(u - 7, 10)
            c.fill()
          }
        }
      },
      0.065,
      'RUBBER',
    )
    control(cap, ['rew', 'tape', 'tapeStop', 'ff', 'eject', 'record'][i])
    transport.push(cap)
  }
  for (let i = 0; i < 2; i++) {
    const socket = group(frame, 2.67 + i * 0.65, 2.95, -0.33)
    socket.rotation.x = -Math.PI / 2
    cylinder(socket, bright, 0, 0, 0, 0.19, 0.14, 6)
    cylinder(socket, ink, 0, 0, 0.08, 0.138, 0.05)
  }
  const hinge = group(frame, -1.09, -1.54, 0.395)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const pin = cylinder(
        hinge,
        i === 1 ? bright : ink,
        side * 2.28 + (i - 1) * 0.176,
        0,
        0,
        0.118,
        0.168,
        22,
      )
      pin.rotation.y = Math.PI / 2
    }
    for (let j = 0; j < 3; j++) {
      slab(frame, edge, -1.09 + side * 2.57, 1.82 - j * 0.104, 0.226, 0.182, 0.038, 0.05, 0.019)
    }
  }
  batch(hinge)
  batch(frame)
  const cassette = group(root, -1.09, 0.37, 0.365)
  const back = group(cassette),
    front = group(cassette),
    reels = group(cassette)
  slab(back, ink, 0, 0, -0.141, 5.28, 3.33, 0.173, 0.15)
  screws(back, 4.94, 3.01, -0.034)
  for (const s of [-1, 1]) {
    ring(back, edge, 1.23 * s, -0.105, -0.05, 0.66, 0.046)
    cylinder(back, bright, 1.23 * s, -0.105, 0.015, 0.21, 0.166, 14)
    cylinder(back, ink, 1.23 * s, -0.105, 0.102, 0.115, 0.05, 9)
    for (const y of [-1.22, 1.19]) {
      cylinder(back, silver, 2.16 * s, y, -0.019, 0.149, 0.112)
      cylinder(back, ink, 2.16 * s, y, 0.041, 0.062, 0.034)
    }
    for (let j = 0; j < 11; j++)
      slab(back, edge, (0.32 + j * 0.132) * s, 1.24, -0.018, 0.035, 0.43, 0.08, 0.015)
    route(
      back,
      bright,
      [
        [s * 2.16, -1.22, 0.06],
        [s * 1.88, -1.36, 0.06],
        [s * 0.87, -1.22, 0.06],
        [s * 0.2, -1.22, 0.06],
      ],
      0.024,
      18,
    )
  }
  batch(back)
  slab(front, glass('#fbecdd', 0.31), 0, 0, 0.062, 5.24, 3.31, 0.095, 0.15)
  const labels = []
  for (let index = 0; index < 4; index++) {
    const label = panel(
      front,
      0,
      0.218,
      0.111,
      5.01,
      2.41,
      0.044,
      '#fdf5de',
      (c) => {
        const color = records[index]?.color ?? '#a3be5a'
        const black = '#151617'
        rect(c, 0, 78, 501, 127, color)
        rect(c, 0, 158, 501, 10, '#16181b')
        rect(c, 0, 176, 501, 6, '#16181b')
        rect(c, 12, 15, 54, 49, black, 4)
        text(c, 'A', 39, 41, 36, '#fff6e7', 'center')
        text(c, records[index]?.name ?? 'Custom', 84, 42, 31, black)
        text(c, 'C–0' + (index + 1), 480, 45, 28, black, 'right', 'monospace')
        rect(c, 55, 83, 391, 117, black, 56)
        text(c, 'FORMA     /     STEREO', 21, 223, 12, black, 'left', 'monospace')
        text(c, 'LOW NOISE    •    HIGH OUTPUT', 481, 223, 10, black, 'right', 'monospace')
      },
      0.099,
      '',
    )
    // Openings in the printed shell reveal the teeth when the shell lifts.
    label.material.fragmentShader = label.material.fragmentShader.replace(
      'vec3 base = ink;',
      `
      if(length(vec2(abs(local.x)-1.23,local.y+.323))<.469)discard;
      vec3 base = ink;`,
    )
    control(label, 'record')
    labels.push(label)
  }
  screws(front, 4.98, 3.02, 0.101)
  slab(front, dark, 0, -1.32, 0.08, 3.86, 0.5, 0.16, 0.073)
  for (let i = 0; i < 5; i++)
    cylinder(
      front,
      i === 2 ? bright : ink,
      -1.36 + i * 0.68,
      -1.33,
      0.176,
      i === 2 ? 0.074 : 0.113,
      0.044,
    )
  slab(front, ink, 0, -0.137, 0.145, 1.41, 0.7, 0.06, 0.1)
  for (let i = 0; i < 11; i++)
    slab(
      front,
      silver,
      -0.54 + i * 0.108,
      -0.137,
      0.186,
      0.022,
      i % 5 === 0 ? 0.34 : 0.15,
      0.033,
      0.01,
    )
  for (const side of [-1, 1]) {
    ring(front, edge, side * 1.23, -0.105, 0.141, 0.477, 0.018)
    for (let i = 0; i < 3; i++) {
      slab(front, edge, side * (2.02 + i * 0.092), -1.31, 0.151, 0.047, 0.272, 0.06, 0.023)
    }
  }
  batch(front)
  const tapeRings = []
  for (const sign of [-1, 1]) {
    const hub = group(reels, sign * 1.23, -0.105, 0.156)
    const spool = group(hub)
    const brown = paint('#372522', { gloss: 0.37 })
    ring(spool, brown, 0, 0, -0.074, 0.61, 0.164)
    for (let j = 0; j < 6; j++) ring(spool, brown, 0, 0, 0.073, 0.47 + 0.043 * j, 0.017, 58)
    batch(spool)
    for (let i = 0; i < 4; i++) ring(hub, edge, 0, 0, 0.123, 0.514 + i * 0.05, 0.008)
    ring(hub, edge, 0, 0, 0.024, 0.477, 0.036)
    ring(hub, silver, 0, 0, 0.03, 0.359, 0.098)
    ring(hub, bright, 0, 0, 0.092, 0.388, 0.012)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3
      const tooth = slab(
        hub,
        silver,
        0.243 * Math.cos(a),
        0.243 * Math.sin(a),
        0.043,
        0.119,
        0.095,
        0.119,
        0.018,
      )
      tooth.rotation.z = a
    }
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.5) * Math.PI) / 3
      cylinder(hub, ink, 0.35 * Math.cos(a), 0.35 * Math.sin(a), 0.123, 0.03, 0.015, 10)
    }
    batch(hub)
    const hit = cylinder(hub, glass('#332b25', 0.025), 0, 0, 0.08, 0.536, 0.014)
    hit.visible = true
    for (const part of hub.children) control(part, 'reel', sign)
    tapeRings.push({ hub, spool, hit })
  }
  const path = [
    [-1.23, -0.76, 0],
    [-2.32, -1.32, 0],
    [0, -1.74, 0],
    [2.32, -1.32, 0],
    [1.23, -0.76, 0],
  ]
  const film = route(reels, paint('#945538', { gloss: 0.58 }), path, 0.019)
  film.geometry.scale(1, 1, 4.4)
  const wave = group(root)
  const data = new Float32Array(128 * 3)
  const geometry = new T.BufferGeometry()
  const attribute = new T.BufferAttribute(data, 3)
  geometry.setAttribute('position', attribute)
  const strand = new T.Line(geometry, new T.LineBasicMaterial({ color: 0xff773d }))
  strand.frustumCulled = false
  wave.add(strand)
  let last = 0,
    open = 0,
    spin = 0
  const levels = [0, 0]
  function update(t, state, phase, reduced) {
    const dt = Math.min(0.06, t - last)
    last = t
    const lift = ease((phase - 0.12) / 0.57)
    const split = ease((phase - 0.53) / 0.44)
    const fly = ease((phase - 1.02) / 0.64)
    const doorAim = Math.max(state.door ? 1 : 0, ease(phase / 0.37))
    open = mix(open, doorAim, reduced || phase > 0.14 ? 1 : 1 - Math.exp(-dt * 13))
    door.rotation.x = open * 1.32
    deck.position.y = -lift * 7.5
    deck.position.z = -lift * 3
    deck.visible = lift < 0.99
    cassette.position.set(
      -1.09 * (1 - lift) + fly * 1.23,
      0.37 * (1 - lift) + 0.28 * open * (1 - lift) + fly * 0.105,
      0.365 + 0.94 * open + lift * 0.25,
    )
    front.position.set(0, split * 1.67 + fly * 5, split * 0.89)
    back.position.set(0, -split * 1.69 - fly * 5, -split * 0.92)
    labels.forEach((l, i) => (l.visible = state.record === i))
    const pos = state.tapeClock / (state.tapeDuration || 1)
    if (!reduced) spin = state.tapeClock * 2.63
    tapeRings.forEach(({ hub, spool, hit }, i) => {
      const winding = i ? pos : 1 - pos
      hub.rotation.z = -spin * (i ? 1.14 - 0.14 * pos : 0.86 + 0.14 * pos)
      const radius = 0.665 + 0.34 * split + Math.sqrt(winding) * 0.32
      spool.scale.set(radius, radius, 1)
      hit.visible = fly < 0.12
    })
    film.visible = split > 0.03
    film.scale.y = 1 + 0.13 * split + 0.3 * fly
    wave.visible = fly > 0.04
    wave.position.z = 2.15
    if (wave.visible) {
      for (let i = 0; i < 128; i++) {
        const u = i / 127
        attribute.setXYZ(
          i,
          (u - 0.5) * 9,
          mix(-1.73, 0, fly) + fly * (state.trace?.[i * 6] || Math.sin(u * 39 + t * 2) * 0.17),
          0,
        )
      }
      attribute.needsUpdate = true
    }
    rotor.rotation.z = 2.25 - state.tapeAge * 4.5
    const pressed = ['rew', 'tape', 'tapeStop', 'ff', 'eject', 'record'].indexOf(state.press)
    transport.forEach((cap, i) => {
      const pulse = pressed === i && !reduced ? Math.max(0, 1 - (t - state.pressTime) / 0.15) : 0
      cap.position.z = (i === 1 && state.tapePlaying ? 0.2 : 0.26) - 0.059 * pulse
    })
    for (let ch = 0; ch < 2; ch++) {
      let peak = 0
      if (state.tapePlaying && state.tapeTrace)
        for (let n = 0; n < 512; n += 4)
          peak = Math.max(peak, Math.abs(state.tapeTrace[n + ch * 512]))
      levels[ch] = Math.max(Math.min(14, Math.sqrt(peak) * 17), levels[ch] - dt * 23)
    }
    indicators.forEach((led, i) => {
      led.visible = i % 14 < Math.round(levels[i < 14 ? 0 : 1])
      led.material.uniforms.ink.value.set(i % 14 > 10 ? '#ff4316' : '#ffc160').convertLinearToSRGB()
    })
  }
  return { root, update, tapeRings }
}
