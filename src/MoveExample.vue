<script setup>
import { computed, ref, watchEffect } from 'vue'
import { faceInfo } from './facelets'
import { dragExample } from './move-example'

const props = defineProps({ step: { type: Object, required: true } })
const drawing = ref()
const move = computed(() => props.step.moves[0])
const example = computed(() => dragExample(move.value))
const twice = computed(() => props.step.moves.length === 2)
const instruction = computed(() => example.value.instruction + (twice.value ? '，连续做两次。' : '。'))
const keyboard = computed(() => {
  const key = props.step.symbol[0]
  if (twice.value) return key + '（按两次）'
  return props.step.symbol.endsWith("'") ? 'Shift + ' + key : key
})

const project = ([x, y, z]) => [140 + 29 * (x - z), 100 + 12 * (x + z) - 32 * y]
const faces = [
  { ...faceInfo.U, background: '#566780' },
  { ...faceInfo.F, background: '#35465e' },
  { ...faceInfo.R, background: '#43546e' },
]

function polygon(ctx, points) {
  ctx.beginPath()
  for (const point of points) ctx.lineTo(...point)
  ctx.closePath()
}

function drawCube(ctx, { axis, layer }) {
  for (const face of faces) {
    for (let row = -1; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        const center = face.right.map((right, i) => (
          right * col + face.down[i] * row + (face.axis === i ? 1.5 : 0)
        ))
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => (
          project(center.map((n, i) => n + 0.47 * (face.right[i] * u + face.down[i] * v)))
        ))
        const active = face.axis === axis ? layer === 1 : center[axis] === layer
        polygon(ctx, corners)
        ctx.fillStyle = active ? '#3164e8' : face.background
        ctx.strokeStyle = active ? '#9cbdff' : '#b5c5df'
        ctx.lineWidth = active ? 1.5 : 0.6
        ctx.fill()
        ctx.stroke()
      }
    }
  }
}

function drawArrow(ctx, { axis, layer }, { surface, tangent }) {
  const center = [0, 0, 0]
  center[axis] = layer
  center[surface] = 1.56
  const [x, y] = project(center.map((n, i) => n - tangent[i] * 0.86))
  const [endX, endY] = project(center.map((n, i) => n + tangent[i] * 0.86))
  const angle = Math.atan2(endY - y, endX - x)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(endX, endY)
  for (const offset of [-0.65, 0.65]) {
    ctx.moveTo(endX, endY)
    ctx.lineTo(endX - 13 * Math.cos(angle + offset), endY - 13 * Math.sin(angle + offset))
  }
  ctx.strokeStyle = '#19243a'
  ctx.lineWidth = 8
  ctx.stroke()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 4
  ctx.stroke()
}

watchEffect(() => {
  const ctx = drawing.value?.getContext('2d')
  if (!ctx) return
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 280, 200)
  drawCube(ctx, move.value)
  drawArrow(ctx, move.value, example.value)
}, { flush: 'post' })
</script>

<template>
  <div class="move-example">
    <p>{{ step.description }}。</p>
    <figure>
      <canvas ref="drawing" width="560" height="400" role="img"
        :aria-label="'蓝色标出要转动的层，箭头示意' + instruction"></canvas>
      <figcaption>初始视角 · 蓝色为转动层</figcaption>
    </figure>
    <p><strong>拖动</strong> {{ instruction }}</p>
    <p><strong>键盘</strong> <kbd>{{ keyboard }}</kbd></p>
  </div>
</template>
