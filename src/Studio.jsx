import { Range } from './Range'
import React, { useState, useEffect, useRef } from 'react'
import { kits, pattern, renderWave, instruments, keys } from './audio'
import Icon from './Icon'
import Mixer from './Mixer'
import { mixDefaults, playing } from './mix'

const order = [12, 13, 14, 15, 9, 10, 7, 3, 0, 1, 2, 4, 5, 6, 8, 11]

export default function Studio({ state, action, change, close, buffers, storageWarning }) {
  const mix = state.mixView,
    active = mix ? state.ensemble : state.playing
  const silent = !state.patch.some(
    (p, i) => p && state.levels[i] && (i !== 0 || state.grid.some((row) => row.some(Boolean))),
  )
  const dialog = useRef()
  const [undoStack] = useState(() => kits.map(() => []))
  const stroke = useRef(),
    mouseStroke = useRef(false)
  const history = undoStack[state.kit]
  function remember() {
    history.push({ grid: state.grid, bpm: state.bpm })
    if (history.length > 64) history.shift()
  }
  function undo() {
    if (!history.length) return
    const snapshot = history.pop()
    change({ grid: snapshot.grid })
    if (state.bpm !== snapshot.bpm) action('knob', 0, snapshot.bpm)
  }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    if (state.entry && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Each row inherits the physical pad's origin. Animate sixteen rows
      // instead of promoting all 256 step buttons to separate layers.
      el.style.animation = 'none'
      const tracks = [...el.querySelectorAll('.track:not(.step-numbers)')]
      const bounds = tracks.map((row) => row.getBoundingClientRect())
      const grid = el.querySelector('.scroll-grid')
      if (grid.clientWidth >= grid.scrollWidth - 1 && grid.clientHeight >= grid.scrollHeight - 1) {
        grid.style.overflow = 'visible'
        tracks.forEach((row, r) => {
          const rect = bounds[r],
            origin = state.entry[order[r]]
          const dx = origin.x - rect.left - rect.width / 2,
            dy = origin.y - rect.top - rect.height / 2
          const transform =
            'translate3d(' +
            dx +
            'px,' +
            dy +
            'px,0) scale(' +
            origin.width / rect.width +
            ',' +
            origin.width / rect.height +
            ')'
          row.animate(
            [
              { transform, opacity: 0.75 },
              { transform: 'none', opacity: 1 },
            ],
            {
              duration: 280,
              delay: r * 4,
              easing: 'cubic-bezier(.2,.78,.18,1)',
              fill: 'backwards',
            },
          )
        })
        const enter = el.animate(
          [{ backgroundColor: 'transparent' }, { backgroundColor: '#19191a' }],
          { duration: 285 },
        )
        enter.onfinish = () => {
          grid.style.overflow = ''
        }
      } else
        el.animate(
          [
            { transform: 'translateY(10px)', opacity: 0.3 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 195, easing: 'cubic-bezier(.2,.8,.2,1)' },
        )
    }
    document.documentElement.classList.add('locked')
    return () => {
      el.close()
      document.documentElement.classList.remove('locked')
    }
  }, [])
  const toggle = (i, j, draw = null) => {
    const current = draw?.grid ?? state.grid
    if (draw && current[i][j] === draw.value) return
    if (!draw) remember()
    const track = [...current[i]]
    track[j] = draw ? draw.value : !track[j]
    const grid = [...current]
    grid[i] = track
    if (draw) draw.grid = grid
    change({ grid })
    if (track[j] && !state.playing) action('pad', i)
  }
  function startStroke(event, i, j) {
    mouseStroke.current = event.pointerType === 'mouse' && event.button === 0
    if (!mouseStroke.current) return
    remember()
    stroke.current = { grid: state.grid, value: !state.grid[i][j] }
    toggle(i, j, stroke.current)
  }
  function continueStroke(event, i, j) {
    if (!event.buttons) {
      stroke.current = null
      return
    }
    if (event.pointerType === 'mouse' && stroke.current) toggle(i, j, stroke.current)
  }
  async function save() {
    setBusy(true)
    setError('')
    try {
      const file = await renderWave(state, mix, buffers)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download =
        (mix ? 'FORMA-8bars-' : 'Pulse-01-') + state.name + '-' + state.bpm + 'bpm.wav'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch {
      setError('Не удалось записать WAV. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }
  const empty = state.grid.every((track) => track.every((v) => !v))
  return (
    <dialog
      ref={dialog}
      className={mix ? 'studio mixing' : 'studio'}
      aria-labelledby="studio-title"
      onCancel={close}
      onPointerUp={() => {
        stroke.current = null
      }}
      onPointerCancel={() => {
        stroke.current = null
      }}
      onKeyDown={(e) => {
        if (!mix && (e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey) {
          e.preventDefault()
          undo()
        }
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="studio-body">
        <div className="studio-head">
          <img src="./mark.svg" alt="" />
          <h2 id="studio-title">Студия</h2>
          <div className="switch">
            {['Ритм', 'Микс'].map((name, i) => (
              <button
                key={i}
                aria-pressed={mix === !!i}
                onClick={() => {
                  setError('')
                  change({ mixView: !!i })
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <button className="circle" aria-label="Закрыть студию" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <div className="transport">
          <button
            className="cta"
            onClick={() => action(mix ? 'mix' : 'play')}
            disabled={!active && (mix ? silent : empty)}
          >
            <Icon name={active ? 'pause' : 'play'} size={17} />
            {active ? 'Стоп' : mix ? 'Играть вместе' : 'Играть'}
          </button>
          {mix && playing(state) && !active && (
            <button onClick={() => action('halt')}>Остановить всё</button>
          )}
          {!mix && (
            <select
              aria-label="Набор звуков"
              value={state.kit}
              onChange={(e) => action('select', Number(e.target.value))}
            >
              {kits.map(({ name }, i) => (
                <option value={i} key={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
          <label>
            Темп{' '}
            <Range
              type="range"
              aria-label="Темп"
              min="60"
              max="180"
              value={state.bpm}
              onChange={(e) => action('knob', 0, +e.target.value)}
            />
            <output>{state.bpm} BPM</output>
          </label>
          {!mix && (
            <label>
              Тон{' '}
              <Range
                type="range"
                aria-label="Тон"
                min="0"
                max="100"
                value={Math.round(state.tone * 100)}
                onChange={(e) => action('knob', 1, +e.target.value / 100)}
              />
            </label>
          )}
          <label>
            <button
              className="audio"
              onClick={() => action('mute')}
              aria-label={state.muted ? 'Включить звук' : 'Выключить звук'}
            >
              <Icon name={state.muted || !state.volume ? 'mute' : 'volume'} size={18} />
            </button>
            <Range
              type="range"
              aria-label="Громкость"
              min="0"
              max="100"
              value={state.muted ? 0 : Math.round(state.volume * 100)}
              onChange={(e) => action('knob', 2, +e.target.value / 100)}
            />
          </label>
        </div>
        {mix ? (
          <Mixer state={state} action={action} />
        ) : (
          <div className="scroll-grid">
            <div className="steps">
              <div className="track step-numbers">
                <span>Звук</span>
                {state.grid[0].map((_, i) => (
                  <span key={i} className={i === state.step ? 'now' : ''}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                ))}
              </div>
              {order.map((id) => (
                <div key={id} className="track">
                  <button className="track-name" onClick={() => action('pad', id)}>
                    <kbd>{keys[id].toUpperCase()}</kbd>
                    {instruments[id]}
                  </button>
                  {state.grid[id].map((on, j) => (
                    <button
                      key={j}
                      className={'cell ' + (state.step === j ? 'current' : '')}
                      aria-label={instruments[id] + ', шаг ' + (j + 1)}
                      aria-pressed={on}
                      onPointerDown={(e) => startStroke(e, id, j)}
                      onPointerEnter={(e) => continueStroke(e, id, j)}
                      onClick={(e) => {
                        if (!e.detail || !mouseStroke.current) toggle(id, j)
                        mouseStroke.current = false
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="studio-foot">
          {mix ? (
            <>
              <button
                onClick={() => {
                  change({
                    patch: mixDefaults.patch,
                    levels: mixDefaults.levels,
                    echoBypass: false,
                  })
                  action('dial', 4, mixDefaults.low)
                  action('dial', 3, mixDefaults.feedback)
                  action('dial', 2, mixDefaults.delay)
                }}
              >
                <Icon name="reset" size={17} />
                Сбросить микс
              </button>
              <span>{silent ? 'Подключите канал' : '8 тактов'}</span>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  remember()
                  change({ grid: pattern(state.kit) })
                  action('knob', 0, kits[state.kit].bpm)
                }}
                aria-label="Вернуть исходный ритм"
                title="Вернуть исходный ритм"
              >
                <Icon name="reset" size={17} />
                Сбросить
              </button>
              <button
                onClick={() => {
                  remember()
                  change({ grid: state.grid.map((track) => track.map(() => false)) })
                }}
                disabled={empty}
              >
                <Icon name="clear" size={17} />
                Очистить
              </button>
              <button
                className="undo"
                onClick={undo}
                disabled={!history.length}
                title="Отменить последнее изменение (Ctrl+Z)"
                aria-label="Отменить последнее изменение"
              >
                <Icon name="undo" size={17} />
                <span>Отменить</span>
              </button>
              <span className="save-hint">
                {empty
                  ? 'Нажмите на ячейку, чтобы добавить звук'
                  : storageWarning
                    ? 'До закрытия вкладки'
                    : 'Ритм сохранится в браузере'}
              </span>
            </>
          )}
          <button
            className="launch"
            onClick={save}
            disabled={busy || (mix ? silent : empty) || !state.volume}
            title={!state.volume ? 'Увеличьте громкость' : undefined}
          >
            <Icon name="export" size={17} />
            {busy ? 'Запись…' : mix ? 'Скачать микс WAV' : 'Скачать WAV'}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    </dialog>
  )
}
