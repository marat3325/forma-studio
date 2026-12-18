import { mock } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { initialState } from '../src/audio.js'
import * as art from '../src/printing.js'

// Exercise the production camera, mesh geometry, pick ray and pointer logic without a GPU.
let camera, root, frame, world
let frames = 0
class TestRenderer {
  setDrawingBufferSize() {}
  render(scene, cam) {
    frames++
    world = scene
    camera = cam
    root = scene.children[0]
    camera.updateMatrixWorld()
    scene.updateMatrixWorld(true)
  }
  dispose() {}
}
mock.module('three', { exports: { ...THREE, WebGLRenderer: TestRenderer } })
const strip = () => null
mock.module('../src/printing.js', {
  exports: {
    ...art,
    print: () => ({
      image: { getContext: () => new Proxy({}, { get: () => () => {} }) },
      dispose() {},
    }),
    panelPrint: strip,
    padPrint: strip,
    boardPrint: strip,
    transportPrint: strip,
    scope: () => ({ update() {}, texture: null }),
  },
})
const { mountScene } = await import('../src/scene.js')
const state = {
  ...initialState(),
  mode: 0,
  section: 0,
  progress: 0,
  view: Number(process.argv[2]) || 0,
  studio: false,
}
const events = {},
  calls = []
globalThis.ResizeObserver = class {
  constructor(cb) {
    this.cb = cb
  }
  observe() {
    this.cb()
  }
  disconnect() {}
}
const reduced = { matches: false }
globalThis.matchMedia = (query) => (query.includes('reduced-motion') ? reduced : { matches: false })
globalThis.devicePixelRatio = 1
globalThis.requestAnimationFrame = (cb) => {
  frame = cb
}
globalThis.cancelAnimationFrame = () => {}
const fake = {
  getContext: () => ({}),
  style: {},
  parentElement: { querySelector: () => ({ style: {} }) },
  getBoundingClientRect: () => ({ width: 1430, height: 900, top: 0, left: 0 }),
  setPointerCapture() {},
  addEventListener: (key, fn) => (events[key] = fn),
  removeEventListener() {},
}
const dispose = mountScene(
  fake,
  () => state,
  (...args) => calls.push(args),
)
frame(9000)
const coords = (obj) => {
  const v = obj.getWorldPosition(new THREE.Vector3()).project(camera)
  return { clientX: (v.x + 1) * 715, clientY: (1 - v.y) * 450, isPrimary: true, button: 0 }
}
const pads = [],
  dials = []
root.traverse((obj) => {
  if (obj.userData.action === 'pad') pads.push(obj)
  if (obj.userData.action === 'knob') dials[obj.userData.id] = obj.parent
})
assert.equal(pads.length, 16)
for (const pad of pads) {
  const e = coords(pad)
  events.pointerdown(e)
  events.pointerup({ ...e, type: 'pointerup' })
  assert.deepEqual(calls.at(-1), ['pad', pad.userData.id])
}
assert.equal(calls.length, 16)
for (const [i, dial] of dials.entries()) {
  const marker = new THREE.Object3D()
  dial.add(marker)
  marker.position.z = 0.49
  marker.updateMatrixWorld()
  const e = coords(marker)
  events.pointerdown(e)
  events.pointermove({ ...e, clientX: e.clientX + 26 })
  events.pointerup({ ...e, type: 'pointerup' })
  assert.deepEqual(calls.at(-1), ['knob', i, [137, 0.55 + 0.156, 0.7 + 0.156][i]])
}
if (state.view === 0) {
  let cable
  root.traverse((m) => {
    if (m.userData.action === 'cable') cable = m
  })
  const p = new THREE.Object3D()
  cable.add(p)
  p.position.copy(cable.geometry.parameters.path.getPoint(0.5))
  p.updateMatrixWorld()
  const grab = coords(p)
  const old = cable.geometry.parameters.path.points[4].clone()
  events.pointerdown(grab)
  events.pointermove({ ...grab, clientY: grab.clientY + 54 })
  frame(9020)
  assert.ok(
    old.distanceTo(cable.geometry.parameters.path.points[4]) > 0.008,
    'Flexible lead responds to drag',
  )
  events.pointerup({ ...grab, type: 'pointerup' })
}
const e = coords(pads[8])
const previous = root.rotation.y
events.pointerdown(e)
events.pointermove({ ...e, clientX: e.clientX + 135 })
frame(9030)
events.pointerup({ ...e, type: 'pointerup' })
assert.ok(root.rotation.y > previous + 0.55)
assert.equal(calls.length, 19)
console.log(
  'All 16 pad hit tests, 3 dial adjustments and mouse rotation passed. No extra pad on drag.',
)
if (!state.view) {
  reduced.matches = true
  let ms = 10000
  function visit(n) {
    state.section = Math.round(n)
    state.progress = n
    ms += 1000
    frame(ms)
    const visible = []
    world.traverseVisible((m) => {
      if (m.isMesh) visible.push(m)
    })
    assert.ok(visible.length > 0, 'Empty scene at ' + n)
    return visible
  }
  events.dblclick()
  visit(0) // Allow the cable to return after the manual orbit.
  const pulse = visit(0)
  for (const n of [1, 1.5, 2, 2.5, 3, 4, 4.5, 5, 5.52]) visit(n)
  state.mode = 2
  const circuit = visit(1)
  const pins = circuit.filter((m) => m.userData.action === 'contact' && m.material.visible)
  assert.equal(pins.length, 16)
  const origins = state.projectPads()
  assert.equal(origins.length, 16)
  for (const p of origins) assert.ok(p.x > 0 && p.x < 1430 && p.y > 0 && p.y < 900)
  for (const pin of pins) {
    const p = coords(pin)
    events.pointerdown(p)
    events.pointerup({ ...p, type: 'pointerup' })
    assert.deepEqual(calls.at(-1), ['pad', pin.userData.id])
  }
  state.mode = 0
  const synth = visit(6)
  const keyboard = synth.filter((m) => m.userData.action === 'key')
  assert.equal(keyboard.length, 24)
  for (const k of keyboard) {
    const marker = new THREE.Object3D()
    marker.position.set(0, -0.44, 0.12)
    k.add(marker)
    const pos = coords(marker)
    events.pointerdown(pos)
    events.pointerup({ ...pos, type: 'pointerup' })
    assert.deepEqual(calls.at(-1), ['key', k.userData.id])
  }
  const sweep = calls.length
  const notes = keyboard.slice(0, 8).map((key) => coords(key.children[0]))
  events.pointerdown(notes[0])
  notes.slice(1).forEach((pos) => events.pointermove(pos))
  events.pointerup({ ...notes.at(-1), type: 'pointerup' })
  assert.deepEqual(
    calls.slice(sweep),
    keyboard.slice(0, 8).map((key) => ['key', key.userData.id]),
  )
  console.log('All 16 circuit contacts and an eight-note keyboard sweep passed.')
  for (const n of [6, 7, 8]) {
    const controls = visit(n)
    for (const id of [2 * (n - 6), 2 * (n - 6) + 1]) {
      const dial = controls.find((m) => m.userData.action === 'dial' && m.userData.id === id)
      const marker = new THREE.Object3D()
      marker.position.z = 0.51
      dial.parent.add(marker)
      const e = coords(marker)
      events.pointerdown(e)
      events.pointermove({ ...e, clientX: e.clientX + 20 })
      events.pointerup({ ...e, type: 'pointerup' })
      assert.equal(calls.at(-1)[0], 'dial')
      assert.equal(calls.at(-1)[1], id)
    }
  }
  const connected = visit(9)
  const cables = (objects) =>
    objects.filter((m) => m.userData.action === 'patch' && m.geometry.type === 'TubeGeometry')
  assert.equal(cables(connected).length, 4)
  state.patch = [0, 2, 0, 1]
  assert.equal(cables(visit(9)).length, 2)
  assert.equal(visit(0).length, pulse.length)
  console.log(
    'All scenes, 24 keyboard hits, 6 new dials, virtual cables and reduced-motion return passed.',
  )
}
frame(60000)
const idleCount = frames
frame(61000)
assert.equal(frames, idleCount, 'A settled silent instrument should not redraw')
state.playing = true
frame(61016)
assert.equal(frames, idleCount + 1, 'Playback must wake the renderer')
dispose()
