export function Range({ min = 0, max = 100, value, ...input }) {
  const p = (value - min) / Math.max(0.001, max - min)
  return (
    <input
      {...input}
      type="range"
      min={min}
      max={max}
      value={value}
      style={{ '--level': Math.min(100, Math.max(0, p * 100)) + '%' }}
    />
  )
}
