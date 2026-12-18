import * as T from 'three'
import { makeGravity } from './marble.js'
import { makeDeck } from './deck.js'
import { paint } from './geometry.js'
import { route, group, control, ring, chrome } from './hardware.js'
import { makeWave, makeEcho, makeBass } from './modules.js'
import { colors } from './mix.js'

const mix = (a, b, p) => a + (b - a) * p
const ease = (x) => {
  const v = Math.max(0, Math.min(1, x))
  return v * v * (3 - 2 * v)
}
const peak = (x) => Math.sin(ease(x) * Math.PI)

export function tour(world, machine) {
  const exhibits = {}
  function get(id, build) {
    if (!exhibits[id]) {
      const obj = build()
      obj.root.visible = false
      exhibits[id] = obj
      world.add(obj.root)
    }
    return exhibits[id]
  }
  const builders = [null, makeDeck, makeGravity, makeWave, makeEcho, makeBass]
  const ids = ['pulse', 'tape', 'gravity', 'wave', 'echo', 'bass']
  const unit = (i) => (i === 0 ? machine : get(ids[i], builders[i]))
  const layout = [
    [-3.31, 1.56, 0.349],
    [0, 1.56, 0.328],
    [3.31, 1.56, 0.304],
    [-3.31, -1.46, 0.32],
    [0, -1.46, 0.355],
    [3.31, -1.46, 0.328],
  ]
  const poses = [
    [-0.15, -0.24, -0.038, 0.918],
    [-0.51, 0.23, 0.183, 0.975],
    [-0.34, -0.43, -0.225, 1.055],
    [-0.22, 0.28, 0.053, 0.954],
  ]
  // Prepare one instrument per idle slot. Navigation may always build it first.
  function prepare(renderer, camera) {
    if (typeof requestIdleCallback === 'undefined' || !renderer.compileAsync) return () => {}
    let callback,
      timer,
      id = 1,
      closed = false
    function enqueue() {
      if (closed || id >= builders.length) return
      callback = requestIdleCallback(
        async (budget) => {
          if (closed) return
          if (budget.timeRemaining() < 5 && !budget.didTimeout) {
            enqueue()
            return
          }
          const n = id++
          if (!exhibits[ids[n]]) {
            const { root } = unit(n)
            // Compiling the off-stage group also warms its material variants.
            root.visible = true
            const ready = renderer.compileAsync(root, camera, world)
            root.visible = false
            await ready
          }
          if (!closed) timer = setTimeout(enqueue, 110)
        },
        { timeout: 900 },
      )
    }
    timer = setTimeout(enqueue, 440)
    return () => {
      closed = true
      clearTimeout(timer)
      if (callback) cancelIdleCallback(callback)
    }
  }
  let lead, rig, sockets
  function rack() {
    rig = group(world)
    const wires = group(rig)
    const steel = chrome()
    const starts = [
      [-2.73, 0.48],
      [-0.65, 0.48],
      [2.85, 0.45],
      [-2.19, -0.63],
    ]
    sockets = starts.map(([x, y], i) => {
      const mat = paint(colors[i], { gloss: 0.36, led: 0.38 })
      control(ring(wires, steel, x, y, 0.08, 0.11, 0.034), 'patch', i)
      return [2.675, -0.48].map((end, j) => {
        const xx = end + i * 0.25,
          level = 0.23 - i * 0.124
        const cable = group(wires)
        const bend = x + (xx - x) * 0.23
        route(
          cable,
          mat,
          [
            [x, y, 0.08],
            [x, y + (i === 3 ? 0.21 : -0.21), 0.48],
            [bend, level, 0.54 - i * 0.21],
            [xx - 0.15, level, 0.45 - i * 0.21],
            [xx, -0.44, 0.31],
            [xx, -0.62, 0.08],
          ],
          0.044,
        )
        ring(cable, mat, x, y, 0.103, 0.066, 0.046)
        ring(cable, steel, xx, -0.62, 0.085, 0.079, 0.025)
        return control(cable, 'patch', i)
      })
    })
    route(
      wires,
      paint('#ff6426', { led: 0.2 }),
      [
        [0.93, -1.55, 0],
        [1.36, -1.7, 0.12],
        [1.57, -2.43, 0.18],
        [1.98, -2.24, -0.24],
      ],
      0.046,
    )
    rig.wires = wires
  }
  function frame({ state, t, mobile, w, h, x, y, size, rx, ry, reduced }) {
    const s = state.progress
    for (const unit of Object.values(exhibits)) unit.root.visible = false
    if (rig && rig.visible && s <= 8) {
      rig.visible = false
      for (let i = 0; i < 6; i++) world.add(unit(i).root)
    }
    machine.root.position.set(0, machine.root.position.y, 0)
    machine.root.visible = s < 2.87
    machine.root.scale.setScalar(1)
    if (lead) lead.visible = false
    if (s <= 2) return { x, y, size }
    const width = mobile ? Math.min(w * 0.9, h * 0.515) : Math.min(w * 0.535, h * 0.95)
    const fromX = mobile ? 0.5 : 0.682
    const toLeft = mobile ? 0.5 : 0.322
    const top = mobile ? 0.322 : 0.495
    let factor = 1
    if (s > 2 && s < 3) {
      // A moving frame follows the orange lead between the two rear sockets.
      const u = ease(s - 2)
      const mid = peak(s - 2) ** 2
      machine.root.position.x = -u * 18
      if (!lead) {
        lead = route(
          world,
          paint('#ff5316', { gloss: 0.37, led: 0.24, finish: 'LEAD' }),
          [
            [1, 2.4, -0.4],
            [1, 3.65, -0.45],
            [3.7, 4.15, -0.25],
            [7, 2.38, 0],
            [9.3, 2.38, 0.35],
            [11.5, 3.6, 0.4],
            [14, 3.35, -0.18],
            [17, 1.8, -0.32],
            [20.8, 3.72, -0.61],
            [21.25, 2.44, -1.35],
          ],
          0.082,
          152,
        )
      }
      lead.visible = true
      lead.position.x = -u * 18
      factor += mid * 0.95
      const center = lead.geometry.parameters.path.getPointAt(u)
      x = w * mix(fromX, 0.5, mid) - ((center.x - u * 18) * width * factor * mid) / 9.65
      y = h * mix(top, 0.5, mid) + mid * (width / 9.65) * factor * center.y
    }
    if (s > 2.04 && s < 4.736) {
      const deck = get('tape', makeDeck)
      const p = ease(s - 3),
        fly = ease((s - 4.02) / 0.69)
      const g = deck.root
      g.visible = true
      g.position.set(18 * (1 - ease(s - 2)), 0, 0)
      g.rotation.set(
        mix(-0.38, -0.52, p) * (1 - fly) + rx,
        mix(-0.22, 0.36, p) * (1 - fly) + ry,
        mix(-0.14, 0.24, p) * (1 - fly),
        'ZXY',
      )
      deck.update(t, state, s - 3, reduced)
      g.scale.setScalar((1 - 0.106 * p) * (1 + fly * 10.8))
      if (s >= 3) x = mix(fromX, toLeft, p) * w
      x = mix(x, 0.5 * w, fly)
      y = mix(y, 0.5 * h, fly)
    }
    if (s > 4.63 && s < 5) {
      const { root, update } = get('gravity', makeGravity)
      const u = ease((s - 4.63) / 0.37)
      root.visible = true
      root.rotation.set(-0.15 + rx + 0.2 * (1 - u), -0.24 + ry + (1 - u) * 1.21, -0.038, 'ZXY')
      root.scale.setScalar(0.918 + (1 - u) * 2.4)
      root.position.set((1 - u) * 1.7, 0, -(1 - u) * 7.5)
      update(t, state, s - 5, reduced)
      if (s >= 4.736) {
        x = w * mix(0.5, fromX, u)
        y = h * mix(0.5, top, u)
      }
    }
    if (s >= 5 && s <= 8) {
      const a = Math.min(7, Math.floor(s)),
        u = ease(s - a)
      x = w * mix(a % 2 ? fromX : toLeft, a % 2 ? toLeft : fromX, u)
      factor = 1 - 0.22 * peak(s - a)
      for (const n of [a, a + 1]) {
        const d = n - a - u
        if (Math.abs(d) > 0.995) continue
        const { root, update } = unit(n - 3)
        const [X, Y, Z, k] = poses[n - 5]
        root.visible = true
        root.position.set(d * 11.6, 0.75 * Math.sin(Math.PI * d), -1.2 * Math.abs(d))
        root.rotation.set(X + rx, Y + ry - d * 0.58, Z + 0.33 * d, 'ZXY')
        root.scale.setScalar(k)
        update(t, state, 0, reduced)
      }
    }
    if (s > 8) {
      if (!rig) rack()
      const u = ease(s - 8)
      rig.visible = true
      x = w * mix(toLeft, fromX + (!mobile && w <= 1080 ? 0.017 : 0), u)
      rig.rotation.set(-u * 0.24 + rx, -u * 0.135 + ry, -u * 0.113, 'ZXY')
      rig.wires.visible = u > 0.735
      const plug = ease((u - 0.735) / 0.265)
      rig.wires.position.z = 1.2 * (plug - 1)
      rig.wires.scale.y = 0.68 + 0.32 * plug
      sockets.forEach((sockets, i) =>
        sockets.forEach((c, k) => (c.visible = state.patch[i] === k + 1)),
      )
      for (let i = 0; i < 6; i++) {
        const { root, update } = unit(i)
        if (root.parent !== rig) rig.add(root)
        const [x0, y0, scale] = layout[i]
        const v = i === 5 ? u : ease((u - i * 0.047) / 0.812)
        root.visible = i === 5 || v > 0
        const [X, Y, Z, k] = i === 5 ? poses[3] : [0, 0, 0, scale]
        root.rotation.set(X * (1 - v), Y * (1 - v), Z * (1 - v), 'ZXY')
        root.position.set(i === 5 ? x0 * v : x0 - (1 - v) * 10, i === 5 ? y0 * v : y0, 0)
        root.scale.setScalar(mix(k, scale, v))
        if (i && root.visible) update(t, state, 0, reduced)
      }
    }
    return { x, y, size: width * factor }
  }
  return { frame, prepare }
}
