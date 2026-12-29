import test from 'node:test'
import assert from 'node:assert/strict'
import { cubeFromMoves, moveHistory } from '../src/game-data.js'
import { inverse } from '../src/model.js'

test('Restoring a recording replays undo operations and rebuilds the undo stack', () => {
  const opening = [{ axis: 1, layer: -1, dir: 1 }]
  const first = { axis: 0, layer: 1, dir: -1 }
  const second = { axis: 2, layer: 0, dir: 1 }
  const third = { axis: 1, layer: 1, dir: 1 }
  const undoSecond = { ...inverse(second), undo: true }
  const recording = JSON.parse(JSON.stringify([first, second, undoSecond, third]))

  assert.deepEqual(moveHistory(recording), [first, third])
  assert.deepEqual(cubeFromMoves(opening, recording), cubeFromMoves(opening, [first, third]))
  assert.equal(moveHistory([first, undoSecond]), null)
  assert.equal(moveHistory([undoSecond]), null)
})
