const clamp = (v) => Math.min(1, Math.max(0, v))
const ease = (v) => v * v * (3 - 2 * v)

// Native scrolling supplies the destination. Resolve it once for both the
// DOM and the 3D camera. Wheel, touch, keyboard and scroll bar stay in sync.
export function stagePosition(v) {
  const i = Math.floor(v)
  const u = clamp((v - i - 0.068) / 0.864)
  return i + (u * 0.56 + ease(u) * 0.44)
}

export function journey(stage, story, live, change, anchors) {
  const panels = [...stage.querySelectorAll('.panel')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const last = panels.length - 1
  const span = () => Math.max(1, (story.offsetHeight - innerHeight) / last)
  let step = span(),
    visible = -1,
    current = 0,
    target = 0,
    raf = 0,
    then = 0
  let entry
  function draw(v) {
    const pos = reduced.matches ? Math.round(v) : stagePosition(v)
    const i = Math.round(pos)
    live.current.progress = pos
    if (i !== visible) {
      if (visible >= 0) {
        const panel = panels[visible]
        panel.style.visibility = 'hidden'
        panel.inert = true
      } else panels.forEach((p) => (p.inert = true))
      visible = i
      if (live.current.section !== i) change({ section: i })
    }
    const delta = pos - i,
      amount = 1 - ease(clamp((Math.abs(delta) - 0.088) / 0.295))
    const node = panels[i]
    node.style.opacity = amount
    node.style.transform = 'translate3d(0,' + -delta * 95 + 'px,0)'
    node.style.visibility = amount > 0.001 ? 'visible' : 'hidden'
    node.inert = amount < 0.24
    if (i === 0) {
      const controls = stage.querySelector('.views')
      if (controls) {
        controls.style.opacity = amount
        controls.style.visibility = amount < 0.24 ? 'hidden' : 'visible'
      }
    }
  }
  function tick(time) {
    const dt = then ? Math.min(0.066, (time - then) / 1000) : 1 / 60
    then = time
    current += (target - current) * (1 - Math.exp(-dt * 20))
    if (Math.abs(target - current) < 0.0006) current = target
    draw(current)
    raf = current !== target ? requestAnimationFrame(tick) : 0
    if (!raf) then = 0
  }
  function at(v) {
    cancelAnimationFrame(raf)
    raf = then = 0
    current = target = v
    draw(v)
  }
  function scroll() {
    if (width !== innerWidth) return
    target = clamp(scrollY / (step * last)) * last
    if (reduced.matches || Math.abs(target - current) > 1.3) at(target)
    else if (!raf && Math.abs(current - target) > 0.00005) raf = requestAnimationFrame(tick)
  }
  function go(index, instant = false) {
    const far = Math.abs(current - index) > 1.36
    const direct = instant || far || reduced.matches
    window.scrollTo({ top: step * index, behavior: direct ? 'instant' : 'smooth' })
    if (direct) at(index)
    entry?.cancel()
    if (far && !instant && !reduced.matches) {
      // A shortcut across the whole catalogue skips the intervening camera moves.
      entry = stage.querySelector('.scene').animate(
        [
          { opacity: 0.12, transform: 'scale(.974)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 260, easing: 'cubic-bezier(.19,1,.22,1)' },
      )
      panels[index].animate(
        [
          { opacity: 0.23, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 220, easing: 'cubic-bezier(.19,1,.22,1)' },
      )
    }
  }
  let width = innerWidth
  function resize() {
    step = span()
    if (innerWidth === width) {
      scroll()
      return
    }
    width = innerWidth
    go(Math.round(target), true)
  }
  function hash() {
    const index = anchors.indexOf(location.hash.slice(1))
    if (index !== -1) go(index, true)
  }
  at(clamp(scrollY / (step * last)) * last)
  hash()
  reduced.addEventListener('change', scroll)
  window.addEventListener('hashchange', hash)
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('resize', resize)
  return {
    go,
    dispose() {
      cancelAnimationFrame(raf)
      entry?.cancel()
      reduced.removeEventListener('change', scroll)
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', resize)
    },
  }
}
