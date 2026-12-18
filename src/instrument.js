import * as T from 'three'
import { ring, chrome } from './hardware.js'
import { part, slab, cylinder, paint, batch, flatten } from './geometry.js'
import {
  panelPrint,
  padPrint,
  padXY,
  scope,
  knobs,
  orangePads,
  boardPrint,
  transportPrint,
  paper,
} from './printing.js'

const X = (n) => n / 100 - 4.3
const Y = (n) => 2.85 - n / 100

export function makeInstrument() {
  const root = new T.Group()
  const group = (parent) => {
    const g = new T.Group()
    parent.add(g)
    return g
  }
  const bottom = group(root),
    pcb = group(root),
    lid = group(root)
  const keys = group(root),
    cables = group(root),
    bolts = group(root)
  const black = paint('#18191b', { gloss: 0.34 })
  const rubber = paint('#242422', { gloss: 0.14 })
  const rim = paint('#454545', { gloss: 0.4 })
  const steel = paint('#b2afa7', { gloss: 0.68 }),
    polish = chrome()
  const bright = paint('#eae9e3')
  const seam = paint('#0a0a0a', { gloss: 0.08 })
  const red = paint('#ff5010', { gloss: 0.25, led: 0.38 })
  const controls = [],
    lights = [],
    hits = [],
    rotors = [],
    contacts = []
  const pick = (object, action, id = 0) => {
    object.userData = { action, id }
    controls.push(object)
    return object
  }

  slab(bottom, black, 0, 0, -0.36, 8.51, 5.61, 0.41, 0.24, 0.085)
  slab(bottom, rim, 0, 0, -0.192, 8.57, 5.67, 0.09, 0.245, 0.029)
  slab(bottom, seam, 0, 0, -0.124, 8.49, 5.59, 0.068, 0.225)
  slab(bottom, black, 0, 0, -0.065, 8.56, 5.66, 0.065, 0.225)
  // Four rubber feet and front ventilation.
  for (const x of [-3.82, 3.82])
    for (const y of [-2.32, 2.32]) {
      cylinder(bottom, rubber, x, y, -0.566, 0.23, 0.12)
      cylinder(bottom, seam, x, y, -0.62, 0.17, 0.022)
      ring(bottom, rubber, x, y, -0.626, 0.19, 0.021)
    }
  for (let i = 0; i < 22; i++) {
    const grill = slab(
      bottom,
      seam,
      -1.83 + i * 0.17,
      -2.81,
      -0.353,
      0.086,
      0.215,
      0.02,
      0.043,
      0.008,
    )
    grill.rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 3; i++) {
    const jack = group(bottom)
    jack.position.set(-3.48 + 0.42 * i, -2.81, -0.36)
    jack.rotation.x = Math.PI / 2
    cylinder(jack, seam, 0, 0, 0, 0.144, 0.026)
    cylinder(jack, steel, 0, 0, 0.024, 0.107, 0.032)
    cylinder(jack, black, 0, 0, 0.044, 0.081, 0.014)
    cylinder(jack, seam, 0, 0, 0.054, 0.06, 0.014)
    ring(jack, polish, 0, 0, 0.039, 0.108, 0.013)
    ring(jack, i === 2 ? red : steel, 0, 0, 0.052, 0.076, 0.007)
    flatten(jack)
  }
  const badge = slab(bottom, red, 3.49, -2.813, -0.36, 0.49, 0.12, 0.025, 0.035)
  badge.rotation.x = Math.PI / 2
  // The entire circuit assembly occupies the seam between the two shells.
  slab(pcb, paint('#24574c', { map: boardPrint() }), 0, 0, -0.035, 8.28, 5.37, 0.07, 0.19)
  const solder = paint('#b7a673', { gloss: 0.62 })
  const touchSurface = paint('#000000')
  touchSurface.visible = false
  for (let i = 0; i < 16; i++) {
    const [x, y] = padXY(i)
    cylinder(pcb, black, X(x), Y(y), 0.06, 0.34, 0.1, 24)
    cylinder(pcb, solder, X(x), Y(y), 0.124, 0.23, 0.05, 24)
    cylinder(pcb, seam, X(x), Y(y), 0.16, 0.12, 0.054, 24)
    ring(pcb, steel, X(x), Y(y), 0.112, 0.29, 0.018)
    const diode = paint('#f1bf77', { gloss: 0.49, led: 0.25 })
    const pin = cylinder(pcb, diode, X(x), Y(y), 0.188, 0.076, 0.014, 18)
    contacts.push(pin)
    pick(pin, 'contact', i)
    const area = cylinder(pcb, touchSurface, X(x), Y(y), 0.193, 0.354, 0.016, 24)
    pick(area, 'contact', i)
    for (const dx of [-0.4, 0.4]) {
      slab(pcb, black, X(x) + dx, Y(y) - 0.33, 0.04, 0.082, 0.16, 0.072, 0.012)
      for (const s of [-1, 1])
        slab(pcb, steel, X(x) + dx, Y(y) - 0.33 + 0.067 * s, 0.055, 0.092, 0.051, 0.062, 0.009)
    }
  }
  for (let i = 0; i < 3; i++) {
    slab(pcb, black, -3.44 + i * 0.98, 1.15, 0.092, 0.7, 1.58, 0.19, 0.04)
    for (const side of [-1, 1])
      for (let j = 0; j < 9; j++) {
        slab(
          pcb,
          steel,
          -3.44 + i * 0.98 + side * 0.38,
          0.47 + j * 0.17,
          0.056,
          0.12,
          0.08,
          0.11,
          0.012,
        )
      }
  }
  // Timing crystal, power capacitors, ribbon connector and the clock bus.
  for (let i = 0; i < 6; i++) {
    const x = -3.82 + i * 0.49
    cylinder(pcb, black, x, -1.51, 0.143, 0.158, 0.27, 28)
    cylinder(pcb, steel, x, -1.51, 0.285, 0.132, 0.022, 24)
    for (const sign of [-1, 1]) {
      const notch = slab(pcb, rim, x, -1.51, 0.299, 0.192, 0.012, 0.008, 0.005)
      notch.rotation.z = sign * 0.7854
    }
  }
  slab(pcb, bright, -2.54, -0.395, 0.1, 2.48, 0.405, 0.2, 0.031)
  slab(pcb, black, -2.54, -0.395, 0.205, 2.34, 0.266, 0.018, 0.014)
  for (let j = 0; j < 19; j++)
    slab(pcb, solder, -3.62 + j * 0.12, -0.395, 0.235, 0.046, 0.16, 0.075, 0.014)
  slab(pcb, steel, -2.59, -0.93, 0.085, 1.05, 0.38, 0.164, 0.15)
  slab(pcb, polish, -2.59, -0.93, 0.169, 0.89, 0.31, 0.065, 0.144)
  for (const x of [-3.98, 3.98])
    for (const y of [-2.53, 2.53]) {
      cylinder(pcb, solder, x, y, 0.05, 0.09, 0.18, 8)
      cylinder(pcb, seam, x, y, 0.143, 0.05, 0.016, 12)
    }

  slab(lid, paint('#959590', { gloss: 0.38 }), 0, 0, -0.006, 8.58, 5.68, 0.06, 0.23, 0.022)
  slab(
    lid,
    paint(paper, { map: panelPrint(), finish: 'ALLOY', gloss: 0.27, depth: 0.275, grain: 0.043 }),
    0,
    0,
    0.152,
    8.6,
    5.7,
    0.275,
    0.238,
    0.058,
  )
  for (const x of [-4.13, 4.13])
    for (const y of [-2.68, 2.68]) {
      ring(lid, polish, x, y, 0.292, 0.063, 0.008)
      cylinder(bolts, steel, x, y, 0.292, 0.052, 0.017, 20)
      cylinder(bolts, seam, x, y, 0.302, 0.032, 0.015, 6)
      cylinder(bolts, steel, x, y, 0.158, 0.03, 0.26, 10)
    }

  const display = scope()
  const buttons = []
  slab(lid, polish, X(185), Y(171.5), 0.29, 2.87, 1.51, 0.029, 0.087)
  slab(lid, black, X(185), Y(171.5), 0.299, 2.838, 1.474, 0.048, 0.083, 0.02)
  const glass = slab(
    lid,
    paint('#110f0e', { map: display.texture, finish: 'GLASS', grain: 0.012, led: 1, gloss: 0.11 }),
    X(185),
    Y(171.5),
    0.325,
    2.69,
    1.31,
    0.01,
    0.04,
    0.004,
  )
  pick(glass, 'kit')
  for (let i = 0; i < 16; i++) {
    const [x, y] = padXY(i)
    const orange = orangePads.includes(i),
      pale = i < 4
    const pad = slab(
      keys,
      paint(orange ? '#fa4205' : pale ? '#d1d0c9' : '#343435', {
        depth: 0.225,
        gloss: 0.25,
        led: orange ? 0.22 : 0,
        map: padPrint(i),
        finish: 'RUBBER',
      }),
      X(x),
      Y(y),
      0.373,
      0.986,
      0.986,
      0.226,
      0.112,
      0.058,
    )
    pick(pad, 'pad', i)
    hits.push(pad)
    const light = slab(
      lid,
      paint('#393634', { led: 1 }),
      X(385 + i * 29),
      Y(42),
      0.292,
      0.188,
      0.048,
      0.012,
      0.02,
    )
    light.userData.action = 'step'
    lights.push(light)
  }

  for (let i = 0; i < 3; i++) {
    const transport = slab(
      keys,
      paint(['#ff470a', '#353637', '#dadad1'][i], {
        map: transportPrint(i),
        depth: 0.19,
        led: i === 0 ? 0.24 : 0,
      }),
      X(86 + i * 99),
      Y(471),
      0.36,
      0.856,
      0.619,
      0.192,
      0.078,
      0.039,
    )
    buttons.push(transport)
    pick(transport, ['play', 'stop', 'kit'][i])
    const knob = group(keys)
    knob.position.set(X(knobs[i]), Y(329), 0.287)
    rotors.push(knob)
    cylinder(knob, seam, 0, 0, 0.02, 0.37, 0.05)
    cylinder(knob, i === 0 ? red : steel, 0, 0, 0.066, 0.325, 0.056)
    cylinder(knob, rubber, 0, 0, 0.27, 0.324, 0.371, 72)
    for (let j = 0; j < 60; j++) {
      const a = (j * Math.PI) / 30
      cylinder(knob, black, 0.325 * Math.cos(a), 0.325 * Math.sin(a), 0.278, 0.012, 0.34, 6)
    }
    cylinder(knob, rim, 0, 0, 0.456, 0.32, 0.025, 64)
    cylinder(knob, black, 0, 0, 0.474, 0.306, 0.028, 64)
    cylinder(knob, rubber, 0, 0, 0.489, 0.282, 0.009)
    ring(knob, rim, 0, 0, 0.494, 0.218, 0.006)
    ring(knob, rim, 0, 0, 0.494, 0.195, 0.004)
    ring(knob, steel, 0, 0, 0.464, 0.316, 0.009)
    slab(knob, i === 0 ? red : bright, 0, 0.208, 0.499, 0.032, 0.188, 0.014, 0.014)
    batch(knob)
    // The nearest surface can be a knurl, the rubber top or its indicator.
    for (const surface of knob.children) pick(surface, 'knob', i)
  }

  // Cable, plug, strain relief and rear ports.
  const socket = (x, r, connected = false) => {
    const g = group(bottom)
    g.position.set(x, 2.813, -0.303)
    g.rotation.x = -Math.PI / 2
    cylinder(g, seam, 0, 0, 0, r + 0.035, 0.025)
    cylinder(g, steel, 0, 0, 0.03, r, 0.055, 6)
    cylinder(g, black, 0, 0, 0.062, r * 0.72, 0.026)
    const pos = g.position.clone()
    flatten(g)
    if (!connected) return
    const plug = group(cables)
    plug.position.copy(pos)
    plug.rotation.x = -Math.PI / 2
    cylinder(plug, steel, 0, 0, 0.11, 0.11, 0.12)
    cylinder(plug, black, 0, 0, 0.28, 0.149, 0.33)
    cylinder(plug, red, 0, 0, 0.25, 0.155, 0.045)
    cylinder(plug, rubber, 0, 0, 0.47, 0.137, 0.115)
    for (let i = 0; i < 6; i++)
      cylinder(plug, black, 0, 0, 0.533 + i * 0.047, 0.128 - i * 0.007, 0.034)
    cylinder(plug, rubber, 0, 0, 0.665, 0.087, 0.32)
    flatten(plug)
    batch(cables)
  }
  for (const x of [-3.6, -3.05, -2.5, -1.95, 0.62, 3.5]) socket(x, 0.156)
  socket(1.32, 0.18, true)
  const path = new T.CatmullRomCurve3(
    [
      [1.32, 3.58, -0.303],
      [1.34, 4.01, -0.303],
      [1.56, 4.55, -0.33],
      [2.36, 4.96, -0.43],
      [3.65, 4.83, -0.65],
      [5.24, 4.08, -0.65],
      [6.96, 3.84, -0.66],
      [8.58, 4.6, -0.4],
      [10.65, 6.59, -0.03],
      [14, 7.15, -0.5],
    ].map((p) => new T.Vector3(...p)),
  )
  const cable = part(
    cables,
    new T.TubeGeometry(path, 144, 0.081, 18, false),
    paint('#ff510f', { led: 0.2, gloss: 0.34, grain: 0.04, finish: 'LEAD' }),
  )
  pick(cable, 'cable')
  const spring = new T.Vector3(),
    velocity = new T.Vector3(),
    pull = new T.Vector3()
  const rest = path.points.map((point) => point.clone())
  const { position: vertices } = cable.geometry.attributes
  const restVertices = vertices.array.slice()
  const weights = new Float32Array(vertices.count)
  const falloff = [0, 0, 0.42, 0.88, 1, 0.92, 0.6, 0.22, 0.06, 0]
  for (let i = 0; i <= 144; i++) {
    const p = path.getUtoTmapping(i / 144) * 9,
      k = Math.floor(p)
    const weight = T.MathUtils.lerp(falloff[k], falloff[Math.min(9, k + 1)], p - k)
    weights.fill(weight, i * 19, (i + 1) * 19)
  }
  vertices.setUsage(T.DynamicDrawUsage)
  cable.geometry.computeBoundingSphere()
  cable.geometry.boundingSphere.radius += 3
  let cableTime = 0
  function bend(delta) {
    if (delta) pull.copy(delta).clampLength(0, 3)
    else pull.set(0, 0, 0)
  }
  function updateCable(now) {
    const dt = Math.min(0.042, now - cableTime)
    cableTime = now
    if (!pull.lengthSq() && spring.lengthSq() + velocity.lengthSq() < 1e-6) return
    // Semi-implicit spring. The first two knots stay locked inside the strain relief.
    for (let i = 0; i < 4; i++) {
      velocity
        .addScaledVector(pull, dt * 54)
        .addScaledVector(spring, -dt * 54)
        .multiplyScalar(Math.exp(-dt * 3.2))
      spring.addScaledVector(velocity, dt / 4)
    }
    path.points.forEach((v, i) => v.copy(rest[i]).addScaledVector(spring, falloff[i]))
    for (let i = 0; i < vertices.count; i++) {
      const a = i * 3,
        f = weights[i]
      vertices.setXYZ(
        i,
        restVertices[a] + f * spring.x,
        restVertices[a + 1] + f * spring.y,
        restVertices[a + 2] + f * spring.z,
      )
    }
    vertices.needsUpdate = true
  }
  const signals = []
  for (let i = 0; i < 16; i++) {
    const [x, y] = padXY(i)
    const line = new T.CatmullRomCurve3(
      [
        [-3.28, 1.15, 0.215],
        [-0.86, 1.15, 0.215],
        [-0.46, Y(y) + 0.28, 0.212],
        [X(x), Y(y), 0.2],
      ].map((a) => new T.Vector3(...a)),
    )
    const trace = part(
      pcb,
      new T.TubeGeometry(line, 32, 0.012, 6, false),
      paint('#fa5d1d', { led: 1 }),
    )
    trace.userData.action = 'trace'
    const bead = part(pcb, new T.SphereGeometry(0.063, 12, 8), paint('#ffecaf', { led: 1 }))
    bead.userData.action = 'trace'
    signals.push({ line, trace, bead })
  }
  for (const assembly of [bottom, pcb, lid, keys, bolts]) batch(assembly)

  const activeLight = new T.Color('#ff4a10').convertLinearToSRGB()
  const offLight = new T.Color('#261f1c').convertLinearToSRGB()
  function update(time, state, spread, unplug, reduced, macro = 0, reveal = 0) {
    updateCable(time)
    bottom.position.z = -spread * 1.38
    pcb.position.z = -spread * 0.49
    pcb.visible = spread > 0.005 || macro > 0
    lid.position.z = spread * 0.39
    keys.position.z = spread * 1.23
    bolts.position.z = spread * 1.64
    for (const part of [bolts, keys, lid]) {
      const clear = Math.max(reveal, macro)
      part.position.x = -clear * (part === keys ? 13 : 11)
      part.position.z += clear * 2.6
      part.visible = clear < 0.995
    }
    pcb.position.z += Math.max(macro, reveal) * 0.64
    cables.position.y = unplug * 9
    cables.position.z = -spread * 1.38 - unplug * 4
    cables.visible = unplug < 0.996
    display.update(time, state, reduced)
    for (let i = 0; i < 3; i++) {
      const tap =
        state.press === ['play', 'stop', 'kit'][i]
          ? Math.max(0, 1 - (time - state.pressTime) / 0.16)
          : 0
      buttons[i].position.z =
        0.36 - (i === 0 && state.playing ? 0.026 : 0) - (reduced ? 0 : 0.055 * tap)
      buttons[i].material.uniforms.hit.value = i === 0 && state.playing ? 0.49 : tap * 0.36
    }
    rotors[0].rotation.z = ((120 - state.bpm) / 60) * 2.24
    rotors[1].rotation.z = (0.5 - state.tone) * 4.49
    rotors[2].rotation.z = (0.5 - state.volume) * 4.49
    for (let i = 0; i < 16; i++) {
      const t = time - state.flashes[i]
      const signal = signals[i]
      const phase = state.playing || t < 0.65 ? t / 0.33 : (time * 1.4 + i * 0.33) % 3
      contacts[i].material.uniforms.hit.value = Math.max(0, 1 - t * 3)
      signal.trace.visible = signal.bead.visible =
        pcb.visible && phase >= 0 && phase < 1 && !reduced
      if (signal.trace.visible) signal.bead.position.copy(signal.line.getPoint(phase))
      const down = t >= 0 && t < 0.145 ? Math.sin(Math.PI * Math.sqrt(t / 0.145)) : 0
      const hit = t >= 0 ? Math.max(0, 1 - t * 3.7) : 0
      hits[i].position.z = 0.373 - down * 0.075
      hits[i].material.uniforms.hit.value = hit
      const enabled = state.playing ? state.step === i : i % 4 === 0
      lights[i].material.uniforms.ink.value.copy(enabled ? activeLight : offLight)
    }
  }
  return { root, controls, update, hits, contacts, cables, bend }
}
