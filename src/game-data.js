import { createCube, rotate, inverse } from './model.js'
import { piecesFromFacelets } from './facelets.js'
import { validateFacelets } from './cube-state.js'

export const faces = ['左', '右', '下', '上', '后', '前']
export const defaultSettings = {
  theme: 'light',
  sound: true,
  speed: 1,
  colors: ['#ff761c', '#ff3341', '#ffce10', '#e2eafa', '#2374ff', '#00d994'],
}

const keys = {
  progress: 'cubeflow.progress.v1',
  scores: 'cubeflow.scores.v1',
  settings: 'cubeflow.settings.v1',
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(keys[key]))
  } catch {
    return null
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(keys[key], JSON.stringify(value))
  } catch {
    // Storage can be unavailable or full. Keep the current game playable.
  }
}

export function loadSettings() {
  const data = read('settings')
  return {
    theme: data?.theme === 'dark' ? 'dark' : 'light',
    sound: data?.sound !== false,
    speed: [0.65, 1, 1.5].includes(data?.speed) ? data.speed : defaultSettings.speed,
    colors: defaultSettings.colors.map((color, i) => {
      const saved = data?.colors?.[i]
      return typeof saved === 'string' && /^#[\da-f]{6}$/i.test(saved) ? saved : color
    }),
  }
}

function isMove(move) {
  return move && [0, 1, 2].includes(move.axis)
    && [-1, 0, 1].includes(move.layer) && [-1, 1].includes(move.dir)
}

export function moveHistory(moves) {
  const history = []
  for (const move of moves) {
    if (!isMove(move)) return null
    if (move.undo === true) {
      const prev = history.pop()
      if (!prev || prev.axis !== move.axis || prev.layer !== move.layer
        || inverse(prev).dir !== move.dir) return null
    } else {
      history.push(move)
    }
  }
  return history
}

function isRecording(data) {
  if (data?.base != null) {
    try {
      validateFacelets(data.base)
    } catch {
      return false
    }
  }
  return data && Array.isArray(data.opening) && data.opening.every(isMove)
    && Array.isArray(data.moves) && moveHistory(data.moves) !== null
}

export function cubeFromMoves(opening, moves = [], base) {
  const cube = base ? piecesFromFacelets(base) : createCube()
  for (const sequence of [opening, moves]) {
    for (const move of sequence) rotate(cube, move)
  }
  return cube
}

function isTime(value) {
  return Number.isFinite(value) && value >= 0
}

export function loadProgress() {
  const data = read('progress')
  if (!isRecording(data) || !isTime(data.elapsed)) return null
  if (!['ready', 'running', 'finished'].includes(data.status)) return null
  return data
}

export function loadScores() {
  const data = read('scores')
  return Array.isArray(data) ? data.filter(
    (score) => isRecording(score) && isTime(score.elapsed)
      && Number.isInteger(score.steps) && score.steps > 0
      && Number.isFinite(score.date) && Math.abs(score.date) <= 8.64e15,
  ) : []
}
