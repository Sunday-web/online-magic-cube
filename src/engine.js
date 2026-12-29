import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gsap } from 'gsap'
import {
  axes,
  unit,
  createCube,
  rotate,
  solved,
  inverse,
  scramble,
} from './model'
import { cubeFromMoves, moveHistory } from './game-data'
import { toFacelets } from './facelets'

const V = T.Vector3,
  vectors = axes.map((_, i) => new V(...unit(i))),
  quarter = Math.PI / 2
const faceKeys = ['r', 'l', 'u', 'd', 'f', 'b']

export function mountCube(canvas, game, settings, progress, { changed, viewChanged, sound }) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 50)
  camera.position.z = 10
  const root = new T.Group(),
    pivot = new T.Group()
  scene.add(root)
  root.add(pivot)
  const home = new T.Quaternion().setFromEuler(
    new T.Euler(0.48, -0.64, 0, 'XYZ'),
  )
  const savedView = progress?.view
  const validView = Array.isArray(savedView) && savedView.length === 4
    && savedView.every(Number.isFinite) && Math.abs(Math.hypot(...savedView) - 1) < 0.01
  if (validView) root.quaternion.fromArray(savedView).normalize()
  else root.quaternion.copy(home)
  const light = new T.DirectionalLight(0xffffff, 1.65)
  light.position.set(-3, 7, 5)
  scene.add(light, new T.HemisphereLight(0xffffff, 0xdfe7ff, 2.1))
  const body = new RoundedBoxGeometry(0.992, 0.992, 0.992, 3, 0.095)
  // Round the sticker outline independently of its shallow depth.
  const stickerShape = new T.Shape()
  const w = 0.445,
    r = 0.085
  stickerShape.moveTo(-w + r, -w)
  stickerShape.lineTo(w - r, -w)
  stickerShape.quadraticCurveTo(w, -w, w, -w + r)
  stickerShape.lineTo(w, w - r)
  stickerShape.quadraticCurveTo(w, w, w - r, w)
  stickerShape.lineTo(-w + r, w)
  stickerShape.quadraticCurveTo(-w, w, -w, w - r)
  stickerShape.lineTo(-w, -w + r)
  stickerShape.quadraticCurveTo(-w, -w, -w + r, -w)
  const sticker = new T.ExtrudeGeometry(stickerShape, {
    depth: 0.009,
    bevelSize: 0.007,
    bevelThickness: 0.008,
    bevelSegments: 3,
    curveSegments: 5,
  })
  const black = new T.MeshStandardMaterial({ color: 0x121929, roughness: 0.42 })
  const paints = settings.colors.map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.39 }),
  )
  let opening = progress?.opening ?? []
  let moves = progress?.moves ?? []
  let history = moveHistory(moves)
  let challenge = progress?.challenge === true
  let base = progress?.base
  let assisted = progress?.assisted === true
  let pieces = cubeFromMoves(opening, moves, base)
  let playback
  game.steps = history.length
  game.undoable = game.running && history.length > 0
  const meshes = pieces.map(({ home }) => {
    const box = new T.Mesh(body, black)
    home.forEach((sign, i) => {
      if (!sign) return
      const face = new T.Mesh(sticker, paints[i * 2 + +(sign > 0)])
      face.position.copy(vectors[i]).multiplyScalar(0.496 * sign)
      face.quaternion.setFromUnitVectors(
        vectors[2],
        vectors[i].clone().multiplyScalar(sign),
      )
      box.add(face)
    })
    root.add(box)
    return box
  })
  const draw = () => renderer.render(scene, camera)
  function sync() {
    pieces.forEach(({ pos, basis }, i) => {
      const box = meshes[i]
      root.add(box)
      box.position.set(...pos)
      box.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(...basis.map((a) => new V(...a))),
      )
    })
    pivot.rotation.set(0, 0, 0)
    draw()
  }
  let scale = 1,
    size = 1
  function zoom(value) {
    scale = T.MathUtils.clamp(value, 0.7, 1.13)
    camera.zoom = scale
    camera.updateProjectionMatrix()
    draw()
  }
  const observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.setSize(w, h, false)
    const landscape = h <= 610 && w > h
    size = landscape ? Math.min(w / 11, h / 6.5) : Math.min(w / 5.85, h / 10.4)
    canvas.parentElement.style.setProperty('--unit', size + 'px')
    Object.assign(camera, {
      left: -w / 2 / size,
      right: w / 2 / size,
      top: h / 2 / size,
      bottom: -h / 2 / size,
    })
    zoom(scale)
  })
  observer.observe(canvas)
  zoom(Number.isFinite(progress?.scale) ? progress.scale : 1)
  sync()
  let drag = null,
    tween,
    dead = false
  const points = new Map()
  const blocked = () => game.busy || game.replaying || game.guide || points.size || game.panel
  function select({ axis, layer }) {
    pieces.forEach(({ pos }, i) => {
      if (pos[axis] === layer) pivot.add(meshes[i])
    })
  }
  function animate(move, done, duration = 0.19, volume = 0.32) {
    game.busy = true
    const { axis, dir } = move
    select(move)
    tween = gsap.to(pivot.rotation, {
      [axes[axis]]: dir * quarter,
      duration: duration / settings.speed,
      ease: 'power2.out',
      onUpdate: draw,
      onComplete() {
        if (dead) return
        if (dir) {
          rotate(pieces, move)
          if (settings.sound) sound(volume)
        }
        sync()
        game.busy = false
        done()
      },
    })
  }

  function report() {
    game.steps = history.length
    game.undoable = history.length > 0
    changed(solved(pieces))
  }

  function turn(move) {
    animate(move, () => {
      if (!move.dir) return
      if (game.finished || (!game.running && moves.length)) {
        // Keep the cube's orientation when a new practice session starts.
        opening = [...opening, ...history]
        moves = []
        history = []
        challenge = false
        if (game.finished) game.practiceId = ''
        game.finished = false
        game.elapsed = 0
      }
      history.push(move)
      moves.push(move)
      game.running = true
      report()
    })
  }

  function clear() {
    pieces = createCube()
    opening = []
    moves = []
    history = []
    challenge = false
    base = undefined
    assisted = false
    Object.assign(game, {
      steps: 0,
      running: false,
      finished: false,
      undoable: false,
      elapsed: 0,
      practiceId: '',
    })
    sync()
  }

  function snapshot() {
    return { base, opening, moves, challenge, assisted, view: root.quaternion.toArray(), scale }
  }

  function stopReplay() {
    if (!playback) return
    tween?.kill()
    pieces = playback.pieces
    playback = null
    game.busy = false
    sync()
    game.replaying = null
  }

  function replay(recording) {
    if (blocked() || !recording.moves.length) return
    playback = { pieces }
    game.replaying = { index: 0, total: recording.moves.length }
    pieces = cubeFromMoves(recording.opening, [], recording.base)
    sync()

    const next = () => {
      const move = recording.moves[game.replaying.index]
      if (!move) {
        // Leave the last move visible briefly before returning to the live cube.
        tween = gsap.delayedCall(0.7, stopReplay)
        return
      }
      animate(move, () => {
        game.replaying.index++
        next()
      }, 0.34)
    }
    next()
  }

  function action(name) {
    if (blocked()) return
    if (name === 'reset') {
      clear()
      root.quaternion.copy(home)
      zoom(1)
      changed()
    }
    if (name === 'view') {
      root.quaternion.copy(home)
      zoom(1)
      viewChanged()
    }
    if (name === 'in' || name === 'out') {
      zoom(scale + (name === 'in' ? 0.1 : -0.1))
      viewChanged()
    }
    if (name === 'undo' && history.length && game.running) {
      const move = { ...inverse(history.at(-1)), undo: true }
      animate(move, () => {
        history.pop()
        moves.push(move)
        report()
      })
    }
    if (name === 'shuffle') {
      clear()
      opening = scramble()
      challenge = true
      changed()
      let index = 0
      const next = () => {
        if (index < opening.length) animate(opening[index++], next, 0.055, 0.1)
      }
      next()
    }
  }
  function loadPosition({ setup = [], facelets, practiceId = '' }) {
    if (blocked()) return
    clear()
    base = facelets
    opening = setup
    pieces = cubeFromMoves(opening, [], base)
    game.practiceId = practiceId
    root.quaternion.copy(home)
    zoom(1)
    sync()
    changed()
  }

  function guidedStep(step, backward) {
    const sequence = backward
      ? [...step.moves].reverse().map((move) => ({ ...inverse(move), undo: true }))
      : step.moves
    assisted = true
    game.running = false
    game.undoable = false
    game.practiceId = ''
    let index = 0
    return new Promise((resolve) => {
      function next() {
        const move = sequence[index++]
        if (!move) {
          resolve()
          return
        }
        animate(move, () => {
          if (backward) history.pop()
          else history.push(move)
          moves.push(move)
          game.steps = history.length
          game.finished = solved(pieces)
          changed()
          next()
        }, 0.24)
      }
      next()
    })
  }

  const abort = new AbortController()
  const on = (el, key, fn) =>
    el.addEventListener(key, fn, { signal: abort.signal })
  const ray = new T.Raycaster(),
    box = new T.Box3(new V(-1.51, -1.51, -1.51), new V(1.51, 1.51, 1.51))
  const point = (e) => new T.Vector2(e.clientX, e.clientY)
  const distance = () =>
    Math.max(1, [...points.values()][0].distanceTo([...points.values()][1]))
  on(canvas, 'pointerdown', (e) => {
    if (game.busy || game.replaying || game.guide || game.panel || e.button !== 0 || points.size >= 2) return
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId, point(e))
    if (points.size === 2) {
      sync()
      drag = { pinch: distance(), scale }
      return
    }
    const b = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      camera,
    )
    const hit = ray.ray
      .clone()
      .applyMatrix4(root.matrixWorld.clone().invert())
      .intersectBox(box, new V())
    drag = { start: point(e), q: root.quaternion.clone(), hit }
    if (hit) {
      const a = hit.toArray().map(Math.abs)
      drag.normal = a.indexOf(Math.max(...a))
    }
  })
  on(canvas, 'pointermove', (e) => {
    if (!drag || !points.has(e.pointerId)) return
    points.set(e.pointerId, point(e))
    if (drag.pinch) {
      if (points.size === 2) zoom((drag.scale * distance()) / drag.pinch)
      return
    }
    const delta = point(e).sub(drag.start)
    if (!drag.hit) {
      const spin = new V(delta.y, delta.x, 0)
      root.quaternion
        .setFromAxisAngle(spin.normalize(), (delta.length() / size) * 0.56)
        .multiply(drag.q)
      draw()
      return
    }
    if (!drag.move) {
      if (delta.length() < (e.pointerType === 'touch' ? 9 : 5)) return
      const n = drag.normal
      // Project both candidate tangents, then lock to the closest gesture.
      const candidates = [(n + 1) % 3, (n + 2) % 3].map((axis) => {
        const t = vectors[axis]
          .clone()
          .cross(vectors[n])
          .multiplyScalar(Math.sign(drag.hit.getComponent(n)))
          .applyQuaternion(drag.q)
        const line = new T.Vector2(t.x, -t.y).normalize()
        return { axis, line, score: Math.abs(line.dot(delta)) }
      })
      const { axis, line } = candidates.sort((a, b) => b.score - a.score)[0]
      drag.line = line
      drag.move = {
        axis,
        layer: T.MathUtils.clamp(
          Math.round(drag.hit.getComponent(axis)),
          -1,
          1,
        ),
      }
      select(drag.move)
    }
    drag.angle = T.MathUtils.clamp(
      (delta.dot(drag.line) / (size * scale)) * 1.1,
      -quarter,
      quarter,
    )
    pivot.rotation[axes[drag.move.axis]] = drag.angle
    draw()
  })
  function release(e) {
    if (!points.delete(e.pointerId)) return
    if (drag?.move)
      turn({
        ...drag.move,
        dir:
          e.type === 'pointerup' && Math.abs(drag.angle) > 0.37
            ? Math.sign(drag.angle)
            : 0,
      })
    if (drag?.pinch || (drag && !drag.hit)) viewChanged()
    drag = null
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(canvas, event, release)
  on(canvas, 'wheel', (e) => {
    e.preventDefault()
    if (!blocked()) {
      zoom(scale * Math.exp(-e.deltaY * 0.001))
      viewChanged()
    }
  })
  function faceTurn(key, reverse) {
    const idx = faceKeys.indexOf(key)
    if (idx < 0 || blocked()) return
    const layer = idx % 2 ? -1 : 1
    turn({ axis: idx >> 1, layer, dir: reverse ? layer : -layer })
  }
  return {
    action,
    faceTurn,
    replay,
    stopReplay,
    snapshot,
    loadPosition,
    guidedStep,
    facelets: () => toFacelets(pieces),
    isSolved: () => solved(pieces),
    isDragging: () => points.size > 0,
    setColors(colors) {
      paints.forEach((paint, i) => paint.color.set(colors[i]))
      draw()
    },
    destroy() {
      dead = true
      tween?.kill()
      abort.abort()
      observer.disconnect()
      for (const obj of [black, ...paints, body, sticker, renderer])
        obj.dispose()
    },
  }
}
