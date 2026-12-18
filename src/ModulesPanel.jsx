import { Range } from './Range'
import { params, delaySeconds, typeNames, colors, names } from './mix'
import Icon from './Icon'

export function ModulesPanel({ state, action, open }) {
  const { ensemble, echoBypass, wavePlaying } = state
  function slider(i, label) {
    const value = i === 5 && state.muted ? 0 : state[params[i]]
    const readout =
      i === 2
        ? Math.round(1000 * delaySeconds(state)) + ' мс'
        : i === 4
          ? ((value - 0.5) * 22).toFixed(1) + ' дБ'
          : Math.round(value * 100) + '%'
    return (
      <label className="scrub">
        {label}
        <Range
          aria-label={label}
          aria-valuetext={readout}
          type="range"
          min="0"
          max="100"
          step={i === 2 ? 25 : 1}
          value={Math.round(value * 100)}
          onChange={(e) => action('dial', i, +e.target.value / 100)}
        />
        <span>{readout}</span>
      </label>
    )
  }
  function play(type, on, copy) {
    return (
      <button className="cta" onClick={() => action(type)} aria-pressed={on}>
        <Icon name={on ? 'pause' : 'play'} />
        {on ? 'Остановить' : copy}
      </button>
    )
  }
  const all = play('mix', ensemble, 'Играть вместе')
  return (
    <>
      <section id="wave" className="panel device module assembly">
        <h2>Wave-03</h2>
        <p>Нажимайте клавиши синтезатора или запустите арпеджио. Выберите форму волны.</p>
        <div className="options">
          {typeNames.map((name, i) => (
            <button
              key={name}
              aria-pressed={state.waveType === i}
              onClick={() => action('shape', i)}
            >
              {name}
            </button>
          ))}
        </div>
        {slider(0, 'Фильтр')}
        {slider(1, 'Затухание')}
        <div className="preview">{play('wave', wavePlaying, 'Арпеджио')}</div>
      </section>
      <section id="echo" className="panel device module">
        <h2>Echo-04</h2>
        <p>Педаль повторяет звук в такт музыке. Задайте интервал и послушайте, как затихает эхо.</p>
        {slider(2, 'Задержка')}
        {slider(3, 'Повторы')}
        <div className="preview">
          <button className="cta" onClick={() => action('testEcho')}>
            <Icon name="play" />
            Импульс
          </button>
          <button className="launch" aria-pressed={!echoBypass} onClick={() => action('bypass')}>
            {echoBypass ? 'Включить эхо' : 'Выключить эхо'}
          </button>
        </div>
      </section>
      <section id="bass" className="panel assembly device module">
        <h2>Bass-05</h2>
        <p>
          На эти колонки приходит звук всей студии. Поднимите бас и следите за движением диффузоров.
        </p>
        {slider(4, 'Низкие частоты')}
        {slider(5, 'Громкость')}
        <div className="preview">{all}</div>
      </section>
      <section id="forma" className="panel device module">
        <h2>FORMA</h2>
        <p>Четыре партии в одном темпе. Нажмите на канал, чтобы сменить выход или отключить его.</p>
        <div className="routes">
          {names.map((name, i) => (
            <button
              key={name}
              onClick={() => action('patch', i)}
              style={{ '--c': state.patch[i] ? colors[i] : '#626262' }}
            >
              {name}
              <span>{['Выкл', 'Bass', 'Эхо'][state.patch[i]]}</span>
            </button>
          ))}
        </div>
        <div className="preview">
          {all}
          <button className="launch" onClick={open}>
            Микшер
            <Icon name="launch" size={16} />
          </button>
        </div>
      </section>
    </>
  )
}
