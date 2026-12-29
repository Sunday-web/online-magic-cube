import { createCube, unit } from './model.js'

export const faceLetters = ['U', 'R', 'F', 'D', 'L', 'B']
export const faceInfo = {
  U: { axis: 1, layer: 1, right: [1, 0, 0], down: [0, 0, 1], name: '上', color: 3 },
  R: { axis: 0, layer: 1, right: [0, 0, -1], down: [0, -1, 0], name: '右', color: 1 },
  F: { axis: 2, layer: 1, right: [1, 0, 0], down: [0, -1, 0], name: '前', color: 5 },
  D: { axis: 1, layer: -1, right: [1, 0, 0], down: [0, 0, -1], name: '下', color: 2 },
  L: { axis: 0, layer: -1, right: [0, 0, 1], down: [0, -1, 0], name: '左', color: 0 },
  B: { axis: 2, layer: -1, right: [-1, 0, 0], down: [0, -1, 0], name: '后', color: 4 },
}
const signedUnit = (axis, sign) => unit(axis).map((n) => n * sign)
const normals = faceLetters.map((letter) => signedUnit(faceInfo[letter].axis, faceInfo[letter].layer))
export const faceByNormal = Object.fromEntries(normals.map((normal, i) => [normal.join(), faceLetters[i]]))
const dot = (a, b) => a.reduce((sum, n, i) => sum + n * b[i], 0)
const cross = (a, b) => a.map((_, i) => {
  const j = (i + 1) % 3
  const k = (i + 2) % 3
  return a[j] * b[k] - a[k] * b[j]
})
export const cubeOrientations = normals.flatMap((x) => normals.filter((y) => dot(x, y) === 0)
  .map((y) => [x, y, cross(x, y)]))

const locations = faceLetters.flatMap((letter, face) => {
  const { right, down } = faceInfo[letter]
  const normal = normals[face]
  return Array.from({ length: 9 }, (_, i) => ({
    letter,
    pos: normal.map((n, axis) => n + right[axis] * (i % 3 - 1) + down[axis] * (Math.floor(i / 3) - 1)),
  }))
})
const stickerIndex = new Map(locations.map(({ letter, pos }, i) => [letter + pos.join(), i]))

export function toFacelets(pieces) {
  const stickers = []
  for (const { home, pos, basis } of pieces) {
    home.forEach((sign, axis) => {
      if (!sign) return
      const letter = faceByNormal[basis[axis].map((n) => sign * n).join()]
      stickers[stickerIndex.get(letter + pos.join())] = faceByNormal[signedUnit(axis, sign).join()]
    })
  }
  return stickers.join('')
}

// Convert already validated stickers to the same piece ordering as createCube.
export function piecesFromFacelets(stickers) {
  const byColor = new Map()
  for (const [i, { letter, pos }] of locations.entries()) {
    const key = pos.join()
    if (!byColor.has(key)) byColor.set(key, { pos, stickers: {} })
    byColor.get(key).stickers[stickers[i]] = letter
  }
  const byPiece = new Map([...byColor.values()].map((entry) => [Object.keys(entry.stickers).sort().join(), entry]))
  return createCube().map(({ home }) => {
    const visibleAxes = [0, 1, 2].filter((axis) => home[axis])
    const colors = visibleAxes.map((axis) => faceByNormal[signedUnit(axis, home[axis]).join()])
    const piece = byPiece.get([...colors].sort().join())
    const basis = piece && cubeOrientations.find((rotation) => visibleAxes.every((axis, i) =>
      faceByNormal[rotation[axis].map((n) => n * home[axis]).join()] === piece.stickers[colors[i]],
    ))
    if (!basis) throw new Error('无法匹配魔方块，请检查贴纸位置。')
    return { home, pos: [...piece.pos], basis: basis.map((axis) => [...axis]) }
  })
}

export const solvedFacelets = faceLetters.map((letter) => letter.repeat(9)).join('')

export function notationSteps(algorithm) {
  return algorithm.trim().split(/\s+/).filter(Boolean).map((symbol) => {
    if (!/^[URFDLB](2|')?$/.test(symbol)) throw new Error('无法识别转动 ' + symbol)
    const { axis, layer, name } = faceInfo[symbol[0]]
    const suffix = symbol[1]
    const move = { axis, layer, dir: suffix === "'" ? layer : -layer }
    const direction = suffix === '2' ? '转动 180°' : suffix === "'" ? '逆时针转动 90°' : '顺时针转动 90°'
    return { symbol, moves: suffix === '2' ? [move, { ...move }] : [move], description: '正对' + name + '面，' + direction }
  })
}
