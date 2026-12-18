import * as T from 'three'

export const W = 860,
  H = 570
export const padXY = (i) => [423 + (i % 4) * 112, 121 + Math.floor(i / 4) * 112]
export const knobs = [83, 187, 291]
export const orangePads = [5, 11, 12]
export const paper = '#c6c6c0'
const dark = '#242524'

export function print(w, h, draw, scale = 2) {
  const canvas = document.createElement('canvas')
  canvas.width = w * scale
  canvas.height = h * scale
  // These canvases are read back into WebGL textures, never composited as UI.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(scale, scale)
  draw(ctx)
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}

function box(c, x, y, w, h, r, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

function circle(c, x, y, r, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

function label(
  c,
  text,
  x,
  y,
  size = 10,
  color = dark,
  align = 'center',
  weight = 600,
  font = 'Arial',
) {
  c.font = weight + ' ' + size + 'px ' + font
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y)
}

function recess(c, x, y, w, h, r) {
  c.save()
  box(c, x - 1, y + 1, w + 2, h + 2, r + 1, '#f1f0e9')
  c.shadowBlur = 13
  c.shadowOffsetX = 4
  c.shadowOffsetY = 7
  c.shadowColor = '#080706b3'
  box(c, x, y, w, h, r, '#292927')
  c.shadowBlur = 0
  c.shadowColor = 'transparent'
  box(c, x + 1.8, y + 1.4, w - 3.6, h - 2.8, r - 1, '#0c0c0c')
  c.restore()
}

function mark(c, x, y, s, ink) {
  c.save()
  c.translate(x, y)
  c.transform(s, 0, -s * 0.34, s, 0, 0)
  for (let i = 0; i < 4; i++) {
    const h = [15, 28, 21, 12][i]
    box(c, 6 * i, -h / 2, 4.6, h, 1, ink)
  }
  c.restore()
}

export function panelPrint() {
  return print(W, H, (c) => {
    const tint = c.createLinearGradient(12, 40, 812, 540)
    tint.addColorStop(0, '#e8e6df')
    tint.addColorStop(0.47, '#cfcec8')
    tint.addColorStop(1, '#aeada9')
    c.fillStyle = tint
    c.fillRect(0, 0, W, H)
    mark(c, 51, 51, 1.3, '#ff511d')
    label(c, 'Pulse-01', 93, 52, 29, dark, 'left', 700)
    label(c, 'FORMA', 325, 46, 12, dark, 'right', 700)
    label(c, 'RHYTHM COMPUTER', 325, 60, 8.2, dark, 'right', 700)
    box(c, 42, 79, 287, 1.6, 0, '#979792')
    box(c, 347, 38, 1.4, 489, 0, '#94948e')
    recess(c, 40, 95, 290, 153, 10)
    for (let i = 0; i < 16; i++) {
      const [x, y] = padXY(i)
      recess(c, x - 53, y - 53, 106, 106, 12)
      const t = 375 + i * 29
      box(c, t, 39, 21, 7, 2.6, '#373835')
      if (i % 4 === 0) box(c, t, 28, 1, 6, 0, '#5a5a57')
      if (i % 4 === 3) box(c, t + 24, 38, 1, 10, 0, '#797975')
    }
    for (let j = 0; j < 3; j++) {
      const x = knobs[j],
        y = 329
      for (let i = 0; i <= 30; i++) {
        const a = ((i - 15) * Math.PI) / 20
        const outer = i % 5 === 0 ? 48 : 45
        c.lineWidth = i % 5 === 0 ? 2.3 : 1.45
        c.strokeStyle = dark
        c.beginPath()
        c.moveTo(x + Math.sin(a) * 40, y - Math.cos(a) * 40)
        c.lineTo(x + Math.sin(a) * outer, y - Math.cos(a) * outer)
        c.stroke()
      }
      c.save()
      c.shadowColor = '#15110ee6'
      c.shadowOffsetY = 19
      c.shadowOffsetX = 10
      c.shadowBlur = 23
      circle(c, x, y, 34, '#0d0e0d')
      circle(c, x, y, 33, '#0d0e0d')
      c.restore()
      label(c, ['TEMPO', 'TONE', 'LEVEL'][j], x, 387, 11, dark, 'center', 700)
    }
    box(c, 42, 411, 287, 1.4, 0, '#91918c')
    for (let j = 0; j < 3; j++) {
      const x = 86 + j * 99
      recess(c, x - 46, 437, 92, 68, 9)
      label(c, ['PLAY', 'STOP', 'KIT'][j], x, 522, 10.5, dark, 'center', 700)
    }
    // Recessed speaker perforations.
    for (let row = 0; row < 4; row++) {
      for (let j = 0; j < 47; j++) {
        const x = 376 + j * 9.36 + (row % 2) * 4.68,
          y = 524 + row * 6.1
        circle(c, x, y + 1, 2, '#e5e5df')
        circle(c, x, y, 2, '#474641')
        circle(c, x, y - 0.3, 1.65, '#141412')
      }
    }
    for (const x of [17, W - 17])
      for (const y of [17, H - 17]) {
        circle(c, x, y + 1, 7, '#ecebe7')
        circle(c, x, y, 7, '#6c6c68')
        circle(c, x, y, 5.5, '#262727')
      }
  })
}

export function padPrint(i) {
  const orange = orangePads.includes(i),
    pale = i < 4
  const ink = pale || orange ? '#34332e' : '#dadbd7'
  return print(100, 100, (c) => {
    const grad = c.createLinearGradient(4, 4, 88, 98)
    grad.addColorStop(0, orange ? '#ff6c2b' : pale ? '#fbf9ef' : '#555654')
    grad.addColorStop(1, orange ? '#ff4506' : pale ? '#d9d8d0' : '#353634')
    box(c, 0, 0, 100, 100, 0, grad)
    // The legend is printed on the rubber.
    const voice = [
      'CHM',
      'BELL',
      'PLK',
      'BASS',
      'TOM H',
      'TOM L',
      'CLV',
      'RIM',
      'SNAP',
      'CLAP',
      'SHK',
      'CRSH',
      'KICK',
      'SNR',
      'HH',
      'OPEN',
    ]
    c.globalAlpha = 0.81
    label(c, voice[i], 13, 80, 10, ink, 'left', 600, 'monospace')
    c.globalAlpha = 1
    label(c, String(i + 1).padStart(2, '0'), 13, 18, 13, ink, 'left', 600)
    box(c, 70, 16, 16, 4, 2, pale || orange ? '#6a5c48' : '#242423')
    box(c, 71, 16, 14, 2.8, 1, orange ? '#fff1a6' : pale ? '#949186' : '#161616')
  })
}

export function transportPrint(i) {
  return print(86, 62, (c) => {
    const ink = i === 1 ? '#e8e6de' : '#191a19'
    box(c, 0, 0, 86, 62, 0, ['#ff5819', '#414240', '#f6f4e9'][i])
    if (i === 0) {
      c.fillStyle = ink
      c.beginPath()
      c.moveTo(36, 20)
      c.lineTo(53, 31)
      c.lineTo(36, 42)
      c.fill()
    } else if (i === 1) box(c, 35, 23, 16, 16, 1, ink)
    else
      for (let j = 0; j < 4; j++)
        box(c, 33 + (j % 2) * 11, 21 + Math.floor(j / 2) * 11, 8.5, 8.5, 1, ink)
  })
}

export function scope() {
  const texture = print(266, 129, () => {})
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  const c = texture.image.getContext('2d')
  let last = -1
  const update = (t, state, reduced) => {
    if (t - last < (state.playing ? 0.034 : 0.075)) return
    last = t
    const hot = '#ff6828'
    const glow = c.createLinearGradient(5, 5, 255, 122)
    glow.addColorStop(0, '#252522')
    glow.addColorStop(0.5, '#100f0c')
    glow.addColorStop(1, '#1d1916')
    box(c, 0, 0, 266, 129, 0, glow)
    for (let x = 12; x < 265; x += 10)
      for (let y = 29; y < 105; y += 10) {
        box(c, x, y, 1, 1, 0, '#73452d')
      }
    box(c, 11, 24, 244, 0.8, 0, '#934220')
    box(c, 11, 105, 244, 0.8, 0, '#934220')
    let readout = 'P' + String(state.kit + 1).padStart(2, '0') + '   ' + state.name.toUpperCase()
    if (t - state.adjustedAt < 1.5 && state.adjusted > 0) {
      readout =
        state.adjusted === 1
          ? 'TONE   ' + Math.round(state.tone * 100) + '%'
          : 'LEVEL   ' + Math.round(state.volume * 100) + '%'
    }
    label(c, state.muted ? 'MUTED' : readout, 11, 14, 11, hot, 'left', 600, 'monospace')
    label(c, state.bpm + ' BPM', 255, 14, 11, hot, 'right', 600, 'monospace')
    const phase = reduced ? 0 : t * (state.playing ? 3.8 : 1.4)
    c.save()
    c.shadowBlur = 7
    c.shadowColor = '#ff4000'
    c.strokeStyle = '#ff7537'
    c.lineWidth = 2
    c.beginPath()
    const listening = state.trace && (state.playing || state.flashes.some((at) => t - at < 0.72))
    let peak = 0
    for (let x = 0; x < 244; x++) {
      const u = x / 244
      const a = Math.sin(u * Math.PI) ** 0.42
      const s =
        Math.sin(u * 18 - phase) +
        0.26 * Math.sin(u * 67 + phase) +
        0.32 * Math.sin(38 * u + phase * 0.6)
      const amp = 0.72 + 0.28 * Math.sin(u * 7 + phase)
      const trace = state.trace
      const y = listening ? trace[Math.floor(u * (trace.length - 1))] * 31 : a * amp * s * 25
      peak = Math.max(peak, Math.abs(y))
      c.lineTo(x + 11, 64 + y)
    }
    c.stroke()
    c.restore()
    for (let i = 0; i < 36; i++) {
      box(
        c,
        12 + i * 6.8,
        114,
        4,
        5,
        0,
        i < (listening ? Math.min(36, peak * 1.4) : 21) ? hot : '#543421',
      )
    }
    texture.needsUpdate = true
  }
  return { texture, update }
}

export function boardPrint() {
  return print(
    W,
    H,
    (c) => {
      box(c, 0, 0, W, H, 0, '#234540')
      for (let i = 0; i < 51; i++) {
        c.strokeStyle = i % 5 === 1 ? '#9c864f' : '#497061'
        c.lineWidth = 1.4
        c.beginPath()
        c.moveTo(27 + i * 16, 12)
        c.lineTo(27 + i * 16, 125 + i * 1.6)
        c.lineTo(71 + i * 15, 162 + i * 1.5)
        c.lineTo(71 + i * 15, 560)
        c.stroke()
        for (let j = 0; j < 8; j++) circle(c, 71 + i * 15, 193 + 44 * j, 2, '#d6b776')
      }
      for (let i = 0; i < 16; i++) {
        const [x, y] = padXY(i)
        c.strokeStyle = '#a2c4a4'
        c.lineWidth = 1.2
        c.strokeRect(x - 37, y - 38, 74, 76)
        label(
          c,
          'SW' + String(i + 1).padStart(2, '0'),
          x + 32,
          y - 44,
          8,
          '#f7edce',
          'right',
          500,
          'monospace',
        )
        for (const sign of [-1, 1]) {
          for (let j = 0; j < 4; j++) {
            circle(c, x + sign * 44, y - 21 + j * 10, 2.7, '#ddbb73')
            circle(c, x + sign * 44, y - 21 + j * 10, 1.2, '#17241c')
          }
        }
      }
      for (let i = 0; i < 3; i++) {
        label(c, 'U0' + (i + 1), 86 + i * 98, 74, 10, '#e3e3c6')
        for (let j = 0; j < 9; j++)
          for (let k = 0; k < 2; k++) box(c, 48 + i * 98 + 73 * k, 225 + j * 5, 8, 2, 1, '#d7ac6e')
      }
      label(c, 'CLK   48.000 MHz', 169, 404, 9, '#fff9da')
      label(c, 'J4  ·  19P', 324, 307, 9, '#fff9da')
      label(c, 'FORMA   /   PULSE-01     REV. A', 50, 480, 16, '#eeeecc', 'left')
    },
    2,
  )
}
