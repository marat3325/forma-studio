import * as T from 'three'
import { paint, part, slab, cylinder, batch } from './geometry.js'
import { print } from './printing.js'

export const orange = '#ff581e'
export const chrome = () => paint('#d9d7cc', { finish: 'CHROME', gloss: 0.78 })
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function text(
  c,
  value,
  x,
  y,
  size,
  color = '#e9e7e0',
  align = 'left',
  font = 'Arial',
  weight = 600,
) {
  c.fillStyle = color
  c.font = weight + ' ' + size + 'px ' + font
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(value, x, y)
}
export function rect(c, x, y, w, h, color, r = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = color
  c.fill()
}
export function panel(parent, x, y, z, w, h, d, base, draw, rad = 0.13, finish = 'ALLOY') {
  const map = print(Math.round(w * 100), Math.round(h * 100), (c) => {
    const g = c.createLinearGradient(0, 0, w * 100, h * 100)
    g.addColorStop(0, base)
    g.addColorStop(1, new T.Color(base).multiplyScalar(0.66).getStyle())
    rect(c, 0, 0, w * 100, h * 100, g)
    draw(c)
  })
  return slab(
    parent,
    paint(base, { map, finish, depth: d, grain: 0.044 }),
    x,
    y,
    z,
    w,
    h,
    d,
    rad,
    Math.min(0.048, d * 0.25),
  )
}
export function ring(parent, mat, x, y, z, r, tube, segments = 48) {
  return part(
    parent,
    new T.TorusGeometry(r, tube, tube < 0.03 ? 5 : 8, r < 0.16 ? 16 : r < 0.4 ? 28 : segments),
    mat,
    x,
    y,
    z,
  )
}
export function route(parent, mat, points, r, steps = 40) {
  return part(
    parent,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))),
      steps,
      r,
      r < 0.05 ? 6 : 10,
      false,
    ),
    mat,
  )
}
export function glass(tint, opacity = 0.23) {
  const mat = paint(tint, { finish: 'GLASS', gloss: 0.93, grain: 0.009 })
  mat.transparent = true
  mat.depthWrite = false
  mat.fragmentShader = mat.fragmentShader.replace(
    'vec4(col,1.)',
    'vec4(col,' + opacity.toFixed(3) + ' + fresnel*.62 + .16*shine)',
  )
  return mat
}
export function control(object, action, id = 0) {
  object.traverse((m) => {
    if (m.isMesh) m.userData = { action, id }
  })
  return object
}
export function screws(g, w, h, z) {
  const bright = chrome(),
    black = paint('#171819')
  for (const x of [-w / 2, w / 2])
    for (const y of [-h / 2, h / 2]) {
      cylinder(g, black, x, y, z, 0.086, 0.032)
      cylinder(g, bright, x, y, z + 0.02, 0.067, 0.019)
      cylinder(g, black, x, y, z + 0.03, 0.04, 0.015, 6)
    }
}
export function dial(g, x, y, z, r, action, id, accent = orange) {
  const knob = group(g, x, y, z),
    black = paint('#292a2c', { finish: 'RUBBER' })
  cylinder(knob, paint('#0a0a09'), 0, 0, 0.016, r * 1.13, 0.06)
  cylinder(knob, chrome(), 0, 0, 0.12, r, 0.16)
  cylinder(knob, black, 0, 0, 0.29, r, 0.32)
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20
    cylinder(knob, black, Math.sin(a) * r, Math.cos(a) * r, 0.29, 0.018, 0.31, 6)
  }
  cylinder(knob, paint('#424347'), 0, 0, 0.454, r * 0.98, 0.024)
  cylinder(knob, black, 0, 0, 0.476, r * 0.92, 0.026)
  ring(knob, black, 0, 0, 0.489, r * 0.78, 0.009)
  ring(knob, black, 0, 0, 0.489, r * 0.69, 0.006)
  slab(knob, paint(accent, { led: 0.7 }), 0, r * 0.67, 0.494, r * 0.13, r * 0.53, 0.025, 0.02)
  batch(knob)
  return control(knob, action, id)
}
export function contact(c, x, y, r, depth = 0.74) {
  c.save()
  const a = c.createRadialGradient(x, y, r * 0.55, x + r * 0.22, y + r * 0.32, r * 1.46)
  a.addColorStop(0, 'rgba(7,5,3,' + depth + ')')
  a.addColorStop(0.52, 'rgba(7,5,3,' + depth * 0.63 + ')')
  a.addColorStop(1, 'rgba(7,5,3,0)')
  c.fillStyle = a
  c.fillRect(x - 2 * r, y - 2 * r, 4 * r, 4 * r)
  c.restore()
}
