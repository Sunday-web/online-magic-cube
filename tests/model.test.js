import test from 'node:test'
import assert from 'node:assert/strict'
import { createCube, rotate, solved, scramble, inverse } from '../src/model.js'
test('Every slice turns and four turns restore every piece', () => {
  for (let axis = 0; axis < 3; axis++)
    for (let layer = -1; layer <= 1; layer++) {
      const cube = createCube(),
        m = { axis, layer, dir: 1 }
      rotate(cube, m)
      assert.equal(solved(cube), false)
      for (let i = 0; i < 3; i++) rotate(cube, m)
      assert.deepEqual(cube, createCube())
    }
})
test('Whole cube rotations count as solved', () => {
  const cube = createCube()
  for (const layer of [-1, 0, 1]) rotate(cube, { axis: 2, dir: -1, layer })
  assert.ok(solved(cube))
})
test('Long sequences preserve the lattice and are reversible', () => {
  const cube = createCube(),
    moves = Array.from({ length: 100 }, scramble).flat()
  for (const move of moves) rotate(cube, move)
  assert.equal(new Set(cube.map((p) => p.pos.join())).size, 26)
  for (const move of moves.reverse()) rotate(cube, inverse(move))
  assert.deepEqual(cube, createCube())
})
