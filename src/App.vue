<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import {
  CircleHelp,
  Shuffle,
  Undo2,
  RotateCcw,
  Plus,
  Minus,
  Scan,
  MousePointer2,
  Hand,
  X,
  Trophy,
  Expand,
  Shrink,
} from 'lucide-vue-next'
import { mountCube } from './engine'
const canvas = ref(),
  dialog = ref(),
  unsupported = ref(false),
  full = ref(false)
const fullscreen = !!document.fullscreenEnabled
const game = reactive({
  steps: 0,
  elapsed: 0,
  running: false,
  busy: false,
  undoable: false,
  panel: '',
})
let engine, start, interval
const pad = (n) => String(n).padStart(2, '0')
const time = computed(
  () =>
    pad(Math.floor(game.elapsed / 60000)) +
    ':' +
    pad(Math.floor(game.elapsed / 1000) % 60),
)
const fraction = computed(() => pad(Math.floor(game.elapsed / 10) % 100))
function tick() {
  game.elapsed = performance.now() - start
}
watch(
  () => game.running,
  (active) => {
    clearInterval(interval)
    if (active) {
      start = performance.now() - game.elapsed
      interval = setInterval(tick, 30)
    }
  },
  { flush: 'sync' },
)
function panel(name) {
  game.panel = name
  dialog.value.showModal()
}
function changed(done) {
  if (!done) return
  tick()
  game.running = false
  game.undoable = false
  if (game.steps) panel('完成还原')
  else game.elapsed = 0
}
function act(name) {
  engine?.action(name)
}
function close() {
  dialog.value.close()
  game.panel = ''
}
function screenChanged() {
  full.value = !!document.fullscreenElement
}
async function toggle() {
  if (full.value) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
onMounted(() => {
  document.addEventListener('fullscreenchange', screenChanged)
  if (!canvas.value.getContext('webgl2', { alpha: true, antialias: true })) {
    unsupported.value = true
    return
  }
  engine = mountCube(canvas.value, game, changed)
})
onBeforeUnmount(() => {
  engine?.destroy()
  clearInterval(interval)
  document.removeEventListener('fullscreenchange', screenChanged)
})
</script>
<template>
  <main>
    <header>
      <div class="brand">
        <svg viewBox="0 0 40 44" width="37" fill="#3066f9">
          <path d="M20 1 38 11 20 21 2 11Z" />
          <path d="M1 13 19 23V43L1 33Z" fill="#1645cb" />
          <path d="M21 23 39 13V33L21 43Z" fill="#528aff" />
          <path
            d="M10 6 29 17V38M30 6 11 17V38M1 23 20 34 39 23"
            fill="none"
            stroke="white"
            stroke-width="1.6"
          /></svg
        >CubeFlow
      </div>
      <span class="label">三阶魔方</span>
      <nav>
        <button
          title="操作指南"
          aria-label="操作指南"
          @click="panel('操作指南')"
        >
          <CircleHelp />
        </button>
        <button
          v-if="fullscreen"
          title="全屏切换"
          aria-label="全屏切换"
          @click="toggle"
        >
          <Shrink v-if="full" /><Expand v-else />
        </button>
      </nav>
    </header>
    <section v-if="unsupported">
      当前浏览器无法使用 WebGL 2，请启用硬件加速或换用支持 WebGL 2 的浏览器。
    </section>
    <template v-else>
      <canvas
        ref="canvas"
        aria-label="三阶魔方，拖动色块转层，拖动空白区域改变视角"
      ></canvas>
      <div class="score">
        <div class="time">
          {{ time }}<small>.{{ fraction }}</small>
        </div>
        <div class="stats">
          <i :class="{ on: game.running }" />{{
            game.running
              ? '计时中'
              : game.busy
                ? '转动中'
                : game.elapsed
                  ? '已还原'
                  : '准备就绪'
          }}<b></b><strong>{{ game.steps }}</strong> 步
        </div>
      </div>
      <aside>
        <button title="放大" aria-label="放大" @click="act('in')">
          <Plus />
        </button>
        <button title="缩小" aria-label="缩小" @click="act('out')">
          <Minus />
        </button>
        <button title="视角复位" aria-label="视角复位" @click="act('view')">
          <Scan />
        </button>
      </aside>
      <footer>
        <div class="bar">
          <button class="primary" :disabled="game.busy" @click="act('shuffle')">
            <Shuffle />打乱
          </button>
          <button :disabled="!game.undoable || game.busy" @click="act('undo')">
            <Undo2 />撤销
          </button>
          <button :disabled="game.busy" @click="act('reset')">
            <RotateCcw />重置
          </button>
        </div>
        <div class="tips">
          <Hand />拖动色块转层<span></span><MousePointer2 />拖动空白处切换视角
        </div>
      </footer>
    </template>
    <dialog ref="dialog" @close="game.panel = ''">
      <button class="close" aria-label="关闭" @click="close"><X /></button>
      <h2>{{ game.panel }}</h2>
      <template v-if="game.panel === '操作指南'">
        <p>
          点击「打乱」开始挑战，第一次有效转层开始计时。每次转层计一步，撤销会扣回一步。
        </p>
        <p>
          沿色块边缘方向拖动，松开后自动对齐。拖动空白处转动视角，双指捏合或滚动滚轮缩放。
        </p>
        <p>
          键盘 R L U D F B 分别对应初始视角的右、左、上、下、前、后面。按住
          Shift 反转，Ctrl / ⌘ + Z 撤销。
        </p>
        <button class="primary" @click="close">知道了</button>
      </template>
      <div v-else class="result">
        <Trophy />
        <p>{{ time }}.{{ fraction }} · {{ game.steps }} 步</p>
        <button
          class="primary"
          @click="
            close()
            act('shuffle')
          "
        >
          再来一局
        </button>
      </div>
    </dialog>
  </main>
</template>
