import { unit } from './model.js'

export function dragExample({ axis, layer, dir }) {
  const surface = axis === 2 ? 1 : 2
  // Tangent of the selected layer at the front or top face, matching a turn.
  const tangentAxis = 3 - axis - surface
  const sign = (surface === (axis + 1) % 3 ? dir : -dir)
  const tangent = unit(tangentAxis).map((n) => n * sign)
  const direction = tangentAxis === 0 ? (sign > 0 ? '右' : '左') : (sign > 0 ? '上' : '下')
  const target = [
    layer > 0 ? '前面最右一列' : '前面最左一列',
    layer > 0 ? '前面最上一行' : '前面最下一行',
    layer > 0 ? '顶面靠近自己的一行' : '顶面最远的一行',
  ][axis]
  return { surface, tangent, instruction: '在' + target + '向' + direction + '拖动' }
}
