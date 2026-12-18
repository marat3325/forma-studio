// Adapt to consecutive slow frames, not an isolated shader compile or a
// paused tab. Size changes are discrete so the GPU can reuse its buffers.
const scales = [1, 0.82, 0.7, 0.6]

export function resolution(renderer) {
  let full, active, w, h, ratio
  let tier = 0,
    slow = 0,
    fast = 0

  function resize(width, height, dpr) {
    w = width
    h = height
    const pixels = Math.max(1, width * height)
    full = Math.min(dpr, 2, 2304 / width, Math.sqrt(2250000 / pixels))
    active = Math.min(full, Math.sqrt(1500000 / pixels))
    ratio = 0
    slow = fast = 0
  }

  function update(dt, settled) {
    if (settled || dt <= 0 || dt > 0.18) {
      slow = fast = 0
    } else {
      slow = dt > 0.029 ? slow + 1 : Math.max(0, slow - 1)
      fast = dt < 0.02 ? fast + 1 : 0
      if (slow >= 5 || fast >= 100) {
        tier = Math.max(0, Math.min(scales.length - 1, tier + (slow >= 5 ? 1 : -1)))
        slow = fast = 0
      }
    }
    const floor = Math.min(active, Math.sqrt(340000 / (w * h)))
    const next = settled ? full : Math.max(floor, active * scales[tier])
    if (ratio === next) return
    ratio = next
    renderer.setDrawingBufferSize(w, h, ratio)
  }
  return { resize, update }
}
