<script setup>
import { computed, ref } from 'vue'
import { faceInfo, faceLetters } from './facelets'
import { validateFacelets } from './cube-state'

const props = defineProps({
  initial: { type: String, required: true },
  colors: { type: Array, required: true },
})
const emit = defineEmits(['apply'])
const stickers = ref([...props.initial])
const activeFace = ref(0)
const paint = ref('U')
const error = ref('')
const offset = computed(() => activeFace.value * 9)
const faceName = (letter) => faceInfo[letter].name
const background = (letter) => props.colors[faceInfo[letter].color]
const colorCount = computed(() => Object.fromEntries(faceLetters.map((letter) => [
  letter, stickers.value.filter((sticker) => sticker === letter).length,
])))

function paintSticker(index) {
  stickers.value[offset.value + index] = paint.value
  error.value = ''
}
function restore() {
  stickers.value = [...props.initial]
  error.value = ''
}
function solidFaces() {
  stickers.value = faceLetters.flatMap((_, i) => Array(9).fill(props.initial[i * 9 + 4]))
  error.value = ''
}
function apply() {
  const facelets = stickers.value.join('')
  try {
    validateFacelets(facelets)
    emit('apply', facelets)
  } catch (failure) {
    error.value = failure.message
  }
}
</script>

<template>
  <p class="editor-help">先选面和颜色，再点击色块。中心块固定。录入实体魔方时，侧面以上面为顶，上面以后面为顶，下面以前面为顶。</p>
  <div class="editor-faces" role="group" aria-label="选择要编辑的面">
    <button v-for="(face, index) in faceLetters" :key="face"
      :aria-pressed="activeFace === index" @click="activeFace = index">
      {{ faceName(face) }} {{ face }}
    </button>
  </div>
  <div class="sticker-grid" role="group" :aria-label="faceName(faceLetters[activeFace]) + '面色块'">
    <button v-for="i in 9" :key="i" :disabled="i === 5" :style="{ background: background(stickers[offset + i - 1]) }"
      :aria-label="'第 ' + i + ' 格，' + stickers[offset + i - 1] + (i === 5 ? '，中心块' : '')"
      @click="paintSticker(i - 1)">
      <span>{{ stickers[offset + i - 1] }}</span>
    </button>
  </div>
  <div class="editor-palette" role="group" aria-label="选择贴纸颜色">
    <button v-for="color in faceLetters" :key="color" :aria-pressed="paint === color"
      :aria-label="'颜色 ' + color + '，已填 ' + colorCount[color] + ' 格'" @click="paint = color">
      <i :style="{ background: background(color) }" aria-hidden="true"></i>
      <span>{{ color }} <small :class="{ 'invalid-count': colorCount[color] !== 9 }">{{ colorCount[color] }}</small></span>
    </button>
  </div>
  <p v-if="error" class="editor-error" role="alert">{{ error }}</p>
  <div class="editor-actions">
    <button @click="restore">恢复当前状态</button>
    <button @click="solidFaces">六面填为中心色</button>
  </div>
  <button class="primary" @click="apply">应用状态</button>
</template>
