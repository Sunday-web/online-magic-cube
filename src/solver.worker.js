import { formatAlgorithm, solve } from '@turnwise/cube-solver'
import { solverCube } from './cube-state.js'

self.onmessage = ({ data: facelets }) => {
  try {
    self.postMessage({ algorithm: formatAlgorithm(solve(solverCube(facelets))) })
  } catch (error) {
    self.postMessage({ error: error.message || '未能计算出还原步骤。' })
  }
}
