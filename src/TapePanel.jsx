import { Range } from './Range'
import { useEffect, useState, useRef } from 'react'
import Icon from './Icon'
import { records, stamp } from './tape'

export function TapePanel({ state, action, deck, load }) {
  const input = useRef()
  const [time, setTime] = useState(0)
  useEffect(() => {
    if (state.section !== 3 && state.section !== 4) return
    const tick = () => setTime(deck?.position ?? 0)
    tick()
    const id = setInterval(tick, 110)
    return () => clearInterval(id)
  }, [state.section, deck])
  const seek = (
    <label className="scrub">
      <span>{stamp(time)}</span>
      <Range
        type="range"
        aria-label="Позиция на ленте"
        aria-valuetext={stamp(time) + ' из ' + stamp(state.tapeDuration)}
        min={0}
        max={state.tapeDuration}
        step={0.01}
        value={time}
        onChange={(e) => {
          action('seek', +e.target.value)
          setTime(+e.target.value)
        }}
      />
      <span>{stamp(state.tapeDuration)}</span>
    </label>
  )
  const transport = (
    <div className="preview">
      <button className="cta" onClick={() => action('tape')}>
        <Icon name={state.tapePlaying ? 'pause' : 'play'} />
        {state.tapePlaying ? 'Пауза' : 'Слушать'}
      </button>
      <button className="circle" onClick={() => action('rew')} aria-label="Перемотать назад">
        <Icon name="prev" />
      </button>
      <button className="circle" onClick={() => action('ff')} aria-label="Перемотать вперёд">
        <Icon name="next" />
      </button>
    </div>
  )
  return (
    <>
      <section className="panel device" id="tape" aria-label="Кассетная дека">
        <h2>Tape-02</h2>
        <div className="choice">
          <select
            value={state.record}
            aria-label="Кассета"
            onChange={(e) => action('record', +e.target.value)}
          >
            {records.map((r, i) => (
              <option key={i} value={i}>
                {r.name}
              </option>
            ))}
            {state.custom && <option value="3">{state.custom}</option>}
          </select>
          <button onClick={() => input.current.click()} disabled={state.loading}>
            {state.loading ? 'Загрузка…' : 'Свой файл'}
            <Icon name="up" size={16} />
          </button>
          <input
            hidden
            type="file"
            accept="audio/*"
            aria-label="Загрузить аудиофайл"
            ref={input}
            onChange={(e) => {
              load(e.target.files[0])
              e.target.value = ''
            }}
          />
        </div>
        {seek}
        {transport}
      </section>
      <section className="panel assembly device" id="reels" aria-label="Механика кассеты">
        <h2>
          Магнитная <br />
          лента
        </h2>
        <p>Крутите катушки для перемотки. Добавьте шум и&nbsp;лёгкое дрожание старой записи.</p>
        {seek}
        <label className="scrub">
          Износ
          <Range
            aria-label="Износ ленты"
            type="range"
            value={Math.round(state.tapeAge * 100)}
            onChange={(e) => action('age', +e.target.value / 100)}
          />
          <span>{Math.round(state.tapeAge * 100)}%</span>
        </label>
        {transport}
      </section>
    </>
  )
}
