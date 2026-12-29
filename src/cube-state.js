import {
  cubeFromFaces, parseFaceletString, StickerCountError, UnknownPieceError,
  DuplicatePieceError, CornerTwistError, EdgeFlipError, ParityError,
} from '@turnwise/cube-solver'
import { faceInfo, cubeOrientations, faceByNormal, faceLetters, piecesFromFacelets } from './facelets.js'

const errors = [
  [StickerCountError, '每种面色必须恰好出现 9 次。'],
  [UnknownPieceError, '存在无法组成实体魔方的棱块或角块，请检查贴纸位置。'],
  [DuplicatePieceError, '同一组颜色出现在多个棱块或角块上。'],
  [CornerTwistError, '角块的扭转方向不合法，请检查角块颜色。'],
  [EdgeFlipError, '棱块的翻转方向不合法，请检查棱块颜色。'],
  [ParityError, '棱块和角块的排列不匹配，无法通过转层还原。'],
]

export function solverCube(facelets) {
  if (typeof facelets !== 'string' || !/^[URFDLB]{54}$/.test(facelets)) {
    throw new Error('请填满六个面的 54 个色块。')
  }
  // Middle-slice turns move the centres. Relabel stickers by their current
  // centre without rotating the solver's coordinates or its output moves.
  const centers = faceLetters.map((_, i) => facelets[i * 9 + 4])
  if (!cubeOrientations.some((basis) => faceLetters.every((face, i) => {
    const normal = faceInfo[centers[i]]
    return faceByNormal[basis[normal.axis].map((n) => normal.layer * n).join()] === face
  }))) throw new Error('中心块的相对位置不合法。')

  const labels = Object.fromEntries(centers.map((color, i) => [color, faceLetters[i]]))
  const normalized = [...facelets].map((color) => labels[color]).join('')
  try {
    return cubeFromFaces(parseFaceletString(normalized))
  } catch (error) {
    const message = errors.find(([ErrorType]) => error instanceof ErrorType)?.[1]
    throw new Error(message ?? '无法识别这个魔方状态，请检查六面的颜色。')
  }
}

export function validateFacelets(facelets) {
  solverCube(facelets)
  return piecesFromFacelets(facelets)
}
