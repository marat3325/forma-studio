import * as T from 'three'
import { paint, part, slab, cylinder, batch } from './geometry.js'
import {
  group,
  control,
  ring,
  route,
  dial,
  glass,
  panel,
  chrome,
  orange,
  text,
  rect,
} from './hardware.js'
import { falling } from './gravity.js'

function cog(parent, x, y, z, r, n, metal, hub) {
  const wheel = group(parent, x, y, z)
  ring(wheel, metal, 0, 0, 0, r, 0.056)
  cylinder(wheel, hub, 0, 0, 0, 0.137, 0.18, 10)
  ring(wheel, metal, 0, 0, 0.067, 0.15, 0.017)
  ring(wheel, hub, 0, 0, 0.044, r * 0.89, 0.016)
  cylinder(wheel, metal, 0, 0, 0.095, 0.072, 0.043, 6)
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n
    const tooth = part(
      wheel,
      new T.BoxGeometry(0.076, 0.136, 0.092),
      metal,
      Math.sin(a) * (r + 0.032),
      Math.cos(a) * (r + 0.032),
    )
    tooth.rotation.z = -a
    if (i % (n / 4) === 0) {
      const spoke = slab(
        wheel,
        metal,
        (Math.sin(a) * r) / 2,
        (Math.cos(a) * r) / 2,
        0,
        0.085,
        r,
        0.1,
        0.029,
      )
      spoke.rotation.z = -a
    }
  }
  batch(wheel)
  return wheel
}
export function makeGravity() {
  const root = new T.Group(),
    stand = group(root),
    steel = chrome()
  const body = paint('#33363a'),
    light = paint('#e9e4d8'),
    shadow = paint('#171919'),
    copper = paint('#ce793b', { gloss: 0.48 })
  const amber = paint(orange, { led: 0.55 }),
    clear = glass('#9fc9d1', 0.095)
  const rod = (x, y, z, r, h, material) => {
    const mesh = cylinder(stand, material, x, y, z, r, h, 28)
    mesh.rotation.x = -Math.PI / 2
  }
  slab(stand, shadow, 0, -2.92, 0, 8.55, 0.48, 2.97, 0.18, 0.115)
  slab(stand, steel, 0, -2.69, 0, 8.66, 0.135, 3, 0.056, 0.025)
  slab(stand, body, 0, -2.53, 0, 8.6, 0.23, 2.9, 0.085, 0.044)
  panel(
    stand,
    0,
    -2.81,
    1.496,
    8.26,
    0.46,
    0.04,
    '#27282b',
    (c) => {
      text(c, 'forma    /   Gravity', 18, 24, 23)
      text(c, 'KINETIC  SEQUENCER', 807, 24, 13, '#f9efe3', 'right', 'monospace')
      for (let i = 0; i < 25; i++)
        rect(c, 299 + i * 10, 13, 5, 19, i % 4 === 0 ? orange : '#999086')
    },
    0.04,
  )
  // Side pillars and the bearing return loop at the back.
  for (const s of [-1, 1]) {
    rod(4 * s, 0.18, -0.81, 0.09, 5.46, steel)
    rod(4 * s, -2.21, -0.81, 0.18, 0.42, shadow)
    for (let j = 0; j < 7; j++) rod(4 * s, 1.9 + j * 0.095, -0.81, 0.145, 0.047, copper)
    rod(4 * s, 2.69, -0.81, 0.162, 0.38, steel)
  }
  const returnLoop = new T.CatmullRomCurve3(
    [
      [-3.95, 2.83, -0.8],
      [0, 3.03, -0.87],
      [3.95, 2.83, -0.8],
      [4.42, 2.28, -0.8],
      [4.42, -1.54, -0.8],
      [3.96, -2.14, -0.8],
      [0, -2.21, -0.8],
      [-3.96, -2.14, -0.8],
      [-4.42, -1.54, -0.8],
      [-4.42, 2.28, -0.8],
    ].map((p) => new T.Vector3(...p)),
    true,
  )
  part(stand, new T.TubeGeometry(returnLoop, 144, 0.153, 9, true), clear)
  const rails = []
  const lanes = [],
    gears = []
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.88
    const welder = i % 2 ? copper : amber
    for (const side of [-1, 1]) {
      rod(x + 0.795 * side, 0.05, -0.33, 0.039, 4.93, steel)
      rod(x + 0.795 * side, -2.25, -0.33, 0.1, 0.41, body)
      const path = [
        [x, -0.96, -0.48],
        [x + side * 0.48, -0.29, -0.61],
        [x + side * 0.51, 1.85, -0.64],
        [x, 2.54, -0.61],
      ]
      route(stand, clear, path, 0.14)
      rails.push(new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))))
    }
    rod(x, 1.76, 0.37, 0.247, 1.78, clear)
    for (let j = 0; j < 10; j++) {
      slab(
        stand,
        j === 5 ? amber : steel,
        x - 0.17,
        1.14 + 0.126 * j,
        0.59,
        j % 5 === 0 ? 0.154 : 0.075,
        0.018,
        0.019,
        0.008,
      )
    }
    // Bearing seats, two guide sleeves and a stop for each return spring.
    rod(x, -2.366, 0.37, 0.275, 0.143, shadow)
    rod(x, -2.29, 0.37, 0.226, 0.041, steel)
    for (const dir of [-1, 1]) {
      for (const yy of [-1.74, 1.22]) rod(x + dir * 0.795, yy, -0.33, 0.083, 0.196, copper)
      rod(x + dir * 0.454, -2.03, 0.37, 0.033, 0.862, steel)
      rod(x + dir * 0.454, -2.285, 0.37, 0.071, 0.299, body)
    }
    for (const y of [0.91, 2.42, 2.6]) {
      rod(x, y, 0.37, 0.298, 0.097, y === 2.42 ? amber : steel)
      rod(x, y + 0.066, 0.37, 0.274, 0.04, shadow)
    }
    for (const side of [-1, 1])
      route(
        stand,
        steel,
        [
          [x + side * 0.24, 1.1, 0.34],
          [x + side * 0.25, 0.51, 0.34],
          [x + side * 0.51, -0.26, 0.34],
          [x + side * 0.72, -1.34, 0.34],
        ],
        0.033,
      )
    const fork = group(root, x, 0.64, 0.27)
    slab(fork, amber, 0, -0.31, 0.1, 0.103, 0.78, 0.2, 0.047)
    cylinder(fork, body, 0, 0, 0.24, 0.24, 0.19)
    cylinder(fork, steel, 0, 0, 0.347, 0.176, 0.06)
    cylinder(fork, shadow, 0, 0, 0.381, 0.104, 0.04, 6)
    batch(fork)
    control(fork, 'gate', i)
    const spring = group(root, x, -2.34, 0.37)
    const coil = []
    for (let j = 0; j <= 86; j++)
      coil.push([0.159 * Math.sin(j * 0.58), j / 110, 0.159 * Math.cos(j * 0.58)])
    route(spring, steel, coil, 0.035, 124)
    const hammer = group(root, x, -1.57, 0.37)
    slab(hammer, shadow, 0, 0, 0, 1.31, 0.16, 0.78, 0.076)
    slab(hammer, welder, 0, 0.104, 0, 1.41, 0.112, 0.86, 0.052)
    slab(hammer, light, 0, 0.165, 0, 1.3, 0.033, 0.67, 0.015)
    control(hammer, 'gate', i)
    const ball = part(root, new T.SphereGeometry(0.183, 28, 19), steel)
    control(ball, 'gate', i)
    const gate = dial(root, x, -0.58, 1.21, 0.29, 'gate', i)
    lanes.push({ x, ball, gate, fork, hammer, spring })
    gears.push(cog(root, x, 0.02, -0.78, 0.621, 24, welder, steel))
    gears.push(cog(root, x + 0.32, -0.92, -0.74, 0.267, 12, steel, body))
  }
  const bearings = new T.InstancedMesh(new T.SphereGeometry(0.101, 12, 9), steel, 208)
  bearings.frustumCulled = false
  bearings.raycast = () => {}
  root.add(bearings)
  batch(stand)
  const tr = new T.Matrix4(),
    v = new T.Vector3()
  const loopPoints = Array.from({ length: 1024 }, (_, i) => returnLoop.getPointAt(i / 1024))
  const selections = [0, 0, 0, 0]
  let lastTime = 0,
    previousRoll = -1
  function update(t, state, phase, reduced) {
    const beat = state.gravityPlaying ? state.gravityStep : Math.max(0, previousRoll)
    const roll = reduced ? 0 : beat
    const follow = reduced || !lastTime ? 1 : 1 - Math.exp(-Math.max(0, t - lastTime) * 25)
    lastTime = t
    if (roll !== previousRoll) {
      previousRoll = roll
      let n = 0
      for (let j = 0; j < 112; j++) {
        const pos = ((j / 112 + roll * 0.0125) % 1) * 1024
        const idx = Math.floor(pos)
        v.lerpVectors(loopPoints[idx], loopPoints[(idx + 1) % 1024], pos - idx)
        bearings.setMatrixAt(n++, tr.makeTranslation(v.x, v.y, v.z))
      }
      rails.forEach((curve, k) => {
        for (let j = 0; j < 12; j++) {
          curve.getPoint((j / 12 + roll * 0.086 + k * 0.05) % 1, v)
          bearings.setMatrixAt(n++, tr.makeTranslation(v.x, v.y, v.z))
        }
      })
      bearings.instanceMatrix.needsUpdate = true
    }
    lanes.forEach(({ x, ball, gate, fork, hammer, spring }, i) => {
      selections[i] += (state.routes[i] - selections[i]) * follow
      const selected = selections[i]
      const p = falling(i, roll, selected)
      ball.position.set(x + p.x, p.y, p.z)
      spring.scale.y = 1 - p.press * 1.28
      hammer.position.y = -1.57 - p.press
      hammer.rotation.z = p.press * p.x
      fork.rotation.z = (selected - 1) * 0.42
      gate.rotation.z = (1 - selected) * 0.93
    })
    gears.forEach((g, i) => (g.rotation.z = ((i % 2 ? 1 : -0.5) * roll * Math.PI) / 3))
  }
  return { root, update }
}
