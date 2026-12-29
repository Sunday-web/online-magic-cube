import { notationSteps } from './facelets.js'

export const formulas = [
  { id: 'right', name: '右手四步', algorithm: "R U R' U'" },
  { id: 'left', name: '左手四步', algorithm: "L' U' L U" },
  { id: 'cross', name: '顶层十字公式', algorithm: "F R U R' U' F'" },
].map((formula) => ({
  ...formula,
  steps: notationSteps(formula.algorithm),
}))
