<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import {
  CircleHelp, Shuffle, Undo2, RotateCcw, Plus, Minus, Scan, MousePointer2,
  Hand, X, Trophy, Expand, Shrink, Settings2, History, Play, Square, Sun, Moon, Sparkles, ChevronLeft, ChevronRight,
} from 'lucide-vue-next'
import { mountCube } from './engine'
import { defaultSettings, faces, loadProgress, loadScores, loadSettings, moveHistory, save } from './game-data'
import { turnSound } from './turn-sound'
import { notationSteps } from './facelets'
import { formulas } from './formulas'
import { inverse } from './model'
import CubeEditor from './CubeEditor.vue'
import MoveExample from './MoveExample.vue'

const canvas = ref()
const dialog = ref()
const stopButton = ref()
const unsupported = ref(false)
const full = ref(false)
const screenError = ref('')
const fullscreen = !!document.fullscreenEnabled
const settings = reactive(loadSettings())
const progress = loadProgress()
const scores = ref(loadScores())
const game = reactive({
  steps: 0,
  elapsed: progress?.elapsed ?? 0,
  running: progress?.status === 'running',
  finished: progress?.status === 'finished',
  busy: false,
  undoable: false,
  replaying: null,
  guide: null,
  practiceId: progress?.practiceId ?? '',
  panel: '',
})
const hasRecording = ref(false)
const audio = turnSound()
const editorInitial = ref('')
const advancedMessage = ref('')
const activeFormula = computed(() => formulas.find(({ id }) => id === game.practiceId))
const formulaCheck = ref(null)
const guideStep = computed(() => game.guide?.steps[game.guide.index])
const practiceStep = computed(() => activeFormula.value?.steps[formulaCheck.value?.index])
const exampleStep = ref(null)
let worker
let engine, start, interval, viewTimer, autosave

const pad = (n) => String(n).padStart(2, '0')
const time = (ms) => pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60)
const fraction = (ms) => pad(Math.floor(ms / 10) % 100)
const displayTime = (ms) => time(ms) + '.' + fraction(ms)
const date = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short' })
const recentScores = computed(() => [...scores.value].reverse())
const personalBests = computed(() => {
  let fastest, fewest
  for (const score of scores.value) {
    if (!score.challenge) continue
    if (!fastest || score.elapsed < fastest.elapsed) fastest = score
    if (!fewest || score.steps < fewest.steps) fewest = score
  }
  return { fastest, fewest }
})
const status = computed(() => {
  if (game.replaying) return '回放中'
  if (game.busy) return '转动中'
  if (game.running) return '计时中'
  if (game.finished) return '已还原'
  return '准备就绪'
})

function tick() {
  game.elapsed = performance.now() - start
}
watch(
  () => game.running && !game.replaying && !game.guide,
  (active) => {
    clearInterval(interval)
    if (active) {
      start = performance.now() - game.elapsed
      interval = setInterval(tick, 30)
    }
  },
  { flush: 'sync', immediate: true },
)
watch(settings, () => save('settings', settings), { flush: 'sync' })
watch(() => [...settings.colors], (colors) => engine?.setColors(colors))

function saveProgress() {
  if (!engine) return
  clearTimeout(viewTimer)
  if (game.running && !game.replaying && !game.guide) tick()
  save('progress', {
    ...engine.snapshot(),
    elapsed: game.elapsed,
    practiceId: game.practiceId,
    status: game.running ? 'running' : game.finished ? 'finished' : 'ready',
  })
}
function viewChanged() {
  clearTimeout(viewTimer)
  viewTimer = setTimeout(saveProgress, 170)
}
function panel(name) {
  game.panel = name
  if (!dialog.value.open) dialog.value.showModal()
}
function showExample(step) {
  exampleStep.value = step
  panel('转法示例')
}
function changed(done) {
  const recording = engine.snapshot()
  hasRecording.value = recording.moves.length > 0
  checkFormula(recording.moves)
  if (done && (!activeFormula.value || formulaCheck.value?.complete)) {
    tick()
    game.running = false
    game.undoable = false
    game.finished = game.steps > 0
    if (game.finished && !recording.assisted) {
      scores.value.push({
        base: recording.base,
        opening: recording.opening,
        moves: recording.moves,
        challenge: recording.challenge,
        date: Date.now(),
        steps: game.steps,
        elapsed: game.elapsed,
      })
      save('scores', scores.value)
      panel(formulaCheck.value?.complete ? '公式练习完成' : '完成还原')
    } else if (!game.finished) {
      game.elapsed = 0
    }
  }
  saveProgress()
}
function act(name) {
  engine?.action(name)
}
function newGame() {
  if (game.panel === '公式练习完成' && activeFormula.value) {
    startPractice(activeFormula.value)
    return
  }
  close()
  act('shuffle')
}
async function playRecording(recording = engine?.snapshot()) {
  if (!engine || !recording?.moves.length || game.busy || game.replaying || game.guide) return
  saveProgress()
  if (dialog.value.open) close()
  engine.replay(recording)
  await nextTick()
  stopButton.value?.focus()
}
function stopReplay() {
  engine?.stopReplay()
}
function close() {
  dialog.value.close()
  game.panel = ''
}
function closed() {
  if (!dialog.value.open) game.panel = ''
}
function openAdvanced() {
  if (engine.isDragging()) return
  advancedMessage.value = ''
  panel('高级功能')
}

function editPosition() {
  editorInitial.value = engine.facelets()
  panel('自定义魔方状态')
}
function applyPosition(facelets) {
  close()
  engine.loadPosition({ facelets })
}

function startPractice(formula) {
  const setup = formula.steps.flatMap((step) => step.moves).reverse().map(inverse)
  close()
  engine.loadPosition({ setup, practiceId: formula.id })
}
function checkFormula(moves) {
  const formula = activeFormula.value
  if (!formula) {
    formulaCheck.value = null
    return
  }
  const history = moveHistory(moves)
  const expected = formula.steps
  let index = 0
  while (index < history.length && index < expected.length) {
    const move = history[index]
    const target = expected[index].moves[0]
    if (move.axis !== target.axis || move.layer !== target.layer || move.dir !== target.dir) break
    index++
  }
  formulaCheck.value = {
    index,
    wrong: index < history.length,
    complete: index === expected.length && index === history.length,
  }
}

function guideError(message) {
  game.guide = null
  advancedMessage.value = message
  panel('高级功能')
}
function startSolution(mode) {
  if (game.busy || engine.isDragging()) return
  if (engine.isSolved()) {
    advancedMessage.value = '当前魔方已经还原。'
    return
  }
  saveProgress()
  close()
  game.guide = { mode, loading: true, steps: [], index: 0, stopping: false }
  try {
    worker ??= new Worker(new URL('./solver.worker.js', import.meta.url), { type: 'module' })
    worker.onerror = () => {
      if (!game.guide?.loading) return
      worker?.terminate()
      worker = null
      guideError('求解器加载失败，请重试。')
    }
    worker.onmessage = ({ data }) => {
      const guide = game.guide
      if (!guide?.loading) return
      if (data.error) {
        guideError(data.error)
        return
      }
      try {
        guide.steps = notationSteps(data.algorithm)
        if (!guide.steps.length) throw new Error()
      } catch {
        guideError('未能生成有效的还原步骤，请重试。')
        return
      }
      guide.loading = false
      if (guide.mode === 'auto') autoSolve(guide)
    }
    worker.postMessage(engine.facelets())
  } catch {
    worker?.terminate()
    worker = null
    guideError('求解器无法启动，请重试。')
  }
}
async function autoSolve(guide) {
  while (!guide.stopping && guide.index < guide.steps.length) {
    await engine.guidedStep(guide.steps[guide.index], false)
    guide.index++
  }
  if (guide.stopping) exitGuide()
}
async function teachStep(backward) {
  const guide = game.guide
  if (game.busy || !guide || guide.loading || guide.mode !== 'teaching') return
  const step = guide.steps[guide.index - Number(backward)]
  if (!step) return
  await engine.guidedStep(step, backward)
  guide.index += backward ? -1 : 1
  if (guide.stopping) exitGuide()
}
function exitGuide() {
  if (game.guide.loading) {
    worker?.terminate()
    worker = null
  }
  if (game.busy) {
    game.guide.stopping = true
    return
  }
  game.guide = null
  saveProgress()
}
function screenChanged() {
  full.value = !!document.fullscreenElement
  screenError.value = ''
}
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    screenError.value = '浏览器暂时无法切换全屏'
  }
}
function shortcuts(event) {
  if (event.repeat || event.altKey || event.defaultPrevented || event.isComposing) return
  if (event.target?.closest?.('input, select, textarea, [contenteditable]') || game.panel) return
  const key = event.key.toLowerCase()
  if (game.replaying) {
    if (key === 'escape') {
      event.preventDefault()
      stopReplay()
    }
    return
  }
  if (game.guide) {
    if (key === 'escape') {
      event.preventDefault()
      exitGuide()
    }
    return
  }
  if (event.ctrlKey || event.metaKey) {
    if (key === 'z' && !event.shiftKey && game.undoable && !game.busy) {
      event.preventDefault()
      act('undo')
    }
    return
  }
  if (game.busy) return
  if (['r', 'l', 'u', 'd', 'f', 'b'].includes(key)) engine?.faceTurn(key, event.shiftKey)
  else if (key === 's') act('shuffle')
  else if (key === 'v') act('view')
  else if (key === 'p') playRecording()
  else if (key === 'g' && fullscreen) toggleFullscreen()
}
function unlockSound() {
  if (settings.sound) audio.unlock()
}
function visibilityChanged() {
  if (document.hidden) saveProgress()
}
function restoreColors() {
  settings.colors = [...defaultSettings.colors]
}
function confettiStyle(i) {
  return {
    '--confetti-color': defaultSettings.colors[i % 6],
    '--x': ((i * 137.5) % 330 - 165) + 'px',
    '--y': -55 - (i * 47) % 110 + 'px',
    '--spin': (i % 2 ? -1 : 1) * (190 + i * 13) + 'deg',
    '--delay': (i % 5) * 35 + 'ms',
  }
}

onMounted(() => {
  document.addEventListener('fullscreenchange', screenChanged)
  if (!canvas.value.getContext('webgl2', { alpha: true, antialias: true })) {
    unsupported.value = true
    clearInterval(interval)
    return
  }
  engine = mountCube(canvas.value, game, settings, progress, {
    changed, viewChanged, sound: audio.play,
  })
  hasRecording.value = !!progress?.moves.length
  checkFormula(progress?.moves ?? [])
  window.addEventListener('keydown', shortcuts)
  window.addEventListener('keydown', unlockSound, true)
  window.addEventListener('pointerdown', unlockSound, true)
  window.addEventListener('click', unlockSound, true)
  window.addEventListener('pagehide', saveProgress)
  document.addEventListener('visibilitychange', visibilityChanged)
  autosave = setInterval(() => {
    if (game.running && !game.replaying && !game.guide) saveProgress()
  }, 1000)
})
onBeforeUnmount(() => {
  saveProgress()
  engine?.destroy()
  worker?.terminate()
  audio.dispose()
  clearInterval(interval)
  clearInterval(autosave)
  clearTimeout(viewTimer)
  window.removeEventListener('keydown', shortcuts)
  window.removeEventListener('keydown', unlockSound, true)
  window.removeEventListener('pointerdown', unlockSound, true)
  window.removeEventListener('click', unlockSound, true)
  window.removeEventListener('pagehide', saveProgress)
  document.removeEventListener('visibilitychange', visibilityChanged)
  document.removeEventListener('fullscreenchange', screenChanged)
})
</script>
<template>
  <main :data-theme="settings.theme">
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
      <nav aria-label="游戏选项">
        <button title="高级功能" aria-label="高级功能"
          :disabled="unsupported || game.busy || !!game.replaying || !!game.guide" @click="openAdvanced">
          <Sparkles />
        </button>
        <button title="历史成绩" aria-label="历史成绩" :disabled="!!game.replaying || !!game.guide" @click="panel('历史成绩')">
          <History />
        </button>
        <button title="设置" aria-label="设置" :disabled="!!game.replaying || !!game.guide" @click="panel('设置')">
          <Settings2 />
        </button>
        <button
          title="操作指南"
          aria-label="操作指南"
          :disabled="!!game.replaying || !!game.guide"
          @click="panel('操作指南')"
        >
          <CircleHelp />
        </button>
        <button
          v-if="fullscreen"
          :title="full ? '退出全屏（G）' : '全屏（G）'"
          :aria-label="full ? '退出全屏' : '全屏'"
          @click="toggleFullscreen"
        >
          <Shrink v-if="full" /><Expand v-else />
        </button>
      </nav>
    </header>
    <p v-if="screenError" class="screen-error" role="status">{{ screenError }}</p>
    <section v-if="unsupported">
      当前浏览器无法使用 WebGL 2，请启用硬件加速或换用支持 WebGL 2 的浏览器。
    </section>
    <template v-else>
      <canvas
        ref="canvas"
        aria-label="三阶魔方，拖动色块转层，拖动空白区域改变视角"
      ></canvas>
      <div class="score">
        <template v-if="game.guide">
          <div v-if="!game.guide.loading" class="time">{{ game.guide.index }}<small> / {{ game.guide.steps.length }}</small></div>
          <div class="stats"><i />{{ game.guide.mode === 'auto' ? '自动求解' : '逐步还原教学' }}</div>
        </template>
        <template v-else-if="game.replaying">
          <div class="time">{{ game.replaying.index }}<small> / {{ game.replaying.total }}</small></div>
          <div class="stats"><i />{{ status }}</div>
        </template>
        <template v-else>
          <div class="time">{{ time(game.elapsed) }}<small>.{{ fraction(game.elapsed) }}</small></div>
          <div class="stats">
            <i :class="{ on: game.running }" />{{ status }}<b></b><strong>{{ game.steps }}</strong> 步
          </div>
        </template>
      </div>
      <aside v-if="!game.replaying && !game.guide">
        <button title="放大" aria-label="放大" @click="act('in')"><Plus /></button>
        <button title="缩小" aria-label="缩小" @click="act('out')"><Minus /></button>
        <button title="视角复位（V）" aria-label="视角复位" @click="act('view')"><Scan /></button>
      </aside>
      <footer>
        <div v-if="game.guide" class="guide-controls">
          <p v-if="game.guide.loading" role="status">正在计算还原步骤…</p>
          <p v-else-if="!guideStep" role="status">还原完成</p>
          <p v-else class="guide-turn" aria-live="polite">
            <button v-if="game.guide.mode === 'teaching'" class="move-symbol" :disabled="game.busy"
              :aria-label="'查看 ' + guideStep.symbol + ' 转法示例'" aria-haspopup="dialog"
              @click="showExample(guideStep)">{{ guideStep.symbol }}<CircleHelp /></button>
            <strong v-else>{{ guideStep.symbol }}</strong> {{ guideStep.description }}
          </p>
          <div class="guide-buttons">
            <template v-if="game.guide.mode === 'teaching' && !game.guide.loading">
              <button :disabled="game.busy || game.guide.index === 0" @click="teachStep(true)"><ChevronLeft />上一步</button>
              <button class="primary" :disabled="game.busy || !guideStep" @click="teachStep(false)">下一步<ChevronRight /></button>
            </template>
            <button :disabled="game.guide.stopping" @click="exitGuide">{{ guideStep || game.guide.loading ? '退出' : '完成' }}</button>
          </div>
        </div>
        <div v-else-if="game.replaying" class="bar">
          <button ref="stopButton" class="primary" @click="stopReplay"><Square />结束回放</button>
        </div>
        <template v-else>
          <div class="bar">
            <button class="primary" title="打乱（S）" :disabled="game.busy" @click="act('shuffle')">
              <Shuffle />打乱
            </button>
            <button :disabled="!game.undoable || game.busy" @click="act('undo')"><Undo2 />撤销</button>
            <button :disabled="game.busy" @click="act('reset')"><RotateCcw />重置</button>
            <button class="replay-button" title="回放本局（P）" aria-label="回放本局"
              :disabled="!hasRecording || game.busy" @click="playRecording()">
              <Play /><span>回放</span>
            </button>
          </div>
          <template v-if="activeFormula && formulaCheck">
            <button v-if="practiceStep && !formulaCheck.wrong" class="practice-note practice-example"
              :disabled="game.busy" :aria-label="'查看 ' + practiceStep.symbol + ' 转法示例'"
              aria-haspopup="dialog" @click="showExample(practiceStep)">
              <strong>{{ activeFormula.name }}</strong>
              <span>下一步 <b>{{ practiceStep.symbol }}</b> · {{ formulaCheck.index }} / {{ activeFormula.steps.length }}</span>
              <CircleHelp />
            </button>
            <div v-else class="practice-note" aria-live="polite">
              <strong>{{ activeFormula.name }}</strong>
              <span>{{ formulaCheck.complete ? '练习完成' : '转动有误，撤销后继续' }}</span>
            </div>
          </template>
          <div v-else class="tips">
            <Hand />拖动色块转层<span></span><MousePointer2 />拖动空白处切换视角
          </div>
        </template>
      </footer>
    </template>
    <dialog ref="dialog" aria-labelledby="panel-title" @close="closed">
      <button class="close" aria-label="关闭" @click="close"><X /></button>
      <h2 id="panel-title">{{ game.panel }}<template v-if="game.panel === '转法示例'"> · {{ exampleStep.symbol }}</template></h2>
      <template v-if="game.panel === '转法示例'">
        <MoveExample :step="exampleStep" />
        <button class="primary" @click="close">继续练习</button>
      </template>
      <template v-else-if="game.panel === '操作指南'">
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
        <p>S 打乱，V 复位视角，P 回放本局，G 切换全屏，Esc 结束回放。</p>
        <button class="primary" @click="close">知道了</button>
      </template>
      <template v-else-if="game.panel === '设置'">
        <div class="setting-row">
          <span id="theme-label">主题</span>
          <div class="segments" role="group" aria-labelledby="theme-label">
            <button :aria-pressed="settings.theme === 'light'" @click="settings.theme = 'light'"><Sun />浅色</button>
            <button :aria-pressed="settings.theme === 'dark'" @click="settings.theme = 'dark'"><Moon />深色</button>
          </div>
        </div>
        <label class="setting-row">
          旋转音效
          <input v-model="settings.sound" type="checkbox" />
        </label>
        <label class="setting-row">
          旋转速度
          <select v-model.number="settings.speed">
            <option value="0.65">慢速</option>
            <option value="1">标准</option>
            <option value="1.5">快速</option>
          </select>
        </label>
        <fieldset class="palette">
          <legend>魔方配色</legend>
          <div>
            <label v-for="(face, i) in faces" :key="face">
              <input v-model="settings.colors[i]" type="color" />
              {{ face }}
            </label>
          </div>
          <button class="text-button" @click="restoreColors">恢复默认配色</button>
        </fieldset>
      </template>
      <template v-else-if="game.panel === '历史成绩'">
        <div class="bests">
          <div>
            <span>最快用时</span>
            <strong>{{ personalBests.fastest ? displayTime(personalBests.fastest.elapsed) : '—' }}</strong>
          </div>
          <div>
            <span>最少步数</span>
            <strong>{{ personalBests.fewest ? personalBests.fewest.steps + ' 步' : '—' }}</strong>
          </div>
        </div>
        <p class="score-note">打乱后完成的挑战计入最佳成绩。</p>
        <p v-if="!recentScores.length">完成一次还原后，成绩会显示在这里。</p>
        <ul v-else class="score-list">
          <li v-for="(score, index) in recentScores" :key="index">
            <div>
              <strong>{{ displayTime(score.elapsed) }} · {{ score.steps }} 步</strong>
              <small>{{ date.format(score.date) }} · {{ score.challenge ? '挑战' : '练习' }}</small>
            </div>
            <button :aria-label="'回放第 ' + (index + 1) + ' 条成绩'" title="回放"
              :disabled="unsupported || game.busy" @click="playRecording(score)"><Play /></button>
          </li>
        </ul>
      </template>
      <template v-else-if="game.panel === '高级功能'">
        <div class="advanced-options">
          <button @click="startSolution('auto')">自动求解</button>
          <button @click="startSolution('teaching')">分步骤还原教学</button>
          <button @click="panel('魔方公式练习')">魔方公式练习</button>
          <button @click="editPosition">自定义魔方状态</button>
        </div>
        <p v-if="advancedMessage" role="status">{{ advancedMessage }}</p>
      </template>
      <template v-else-if="game.panel === '魔方公式练习'">
        <p>选择公式后，魔方会摆到对应的练习起点。跟随提示，用手势或键盘逐步转动。</p>
        <div class="advanced-options">
          <button v-for="formula in formulas" :key="formula.id" @click="startPractice(formula)">
            <span>{{ formula.name }}</span><code>{{ formula.algorithm }}</code>
          </button>
        </div>
      </template>
      <CubeEditor v-else-if="game.panel === '自定义魔方状态'"
        :initial="editorInitial" :colors="settings.colors" @apply="applyPosition" />
      <div v-else-if="game.panel === '完成还原' || game.panel === '公式练习完成'" class="result">
        <div class="confetti" aria-hidden="true">
          <i v-for="i in 24" :key="i" :style="confettiStyle(i)"></i>
        </div>
        <Trophy />
        <p>{{ displayTime(game.elapsed) }} · {{ game.steps }} 步</p>
        <div class="result-actions">
          <button @click="playRecording()"><Play />回放本局</button>
          <button class="primary" @click="newGame">{{ game.panel === '公式练习完成' ? '重练公式' : '再来一局' }}</button>
        </div>
      </div>
    </dialog>
  </main>
</template>
