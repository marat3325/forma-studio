// Browser storage contains only the user's step grids and tempos.
const name = (i) => 'forma:pulse:v1:' + i
export function readPattern(i) {
  try {
    const data = JSON.parse(localStorage.getItem(name(i)))
    if (!data || !Number.isInteger(data.bpm) || data.bpm < 60 || data.bpm > 180) return
    const { grid, bpm } = data
    if (
      !Array.isArray(grid) ||
      grid.length !== 16 ||
      !grid.every(
        (row) =>
          Array.isArray(row) && row.length === 16 && row.every((v) => typeof v === 'boolean'),
      )
    )
      return
    return { grid, bpm }
  } catch {
    return
  }
}

export function storePattern(i, grid, bpm) {
  try {
    localStorage.setItem(name(i), JSON.stringify({ grid, bpm }))
    return true
  } catch {
    return false
  }
}
