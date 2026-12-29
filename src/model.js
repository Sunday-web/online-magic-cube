export const axes = ['x', 'y', 'z']
export const unit = (i) => axes.map((_, j) => +(j === i))
export function createCube() {
  const pieces = []
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (x || y || z)
          pieces.push({
            home: [x, y, z],
            pos: [x, y, z],
            basis: axes.map((_, i) => unit(i)),
          })
      }
  return pieces
}
// Rotate integer coordinates exactly, including each piece's local axes.
export function rotate(pieces, { axis, layer, dir }) {
  const i = (axis + 1) % 3,
    j = (axis + 2) % 3
  for (const p of pieces)
    if (p.pos[axis] === layer) {
      for (const v of [p.pos, ...p.basis]) {
        const a = v[i]
        v[i] = -dir * v[j] || 0
        v[j] = dir * a || 0
      }
    }
}
export function solved(pieces) {
  const faces = new Map()
  for (const { basis, home } of pieces)
    for (let i = 0; i < 3; i++) {
      if (!home[i]) continue
      const color = home[i] * (i + 1)
      const normal = basis[i].join(',')
      if (faces.has(color) && faces.get(color) !== normal) return false
      faces.set(color, normal)
    }
  return true
}
export const inverse = (m) => ({ ...m, dir: -m.dir })
export function scramble() {
  const moves = []
  let axis = Math.floor(Math.random() * 3)
  for (let i = 0; i < 25; i++) {
    axis = (axis + 1 + Math.floor(Math.random() * 2)) % 3
    moves.push({
      axis,
      layer: Math.random() < 0.5 ? 1 : -1,
      dir: Math.random() < 0.5 ? 1 : -1,
    })
  }
  return moves
}
