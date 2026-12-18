import * as T from 'three'
import { delaySeconds, params, names, typeNames } from './mix.js'
import { keys, instruments } from './audio.js'
import { noteName } from './gravity.js'
import { tour } from './tour.js'
import { makeInstrument } from './instrument.js'
import { resolution } from './resolution.js'

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const mix = (a, b, p) => a + (b - a) * p
const ease = (v) => {
  const p = clamp(v)
  return p * p * (3 - 2 * p)
}
const shots = [
  [-0.71, 0.33, 0.375, 1],
  [-0.045, 0, 0, 1.02],
  [-1.19, -0.24, -0.27, 1.03],
]
const anatomy = [
  [-1.03, -0.42, -0.35, 0.92],
  [-0.82, 0.28, 0.29, 0.98],
  [-0.46, 0.19, 0.145, 1.01],
]
const between = (a, b, s) => a.map((v, i) => mix(v, b[i], s))

export function mountScene(canvas, read, action, sampleAudio) {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const quality = resolution(renderer)
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 80)
  const world = new T.Scene()
  // Hidden instruments can have hundreds of descendants. Only update
  // the visible roots below, before rendering and testing intersections.
  world.matrixWorldAutoUpdate = false
  const machine = makeInstrument()
  world.add(machine.root)
  const show = tour(world, machine)
  camera.position.z = 22
  const cancelPreparation = show.prepare(renderer, camera)
  const ray = new T.Raycaster()
  const shadow = canvas.parentElement.querySelector('.shadow')
  const tip = canvas.parentElement.querySelector('.model-tip')
  function hint(item, e) {
    if (!tip) return
    if (!item || !item.action || (!drag && e.pointerType === 'touch')) {
      tip.hidden = true
      return
    }
    const s = read(),
      id = item.id
    const pct = (x) => Math.round(x * 100) + '%'
    const label = {
      contact: () => instruments[id] + '  ·  ' + keys[id].toUpperCase(),
      pad: () => instruments[id] + '  ·  ' + keys[id].toUpperCase(),
      knob: () =>
        ['Темп  ·  ' + s.bpm + ' BPM', 'Тон  ·  ' + pct(s.tone), 'Громкость  ·  ' + pct(s.volume)][
          id
        ],
      key: () =>
        ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯'][id % 12] +
        (2 + Math.floor((id + 9) / 12)),
      shape: () => typeNames[id],
      wave: () => (s.wavePlaying ? 'Остановить арпеджио' : 'Арпеджио'),
      play: () => (s.playing ? 'Приостановить' : 'Запустить ритм'),
      stop: () => 'Стоп',
      kit: () => 'Сменить набор',
      age: () => 'Износ ленты  ·  ' + pct(s.tapeAge),
      record: () => 'Сменить кассету',
      eject: () => (s.door ? 'Закрыть' : 'Открыть отсек'),
      reel: () => 'Вращайте для перемотки',
      tape: () => (s.tapePlaying ? 'Пауза' : 'Слушать'),
      tapeStop: () => 'Стоп',
      ff: () => 'Вперёд',
      rew: () => 'Назад',
      gate: () => 'Дорожка ' + (id + 1) + '  ·  ' + noteName(id, s.routes[id]),
      bypass: () => (s.echoBypass ? 'Включить эхо' : 'Выключить эхо'),
      mix: () => (s.ensemble ? 'Остановить всё' : 'Играть вместе'),
      patch: () => names[id] + '  →  ' + ['Выкл', 'Bass-05', 'Echo-04'][s.patch[id]],
      cable: () => 'Потяните кабель',
      dial: () =>
        [
          'Фильтр  ·  ' + pct(s.cutoff),
          'Затухание  ·  ' + pct(s.release),
          'Задержка  ·  ' + Math.round(delaySeconds(s) * 1000) + ' мс',
          'Повторы  ·  ' + pct(s.feedback),
          'Бас  ·  ' + ((s.low - 0.5) * 22).toFixed(1) + ' дБ',
          'Громкость  ·  ' + pct(s.volume),
        ][id],
    }[item.action]?.()
    if (!label) {
      tip.hidden = true
      return
    }
    if (tip.textContent !== label) tip.textContent = label
    tip.hidden = false
    const px = clamp(e.clientX, Math.min(118, w / 2), w - Math.min(118, w / 2)),
      py =
        e.clientY < (e.pointerType === 'touch' ? 100 : 70)
          ? e.clientY + 46
          : e.clientY - (e.pointerType === 'touch' ? 74 : 47)
    tip.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0) translateX(-50%)'
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width: 760px) and (orientation: portrait), (max-width: 620px)')
  let w,
    h,
    mobile,
    raf,
    last = 0,
    start = performance.now() / 1000,
    lastScroll = -1
  let pose = shots[0].slice(),
    view = -1,
    section = -1,
    mode = -1
  let drag = null,
    dx = 0,
    dy = 0,
    rotationX = 0,
    rotationY = 0,
    cursorX = 0,
    cursorY = 0
  let reveal = 0
  let x = 0,
    y = 0,
    size = 1
  const resizer = new ResizeObserver(() => {
    const box = canvas.getBoundingClientRect()
    w = box.width
    h = box.height
    mobile = narrow.matches
    quality.resize(w, h, devicePixelRatio)
    last = 0
  })
  resizer.observe(canvas)

  const v = new T.Vector3()
  const picks = [],
    pointer = new T.Vector2()
  let previousSection = -1,
    lastChange = -1,
    lastState,
    lastPatch,
    hoverEvent,
    settled = false,
    ambientTime = 0,
    picksDirty = true,
    previousHover = null,
    previousFrame = -1
  function project() {
    const lifted = machine.hits[0].parent.position.x < -1
    return (lifted ? machine.contacts : machine.hits).map((pad) => {
      pad.getWorldPosition(v).project(camera)
      return {
        x: ((1 + v.x) * w) / 2,
        y: ((1 - v.y) * h) / 2,
        width: size * (lifted ? 0.066 : 0.097),
      }
    })
  }
  function frame(timestamp) {
    raf = requestAnimationFrame(frame)
    const state = read()
    const t = timestamp / 1000
    if (!w || !h || state.studio) return
    if (hoverEvent && !drag) {
      hover(hoverEvent)
      hoverEvent = null
    }
    const dt = t - last,
      first = last === 0
    if (dt < 0.006 && !drag) return
    const moving = lastScroll !== state.progress
    const jump = Math.abs(lastScroll - state.progress) > 1.25
    if (moving || state !== lastState || state.patch !== lastPatch || drag || first) {
      lastChange = t
      lastState = state
      lastPatch = state.patch
    }
    const silent =
      !state.playing && !state.wavePlaying && !state.gravityPlaying && !state.tapePlaying
    // Let the cable, meters and temporary knob readouts finish, then
    // draw one crisp final frame. No GPU work until the next interaction.
    const idle =
      silent &&
      !drag &&
      t - lastChange > 0.85 &&
      (reduce.matches || t - start > 1.65) &&
      !(state.adjusted > 0 && t - state.adjustedAt < 1.6)
    if (idle && settled) return
    quality.update(first || settled ? 0 : dt, idle)
    settled = idle
    sampleAudio?.(state)
    ambientTime += Math.min(dt, 0.08)
    const follow =
      first || idle || reduce.matches || jump ? 1 : 1 - Math.exp(-Math.min(dt, 0.08) * 12)
    last = t
    lastScroll = state.progress
    const p = ease((state.progress - 0.02) / 0.94)
    const q = ease((state.progress - 1.025) / 0.95)
    const target = between(
      between(shots[state.view], anatomy[state.mode], p),
      [-0.14, -0.12, -0.05, 1],
      q,
    )
    const macro = reduce.matches ? 0 : ease(1 - Math.abs(state.progress - 1.5) * 4.5)
    target[0] = mix(target[0], -0.38, macro)
    target[1] = mix(target[1], -0.3, macro)
    target[2] = mix(target[2], 0.22, macro)
    const spread = p - q
    if (view !== state.view || section !== state.section || mode !== state.mode) {
      view = state.view
      section = state.section
      mode = state.mode
      dx = 0
      dy = 0
      if (drag) {
        machine.bend(null)
        drag = null
      }
    }
    rotationX = mix(rotationX, dx, drag ? 1 : follow)
    rotationY = mix(rotationY, dy, drag ? 1 : follow)
    const free = 1 - ease(Math.abs(rotationX) * 1.8 + Math.abs(rotationY) * 1.6)
    const intro = reduce.matches ? 0 : Math.exp(-Math.max(0, t - start) * 3.7)
    const ambient = reduce.matches || state.view !== 0 ? 0 : (1 - p) * free
    const tilt = ambient * 0.02
    target[0] += tilt * (Math.cos(ambientTime * 0.58) + cursorY) - intro * 0.105
    target[1] += tilt * (Math.sin(ambientTime * 0.48) + cursorX) + intro * 0.26
    target[2] -= intro * 0.09
    pose = between(pose, target, follow)
    reveal = mix(reveal, state.mode === 2 ? 1 : 0, follow)
    machine.root.rotation.set(pose[0] + rotationX, pose[1] + rotationY, pose[2], 'ZXY')
    machine.root.position.y = 0.024 * ambient * Math.sin(ambientTime * 0.9)
    // Frame the object independently of aspect ratio and keep its vanishing point local.
    x = mobile ? w * 0.5 : mix(mix(w * 0.68, w * 0.326, p), w * 0.682, q)
    y = mobile ? h * 0.322 : h * 0.495
    size = mobile ? Math.min(w * 0.89, h * 0.534) : Math.min(w * 0.535, h * 0.968)
    size *= pose[3] * (1 - intro * 0.065) * (1 + macro * 1.94)
    const layout = show.frame({
      state,
      t,
      mobile,
      w,
      h,
      x,
      y,
      size,
      rx: rotationX,
      ry: rotationY,
      reduced: reduce.matches,
    })
    x = layout.x
    y = layout.y
    size = layout.size
    camera.fov = (2 * Math.atan((h * 9.65) / (size * 44)) * 180) / Math.PI
    camera.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h)
    if (machine.root.visible)
      machine.update(
        t,
        state,
        spread,
        Math.max(ease(p * 3.25), 1 - free, ease((Math.abs(pose[0] + 0.7) - 0.13) * 3.7)),
        reduce.matches,
        macro,
        ease(reveal) * ease((p - 0.28) / 0.7) * (1 - ease((q - 0.49) / 0.47)),
      )
    shadow.style.transform =
      'translate3d(' +
      (x - size * 0.407) +
      'px,' +
      (y + size * 0.161) +
      'px,0) rotate(-8deg) scale(' +
      size / 1000 +
      ')'
    shadow.style.opacity = String((0.86 - spread * 0.42) * (1 - macro))
    for (const root of world.children) if (root.visible) root.updateMatrixWorld()
    renderer.render(world, camera)
    picksDirty = true
    if (state.section <= 2) state.projectPads = project
    if (previousSection !== state.section || previousFrame !== state.progress) {
      if (!drag) hint()
      previousHover = null
      previousFrame = state.progress
      previousSection = state.section
      canvas.style.cursor = 'default'
    }
  }
  raf = requestAnimationFrame(frame)

  function hit(event) {
    const r = canvas.getBoundingClientRect()
    const mx = event.clientX - r.left,
      my = event.clientY - r.top
    if (mx < x - size * 0.65 || my > y + size * 0.65) return
    // The long orange cable extends past the top and right of Pulse.
    if (lastScroll >= 3 && (mx > x + size * 0.65 || my < y - size * 0.65)) return
    pointer.set((mx / w) * 2 - 1, 1 - (my / h) * 2)
    ray.setFromCamera(pointer, camera)
    if (picksDirty) {
      picks.length = 0
      world.traverseVisible((obj) => {
        if (!obj.isMesh || obj.userData.action === 'meter' || obj.userData.action === 'trace')
          return
        picks.push(obj)
      })
      picksDirty = false
    }
    return ray.intersectObjects(picks, false)[0]?.object
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0) return
    hoverEvent = null
    const object = hit(e)
    if (!object) return
    const item = object.userData
    const state = read()
    lastChange = performance.now() / 1000
    const startValue = [state.bpm, state.tone, state.volume][item.id]
    const anchor = item.action === 'reel' ? object.parent : object
    const center = anchor.getWorldPosition(new T.Vector3()).project(camera)
    const cx = (w * (1 + center.x)) / 2,
      cy = (h * (1 - center.y)) / 2
    drag = {
      item,
      cx,
      cy,
      angle: Math.atan2(e.clientY - cy, e.clientX - cx),
      offset: state.tapeClock,
      initial: item.action === 'dial' ? state[params[item.id]] : state.tapeAge,
      x: e.clientX,
      y: e.clientY,
      rx: dx,
      ry: dy,
      startValue,
      moved: false,
    }
    if (item.action === 'key') action('key', item.id)
    if (item.action) hint(item, e)
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = item.action === 'knob' ? 'ns-resize' : 'grabbing'
  }
  function hover(e) {
    if (!reduce.matches && view === 0 && lastScroll < 0.96) lastChange = performance.now() / 1000
    const obj = hit(e)
    hint(obj?.userData, e)
    if (obj === previousHover) return
    previousHover = obj
    canvas.style.cursor = !obj
      ? 'default'
      : ['knob', 'age', 'dial'].includes(obj.userData.action)
        ? 'ns-resize'
        : machine.controls.includes(obj) || obj.userData.action
          ? 'pointer'
          : 'grab'
  }
  function move(e) {
    if (!e.isPrimary) return
    cursorX = clamp(e.clientX / w) * 2 - 1
    cursorY = clamp(e.clientY / h) * 2 - 1
    if (!drag) {
      // One pick per frame. Keep drag gestures and keyboard glissandos synchronous.
      if (e.pointerType !== 'touch') hoverEvent = e
      return
    }
    const u = e.clientX - drag.x,
      v = e.clientY - drag.y
    if (Math.hypot(u, v) > 4) drag.moved = true
    if (drag.item.action === 'key') {
      const next = hit(e)?.userData
      if (next?.action === 'key' && next.id !== drag.item.id) {
        drag.item = next
        action('key', next.id)
        hint(next, e)
      }
      return
    }
    if (drag.item.action === 'dial') {
      action('dial', drag.item.id, clamp(drag.initial + (u - v) * 0.006))
    } else if (drag.item.action === 'reel') {
      const angle = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx)
      const diff = angle - drag.angle
      drag.offset = clamp(
        drag.offset + (Math.atan2(Math.sin(diff), Math.cos(diff)) * read().tapeDuration) / 12,
        0,
        read().tapeDuration - 0.01,
      )
      drag.angle = angle
      action('seek', drag.offset)
    } else if (drag.item.action === 'age') {
      action('age', clamp(drag.initial + (u - v) * 0.006))
    } else if (drag.item.action === 'cable') {
      const delta = new T.Vector3(u, -v, 0).multiplyScalar(11 / size)
      machine.bend(delta.applyQuaternion(machine.root.quaternion.clone().invert()))
    } else if (drag.item.action === 'knob') {
      const i = drag.item.id
      const val = drag.startValue + (u - v) * (i === 0 ? 0.5 : 0.006)
      action('knob', i, i === 0 ? Math.round(clamp(val, 60, 180)) : clamp(val))
    } else if (drag.moved) {
      dx = clamp(drag.rx + (v / size) * 2.5, -0.95, 1.16)
      dy = clamp(drag.ry + (u / size) * 3.6, -1.48, 1.48)
    }
    if (drag.moved) hint(drag.item, e)
  }
  function end(e) {
    if (!drag) return
    if (drag.item.action === 'cable') {
      machine.bend(null)
      lastChange = performance.now() / 1000
    } else if (e.type === 'pointerup' && !drag.moved) {
      const { action: type, id } = drag.item
      if (type === 'contact') action('pad', id)
      else if (type === 'reel') action(id < 0 ? 'rew' : 'ff')
      else if (type === 'record') action('record')
      else if (type && !['key', 'age', 'knob', 'step', 'meter', 'trace', 'dial'].includes(type))
        action(type, id)
    }
    drag = null
    canvas.style.cursor = 'grab'
    previousHover = null
    hint()
  }
  function reset() {
    dx = 0
    dy = 0
    lastChange = performance.now() / 1000
  }
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: end,
    pointercancel: end,
    pointerleave: () => {
      hoverEvent = null
      if (!drag) hint()
    },
    dblclick: reset,
  }
  for (const [event, fn] of Object.entries(events)) canvas.addEventListener(event, fn)
  return () => {
    cancelPreparation()
    resizer.disconnect()
    for (const [event, fn] of Object.entries(events)) canvas.removeEventListener(event, fn)
    cancelAnimationFrame(raf)
    world.traverse((obj) => {
      if (!obj.isMesh && !obj.isLine) return
      if (obj.isInstancedMesh) obj.dispose()
      obj.geometry.dispose()
      obj.material.uniforms?.design?.value?.dispose()
      obj.material.dispose()
    })
    renderer.dispose()
  }
}
