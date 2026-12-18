import { Range } from './Range'
import { useState, useRef } from 'react'
import { names, colors, typeNames } from './mix'
import { noteName } from './gravity'
import Icon from './Icon'

function Cable({ i, patch, action }) {
  const [loose, setLoose] = useState(null)
  const rack = useRef(),
    start = useRef(),
    dragged = useRef(false)
  const endpoint = (port) => (port === 1 ? 66 : 90)
  const x = loose?.x ?? endpoint(patch),
    y = loose?.y ?? 50
  function move(e) {
    if (!start.current) return
    const { left, top, width, height } = rack.current.getBoundingClientRect()
    const x = (100 * (e.clientX - left)) / width,
      y = (100 * (e.clientY - top)) / height
    if (Math.hypot(start.current.x - e.clientX, start.current.y - e.clientY) > 5)
      start.current.drag = true
    if (start.current.drag) setLoose({ x, y })
  }
  function end(e) {
    const startAt = start.current
    dragged.current = !!startAt?.drag
    start.current = null
    setLoose(null)
    if (!startAt || e.type === 'pointercancel' || !startAt.drag) return
    const { left, top, width, height } = rack.current.getBoundingClientRect()
    const x = (100 * (e.clientX - left)) / width,
      y = (e.clientY - top) / height
    if (x >= 46 && x < 108 && y > -0.15 && y < 1.15) action('patch', i, x < 78 ? 1 : 2)
    else if (x < 30 && y >= 0 && y <= 1) action('patch', i, 0)
  }
  const near =
    loose && loose.x >= 46 && loose.x < 108 && loose.y > -15 && loose.y < 115
      ? loose.x < 78
        ? 1
        : 2
      : null
  return (
    <div className="jacks" ref={rack}>
      {(!!patch || loose) && (
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d={'M 10 50 C 14 90, ' + (x - 6) + ' ' + (y + 42) + ', ' + x + ' ' + y}
            fill="none"
            stroke="var(--c)"
            strokeLinecap="round"
            strokeWidth="5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      {['Выход', 'Bass-05', 'Echo-04'].map((title, k) => (
        <button
          key={k}
          className={
            'socket ' +
            (k === near ? 'near ' : '') +
            ((k === 0 || patch === k) && !loose && patch ? 'wired' : '')
          }
          style={{ left: (k ? endpoint(k) : 10) + '%' }}
          aria-label={names[i] + ' — ' + title}
          aria-pressed={k ? patch === k : patch !== 0}
          title={k ? title : 'Сменить выход'}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            dragged.current = false
            start.current = { x: e.clientX, y: e.clientY }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onClick={(e) => {
            if (e.detail && dragged.current) return
            action('patch', i, k ? (patch === k ? 0 : k) : undefined)
          }}
        >
          <i />
        </button>
      ))}
    </div>
  )
}

export default function Mixer({ state, action }) {
  const info = [
    state.name,
    state.tapeName,
    state.routes.map((v, i) => noteName(i, v)).join(' · '),
    typeNames[state.waveType],
  ]
  return (
    <div className="mixer">
      <div className="channel channel-heading">
        <span>Инструмент</span>
        <span>Уровень</span>
        <div className="ports">
          <span>Выход</span>
          <span>Bass-05</span>
          <span>Echo-04</span>
        </div>
      </div>
      {names.map((name, i) => (
        <div key={name} className="channel" style={{ '--c': colors[i] }}>
          <div className="channel-name">
            {name}
            <span>{info[i]}</span>
          </div>
          <div className="fader">
            <Range
              type="range"
              min="0"
              max="100"
              aria-label={'Громкость ' + name}
              value={Math.round(state.levels[i] * 100)}
              onChange={(e) => action('level', i, +e.target.value / 100)}
            />
            <output>{Math.round(state.levels[i] * 100)}%</output>
          </div>
          <Cable i={i} patch={state.patch[i]} action={action} />
        </div>
      ))}
      <p>
        Перетащите кабель в гнездо Bass-05 или Echo-04. Нажмите на гнездо, чтобы подключить или
        отключить канал.
      </p>
      <div className="effects">
        <button
          className="launch"
          aria-pressed={!state.echoBypass}
          onClick={() => action('bypass')}
        >
          <Icon name={state.echoBypass ? 'mute' : 'volume'} size={15} />
          {state.echoBypass ? 'Включить эхо' : 'Выключить эхо'}
        </button>
        <label>
          Повторы
          <Range
            type="range"
            aria-label="Повторы эха"
            value={Math.round(state.feedback * 100)}
            onChange={(e) => action('dial', 3, +e.target.value / 100)}
          />
        </label>
        <label>
          Бас
          <Range
            type="range"
            aria-label="Уровень баса"
            value={Math.round(state.low * 100)}
            onChange={(e) => action('dial', 4, +e.target.value / 100)}
          />
        </label>
      </div>
    </div>
  )
}
