import { Range } from './Range'
import React, { useEffect, useRef, useState } from 'react'
import '@fontsource-variable/onest'
import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/ibm-plex-mono/cyrillic-500.css'
import './style.css'
import './layout.css'
import './devices.css'
import './console.css'
import { params, playing, tapeSpeed, names } from './mix'
import { ModulesPanel } from './ModulesPanel'
import { TapePanel } from './TapePanel'
import { records } from './tape'
import { noteName } from './gravity'
import Icon from './Icon.jsx'
import Studio from './Studio.jsx'
import { Transport, initialState, pattern, keys, kits, instruments } from './audio.js'
import { readPattern, storePattern } from './patterns'
import { journey } from './journey'
import { mountScene } from './scene.js'

const pages = ['Pulse-01', 'Tape-02', 'Gravity', 'Wave-03', 'Echo-04', 'Bass-05', 'Микс']
const destinations = [0, 3, 5, 6, 7, 8, 9]
const nextPage = [
  'Листайте вниз',
  'К звукам',
  'К Tape-02',
  'К механике',
  'К Gravity',
  'К Wave-03',
  'К Echo-04',
  'К Bass-05',
  'Собрать микс',
  'В начало',
]
const anchors = [
  'overview',
  'anatomy',
  'sounds',
  'tape',
  'reels',
  'gravity',
  'wave',
  'echo',
  'bass',
  'forma',
]
const lastPage = anchors.length - 1
const views = ['Вид под углом', 'Вид сверху', 'Вид сбоку']
const details = [
  [
    'Корпус',
    'Под верхней панелью расположены плата и основание. Потяните за корпус, чтобы рассмотреть каждую деталь.',
  ],
  [
    'Пэды',
    'У каждого из 16 пэдов свой звук. Нажмите на пэд или сыграйте с клавиатуры, начиная с клавиш 1, 2, 3, 4.',
  ],
  [
    'Плата',
    'Нажмите на круглый контакт или сыграйте с клавиатуры. Импульс покажет путь сигнала по плате.',
  ],
]
const wave = [
  6, 12, 17, 10, 8, 21, 29, 14, 24, 38, 28, 17, 25, 12, 9, 14, 22, 11, 7, 12, 6, 10, 17, 25, 15, 19,
  34, 24, 13, 21, 31, 23, 19, 8, 12, 17, 10, 6, 11, 5,
]
function Wave({ playing, step, live, active }) {
  const group = useRef()
  useEffect(() => {
    if (!active || !playing || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const bars = [...group.current.children]
    let frame,
      last = 0
    function meter(t) {
      frame = requestAnimationFrame(meter)
      if (t - last < 30 || !live.current.trace) return
      last = t
      const samples = live.current.trace
      for (let i = 0; i < bars.length; i++) {
        let peak = 0
        for (let k = 0; k < 24; k++) peak = Math.max(peak, Math.abs(samples[i * 24 + k]))
        bars[i].style.transform = 'scaleY(' + (3 + Math.min(36, peak * 49)) / wave[i] + ')'
      }
    }
    frame = requestAnimationFrame(meter)
    return () => {
      cancelAnimationFrame(frame)
      bars.forEach((bar) => (bar.style.transform = ''))
    }
  }, [active, playing])
  return (
    <span ref={group} className={'wave ' + (playing ? 'running' : '')} aria-hidden="true">
      {wave.map((n, i) => (
        <i
          key={i}
          className={playing && i <= (step / 15) * 39 ? 'played' : ''}
          style={{ height: n + 'px' }}
        />
      ))}
    </span>
  )
}

function Fallback({ state, action }) {
  const n = state.section
  const side = [1, 4, 6, 8].includes(n) ? 0.32 : 0.68
  const title = pages.findLast((_, i) => destinations[i] <= n)
  const buttons =
    n === 3 || n === 4
      ? [
          ['Перемотать', 'rew'],
          ['Вперёд', 'ff'],
          ['Сменить кассету', 'record'],
          [state.door ? 'Закрыть' : 'Извлечь', 'eject'],
        ]
      : n === 5
        ? state.routes.map((v, i) => [noteName(i, v), 'gate', i])
        : n === 6
          ? 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ').map((str, i) => [str, 'key', i])
          : n === 7
            ? [
                ['Импульс', 'testEcho'],
                [state.echoBypass ? 'Вкл.' : 'Выкл.', 'bypass'],
              ]
            : n === 8
              ? [
                  [state.ensemble ? 'Стоп' : 'Играть вместе', 'mix'],
                  [state.muted ? 'Включить звук' : 'Заглушить', 'mute'],
                ]
              : names.map((name, i) => [name, 'patch', i])
  if (n > 2)
    return (
      <div className="fallback" style={{ '--at': side }}>
        <strong>{title}</strong>
        <div className={n === 6 ? 'piano' : 'auxiliary'}>
          {buttons.map(([copy, type, id], i) => (
            <button key={i} onClick={() => action(type, id)}>
              {copy}
            </button>
          ))}
        </div>
      </div>
    )
  return (
    <div className="fallback" style={{ '--at': side }}>
      <strong>Pulse-01</strong>
      <div>
        {keys.map((k, i) => (
          <button
            key={k}
            className={state.flashes[i] > performance.now() / 1000 - 0.18 ? 'lit' : ''}
            onClick={() => action('pad', i)}
          >
            {instruments[i]}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const live = useRef(null),
    arrangements = useRef(null)
  if (!arrangements.current) arrangements.current = kits.map((_, i) => readPattern(i))
  if (!live.current)
    live.current = {
      ...initialState(),
      ...arrangements.current[0],
      view: 0,
      progress: 0,
      section: 0,
      mode: 0,
      studio: false,
    }
  const [state, setState] = useState(live.current)
  const [menu, setMenu] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [message, notify] = useState('')
  const nav = useRef(),
    canvas = useRef(),
    stage = useRef(),
    story = useRef(),
    audio = useRef()
  const [storageWarning, setStorageWarning] = useState(false)
  useEffect(() => {
    const { kit, grid, bpm } = state
    const persist = () => {
      setStorageWarning(!storePattern(kit, grid, bpm))
    }
    if (arrangements.current[kit]?.grid === grid && arrangements.current[kit]?.bpm === bpm) return
    arrangements.current[kit] = { grid, bpm }
    const timer = setTimeout(persist, 230)
    window.addEventListener('pagehide', persist)
    return () => {
      window.removeEventListener('pagehide', persist)
      clearTimeout(timer)
      if (live.current.kit !== kit) storePattern(kit, grid, bpm)
    }
  }, [state.kit, state.grid, state.bpm])
  function change(update) {
    live.current = { ...live.current, ...update }
    setState(live.current)
  }

  if (!audio.current)
    audio.current = new Transport(
      () => live.current,
      (step, ids, key) => {
        const flashes = [...live.current.flashes]
        ids.forEach((id) => (flashes[id] = performance.now() / 1000))
        change({
          flashes,
          ...(step != null ? { step } : {}),
          ...(key != null ? { key, keyTime: performance.now() / 1000 } : {}),
        })
      },
    )

  async function load(file) {
    if (!file) return
    try {
      change({ loading: true })
      audio.current.init()
      await audio.current.tape.load(file)
      change({ custom: file.name })
      action('record', 3)
    } catch {
      notify('Не удалось прочитать запись. Попробуйте MP3 или WAV.')
    } finally {
      change({ loading: false })
    }
  }
  function action(type, id, value) {
    const a = audio.current
    const s = live.current
    if (
      [
        'play',
        'stop',
        'kit',
        'tape',
        'rew',
        'ff',
        'eject',
        'record',
        'tapeStop',
        'bypass',
      ].includes(type)
    ) {
      s.press = type
      s.pressTime = performance.now() / 1000
    }
    try {
      const manual = ['play', 'pad', 'listen'].includes(type)
        ? 0
        : type === 'tape'
          ? 1
          : type === 'gravity'
            ? 2
            : ['wave', 'key'].includes(type)
              ? 3
              : -1
      const disconnected = manual >= 0 && (!s.patch[manual] || s.levels[manual] === 0)
      if (type === 'mix' || type === 'halt') {
        const on = type === 'mix' && !s.ensemble
        if (
          on &&
          !s.patch.some(
            (p, i) => p && s.levels[i] && (i !== 0 || s.grid.some((row) => row.some(Boolean))),
          )
        )
          return notify('Подключите хотя бы один канал и поднимите его громкость.')
        change({
          ensemble: on,
          playing: on,
          gravityPlaying: on,
          wavePlaying: on,
          tapePlaying: on,
          door: false,
          step: -1,
        })
        a.all(on)
      } else if (type === 'level' || type === 'patch') {
        const field = type === 'level' ? 'levels' : 'patch'
        const next = s[field].slice()
        next[id] = value ?? (next[id] + 1) % 3
        change({ [field]: next })
        a.volume()
      } else if (type === 'dial') {
        change({
          [params[id]]: id === 2 ? Math.round(value * 4) / 4 : value,
          ...(id === 5 ? { muted: false } : {}),
        })
        a.volume()
      } else if (type === 'wave') {
        a.setWave(!s.wavePlaying)
        change({ wavePlaying: !s.wavePlaying, ensemble: false })
      } else if (type === 'key') {
        a.note(id)
      } else if (type === 'shape') {
        change({ waveType: id })
      } else if (type === 'testEcho') {
        a.testEcho()
      } else if (type === 'bypass') {
        change({ echoBypass: !s.echoBypass })
        a.volume()
      } else if (type === 'gravity') {
        a.setGravity(!s.gravityPlaying)
        change({ gravityPlaying: !s.gravityPlaying, ensemble: false })
      } else if (type === 'gate') {
        const routes = s.routes.slice()
        routes[id] = (routes[id] + 1) % 3
        change({ routes })
      } else if (
        ['tape', 'tapeStop', 'record', 'seek', 'rew', 'ff', 'eject', 'age'].includes(type)
      ) {
        a.init()
        const player = a.tape
        if (type === 'age') {
          player.setAge(id)
          change({ tapeAge: id })
        } else if (type === 'record') {
          const idx = id ?? (s.record + 1) % (s.custom ? 4 : 3)
          player.stop()
          player.seek(0)
          const duration = idx === 3 ? player.buffers[3].duration : 16
          if (s.tapePlaying) player.play(idx, s.tapeAge, s.ensemble ? tapeSpeed(s, duration) : 1)
          change({
            record: idx,
            tapeName: records[idx]?.name ?? s.custom,
            tapeDuration: duration,
            door: false,
          })
        } else if (type === 'tape' || type === 'tapeStop') {
          const playing = type === 'tape' && !s.tapePlaying
          if (playing) player.play(s.record, s.tapeAge)
          else player.stop()
          if (type === 'tapeStop') player.seek(0)
          change({ tapePlaying: playing, door: false, ensemble: false })
        } else if (type === 'eject') {
          player.stop()
          change({ door: !s.door, tapePlaying: false, ensemble: false })
        } else {
          const n =
            type === 'seek'
              ? id
              : player.position + (type === 'ff' ? 1 : -1) * Math.min(10, s.tapeDuration / 8)
          player.seek(Math.min(s.tapeDuration - 0.001, Math.max(0, n)))
        }
      } else if (type === 'play' || type === 'stop') {
        if ((s.playing && type === 'play') || type === 'stop') {
          a.stop()
          change({ playing: false, step: -1, ensemble: false })
        } else {
          a.start()
          change({ playing: true })
        }
      } else if (type === 'pad') {
        a.hit(id)
      } else if (type === 'kit' || type === 'listen' || type === 'select') {
        const i = type === 'kit' ? (s.kit + 1) % kits.length : id
        if (type === 'listen' && s.kit === i && s.playing) return action('stop')
        if (i !== s.kit) {
          arrangements.current[s.kit] = { grid: s.grid, bpm: s.bpm }
          const next = arrangements.current[i] ?? { grid: pattern(i), bpm: kits[i].bpm }
          change({ kit: i, name: kits[i].name, ...next, step: -1 })
          a.volume()
        }
        if (type === 'listen' || s.playing) {
          a.start()
          change({ playing: true })
        }
      } else if (type === 'knob') {
        const prop = ['bpm', 'tone', 'volume'][id]
        change({
          [prop]: value,
          ...(id === 2 ? { muted: false } : {}),
          adjusted: id,
          adjustedAt: performance.now() / 1000,
        })
        a.volume()
      } else if (type === 'mute') {
        change({ muted: s.volume > 0 && !s.muted, volume: s.volume || 0.7 })
        a.volume()
      }
      notify(disconnected ? names[manual] + ' не слышно. Проверьте выход и уровень в микшере.' : '')
    } catch (error) {
      notify('Не удалось включить звук. Проверьте разрешения браузера.')
      console.error(error)
      a.all(false)
      change({
        playing: false,
        wavePlaying: false,
        gravityPlaying: false,
        tapePlaying: false,
        ensemble: false,
      })
    }
  }

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => notify(''), 4200)
    return () => clearTimeout(timer)
  }, [message])

  function go(i) {
    setMenu(false)
    nav.current.go(i)
  }

  useEffect(() => {
    const el = stage.current
    nav.current = journey(el, story.current, live, change, anchors)
    function outside(e) {
      if (!e.target.closest('header')) setMenu(false)
    }
    window.addEventListener('pointerdown', outside)
    const release = mountScene(
      canvas.current,
      () => {
        const s = live.current
        if (s.studio) return s
        s.trace = audio.current.sample()
        if (s.section === 3 || s.section === 9) s.tapeTrace = audio.current.tape?.sample()
        live.current.tapeClock = audio.current.tape?.position ?? 0
        live.current.gravityStep = audio.current.phase
        return live.current
      },
      action,
    )
    if (!release) setFallback(true)
    function keydown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.key === 'Escape') setMenu(false)
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return
      const code = e.code.replace(/^(Digit|Key)/, '').toLowerCase()
      const pad = keys.indexOf(code)
      const s = live.current
      const piano = 'zsxdcvgbhnjm'.indexOf(code)
      if (!s.studio && s.section === 6) {
        if (piano >= 0) action('key', piano)
      } else if (pad !== -1 && (s.studio || s.section <= 2 || s.section === 9)) action('pad', pad)
      if (e.code === 'Space' && !e.target.closest('button,a')) {
        e.preventDefault()
        action(
          s.studio
            ? s.mixView
              ? 'mix'
              : 'play'
            : ['play', 'play', 'play', 'tape', 'tape', 'gravity', 'wave', 'testEcho', 'mix', 'mix'][
                s.section
              ],
        )
      }
      if (live.current.studio) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const s = live.current,
          field = s.section === 0 ? 'view' : 'mode'
        if (s.section < 2) change({ [field]: (s[field] + (e.key === 'ArrowRight' ? 1 : 2)) % 3 })
      }
    }
    window.addEventListener('keydown', keydown)
    return () => {
      release?.()
      audio.current.close()
      nav.current.dispose()
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', keydown)
    }
  }, [])

  const open = () => {
    setMenu(false)
    change({
      studio: true,
      mixView: live.current.section > 2,
      entry: live.current.section <= 2 && !fallback ? live.current.projectPads?.() : null,
    })
  }
  const emptyBeat = state.grid.every((row) => !row.some(Boolean))
  const quiet = state.muted || !state.volume
  const explain = [
    'Потяните, чтобы вращать',
    'Потяните корпус, чтобы вращать',
    'Нажимайте пэды на корпусе',
    'Крутите катушки для перемотки',
    'Крутите катушки для перемотки',
    'Нажмите переключатель дорожки',
    'Играйте на клавишах от Z до M',
    'Нажмите педаль для сравнения',
    state.ensemble ? 'Нажмите динамик для остановки' : 'Нажмите динамик для запуска',
    'Нажмите кабель, чтобы сменить выход',
  ]
  return (
    <>
      <main className="story" ref={story} style={{ height: anchors.length * 100 + 'dvh' }}>
        <div className="stage" ref={stage}>
          <div className="shadow" />
          <canvas
            ref={canvas}
            className="scene"
            aria-label={
              [
                'Драм-машина Pulse-01. Используйте клавиши от 1 до V.',
                'Корпус Pulse-01',
                'Пэды Pulse-01',
                'Дека Tape-02',
                'Кассета Tape-02',
                'Кинетическая установка Gravity',
                'Синтезатор Wave-03. Используйте клавиши от Z до M.',
                'Педаль Echo-04',
                'Акустика Bass-05',
                'Студия FORMA',
              ][state.section]
            }
          />
          <div className="model-tip" hidden aria-hidden="true" />
          {fallback && <Fallback state={state} action={action} />}
          <header>
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault()
                go(0)
              }}
              className="brand"
              aria-label="Forma, к началу"
            >
              <img src="./mark.svg" alt="" />
              forma
            </a>
            <nav id="nav" className={menu ? 'expanded' : ''} aria-label="Разделы">
              {pages.map((name, i) => (
                <a
                  key={name}
                  href={'#' + anchors[destinations[i]]}
                  aria-current={
                    state.section >= destinations[i] && state.section < (destinations[i + 1] ?? 99)
                      ? 'location'
                      : undefined
                  }
                  onClick={(e) => {
                    e.preventDefault()
                    go(destinations[i])
                  }}
                >
                  {name}
                </a>
              ))}
            </nav>
            <div className="tools">
              {state.section === 0 &&
                (state.ensemble ||
                  state.tapePlaying ||
                  state.wavePlaying ||
                  state.gravityPlaying) && (
                  <button
                    className="audio master-halt"
                    aria-label="Остановить всё"
                    onClick={() => action('halt')}
                  >
                    <Icon name="pause" size={17} />
                  </button>
                )}
              <button
                className="audio"
                onClick={() => action('mute')}
                aria-label={quiet ? 'Включить звук' : 'Выключить звук'}
                title={quiet ? 'Включить звук' : 'Выключить звук'}
              >
                <Icon name={quiet ? 'mute' : 'volume'} size={20} />
              </button>
              <button className="launch" onClick={open}>
                Открыть студию <Icon name="launch" size={17} />
              </button>
              <button
                className="menu"
                onClick={() => setMenu(!menu)}
                aria-expanded={menu}
                aria-label={menu ? 'Закрыть меню' : 'Открыть меню'}
                aria-controls="nav"
              >
                <Icon name={menu ? 'close' : 'menu'} />
              </button>
            </div>
          </header>

          <section className="panel hero" id="overview" aria-label="Обзор">
            <h1>Pulse-01</h1>
            <p>
              Виртуальная драм-машина с&nbsp;16&nbsp;пэдами и&nbsp;пошаговым секвенсором. Играйте
              прямо в&nbsp;браузере.
            </p>
            <div className="preview">
              <button
                className="cta"
                onClick={() => (!state.playing && emptyBeat ? open() : action('play'))}
                aria-pressed={state.playing}
              >
                <Icon name={state.playing ? 'pause' : 'play'} />
                {state.playing ? 'Остановить' : emptyBeat ? 'Собрать бит' : 'Слушать демо'}
              </button>
              <Wave
                active={!state.studio && state.section === 0}
                live={live}
                playing={state.playing}
                step={state.step}
              />
            </div>
          </section>

          <section className="panel assembly" id="anatomy" aria-label="Устройство">
            <h2>Устройство</h2>
            <div className="options">
              {details.map(([name], i) => (
                <button
                  key={name}
                  aria-pressed={state.mode === i}
                  onClick={() => change({ mode: i })}
                >
                  {name}
                </button>
              ))}
            </div>
            <p aria-live="polite">{details[state.mode][1]}</p>
          </section>

          <section className="panel sounds" id="sounds" aria-label="Звуки">
            <h2>Звуки</h2>
            <div className="bank">
              {kits.map((kit, i) => {
                const playing = state.kit === i && state.playing
                return (
                  <button key={kit.name} onClick={() => action('listen', i)} aria-pressed={playing}>
                    <Icon name={playing ? 'pause' : 'play'} size={19} />
                    <span>{kit.name}</span>
                    <small>
                      {state.kit === i ? state.bpm : (arrangements.current[i]?.bpm ?? kit.bpm)} BPM
                    </small>
                  </button>
                )
              })}
            </div>
            <button className="cta" onClick={open}>
              Собрать свой бит <Icon name="launch" size={18} />
            </button>
          </section>

          <TapePanel state={state} action={action} deck={audio.current.tape} load={load} />
          <section className="panel device" id="gravity" aria-label="Gravity">
            <h2>Gravity</h2>
            <p>Шарики ударяют по пластинам. Переключайте дорожки, чтобы менять ноты.</p>
            <div className="options gates">
              {state.routes.map((path, i) => (
                <button
                  key={i}
                  onClick={() => action('gate', i)}
                  aria-label={'Дорожка ' + (i + 1) + ', ' + noteName(i, path)}
                >
                  <span style={{ transform: 'rotate(' + (path - 1) * 32 + 'deg)' }}>
                    <Icon name="down" size={16} />
                  </span>
                  {noteName(i, path)}
                </button>
              ))}
            </div>
            <label className="scrub">
              Темп
              <Range
                type="range"
                aria-label="Темп Gravity"
                min="60"
                max="180"
                value={state.bpm}
                onChange={(e) => action('knob', 0, +e.target.value)}
              />
              <span>{state.bpm} BPM</span>
            </label>
            <div className="preview">
              <button className="cta" onClick={() => action('gravity')}>
                <Icon name={state.gravityPlaying ? 'pause' : 'play'} />
                {state.gravityPlaying ? 'Остановить' : 'Запустить'}
              </button>
            </div>
          </section>
          <ModulesPanel state={state} action={action} open={open} />
          <div className="bottom">
            <button className="scroll" onClick={() => go((state.section + 1) % anchors.length)}>
              <span>
                <svg className="travel" viewBox="0 0 36 36" aria-hidden="true">
                  <circle
                    cx="18"
                    cy="18"
                    r="17"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset={1 - (state.section + 1) / anchors.length}
                  />
                </svg>
                <Icon name={state.section === lastPage ? 'up' : 'down'} size={17} />
              </span>
              {nextPage[state.section]}
            </button>
            {!fallback && (
              <div className="hint">
                <Icon name="orbit" size={24} />
                <span>{explain[state.section]}</span>
              </div>
            )}
            {state.section === 0 && !fallback && (
              <div className="views">
                <span aria-live="polite" aria-label={views[state.view]}>
                  0{state.view + 1}
                  <i>/</i>
                  <em>03</em>
                </span>
                <button
                  className="circle"
                  aria-label="Предыдущий ракурс"
                  onClick={() => change({ view: (state.view + 2) % 3 })}
                >
                  <Icon name="prev" />
                </button>
                <button
                  className="circle"
                  aria-label="Следующий ракурс"
                  onClick={() => change({ view: (state.view + 1) % 3 })}
                >
                  <Icon name="next" />
                </button>
              </div>
            )}
            {state.section !== 0 && playing(state) && (
              <button className="circle" onClick={() => action('halt')} aria-label="Остановить всё">
                <Icon name="pause" />
              </button>
            )}
          </div>
          {message && (
            <div className="notice" role="alert">
              {message}
            </div>
          )}
        </div>
      </main>
      {state.studio && (
        <Studio
          state={state}
          action={action}
          change={change}
          buffers={audio.current.tape?.buffers}
          storageWarning={storageWarning}
          close={() => change({ studio: false })}
        />
      )}
    </>
  )
}
