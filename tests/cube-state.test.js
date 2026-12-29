import test from 'node:test'
import assert from 'node:assert/strict'
import { formatAlgorithm, solve } from '@turnwise/cube-solver'
import { solverCube, validateFacelets } from '../src/cube-state.js'
import { notationSteps, solvedFacelets, toFacelets } from '../src/facelets.js'
import { formulas } from '../src/formulas.js'
import { cubeFromMoves } from '../src/game-data.js'
import { inverse, rotate, solved } from '../src/model.js'

const parse = (algorithm) => notationSteps(algorithm).flatMap(({ moves }) => moves)
const flip = (facelets, ...indexes) => {
  const stickers = [...facelets]
  for (let i = 0; i < indexes.length; i += 2) {
    const first = indexes[i]
    const second = indexes[i + 1]
    const color = stickers[first]
    stickers[first] = stickers[second]
    stickers[second] = color
  }
  return stickers.join('')
}

test('Imported facelets retain every sticker through save and replay', () => {
  const initial = parse("R D2 L' U F B2")
  const pieces = cubeFromMoves(initial)
  rotate(pieces, { axis: 0, layer: 0, dir: 1 })
  const facelets = toFacelets(pieces)
  assert.equal(toFacelets(validateFacelets(facelets)), facelets)
  const next = parse("B' R2")
  for (const move of next) rotate(pieces, move)
  assert.equal(toFacelets(cubeFromMoves([], next, facelets)), toFacelets(pieces))
})

test('Solver moves restore scrambled cubes with fixed or shifted centres', () => {
  const setup = parse("R U2 D' B2 F' L2 U F' D2 B R' D F2")
  for (const center of [null, { axis: 2, layer: 0, dir: -1 }]) {
    const scrambled = cubeFromMoves(setup, center ? [center] : [])
    const algorithm = formatAlgorithm(solve(solverCube(toFacelets(scrambled))))
    for (const move of parse(algorithm)) rotate(scrambled, move)
    assert.ok(solved(scrambled), algorithm)
  }
})

test('An edited cube must have valid counts, centres, orientation and permutation', () => {
  assert.throws(() => validateFacelets('R' + solvedFacelets.slice(1)), /9 次/)
  assert.throws(() => validateFacelets(flip(solvedFacelets, 4, 13)), /中心块/)
  assert.throws(() => validateFacelets(flip(solvedFacelets, 7, 19)), /棱块的翻转/)
  assert.throws(() => validateFacelets(flip(solvedFacelets, 8, 9, 9, 20)), /角块的扭转/)
  assert.throws(() => validateFacelets(flip(solvedFacelets, 19, 10)), /排列不匹配/)
})

test('Each practice setup is solved by its displayed formula', () => {
  for (const formula of formulas) {
    const moves = parse(formula.algorithm)
    const setup = [...moves].reverse().map(inverse)
    assert.equal(solved(cubeFromMoves(setup)), false, formula.name)
    assert.ok(solved(cubeFromMoves(setup, moves)), formula.name)
  }
})
