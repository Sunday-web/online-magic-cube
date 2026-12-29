# CubeFlow 开发交接

## 目标与进度

面向 PC 和手机浏览器的三阶魔方。第一阶段已完成，支持九个切片跟手旋转、松手吸附、自由视角、缩放、打乱、撤销、重置、计时、计步和还原检测。第二阶段已加入本地成绩和最佳统计、进度自动恢复、旋转音效、主题、配色、速度、快捷键、全屏、庆祝与回放。尚未真机验收或部署公网。

## 文件与业务约定

- `src/model.js` 用整数位置和朝向基向量维护 26 块。转动参数 `{ axis, layer, dir }` 中，轴 0/1/2 对应 X/Y/Z，层为 -1/0/1，方向 ±1 表示转 90°。引擎的 0 方向仅用于回弹，不能传给 `rotate`。六面各自同色即还原，允许整体转向。
- `src/engine.js` 用 Three.js 和 GSAP 渲染。Pointer Events 区分色块转层、空白转视角与双指缩放。动画完成后更新模型，再用 `sync()` 校准网格。动画期间锁定输入，不排队。
- `src/App.vue` 管理计时、快捷键、设置、成绩和回放界面。`mountCube` 保留 `action(name)` 和 `destroy()`，并提供六面快捷键、实时改色、回放和进度快照。
- `src/game-data.js` 将设置、成绩和进度存入三个独立的浏览器本地存储键。进度由开局序列、操作序列、计时状态及视角组成。操作序列包含撤销的逆向转动，恢复时同时重建计步和撤销栈。
- 打乱执行 25 次外层转动，不计步、不进撤销历史。第一次有效转层开始计时，`elapsed` 单位为毫秒。撤销扣一步，零步还原时清零且不弹窗。正步数还原保存成绩，最佳成绩仅统计打乱后完成的挑战。
- 回放从记录的开局状态播放转层与撤销。播放期间暂停当前局计时，结束或退出后恢复当前局。设置实时应用，音效由 Web Audio 在用户手势后启动。
- `src/style.less` 管理响应式布局，调整时同步检查引擎的画布尺寸和缩放。入口为 `index.html`、`src/main.js`，构建配置见 `vite.config.js`，依赖见 `package.json` 和 `package-lock.json`。

## 运行、验证与下一步

- Vue 3 + JavaScript + Vite + Less，要求 WebGL 2。本机默认 Node 14 过旧，按 `.nvmrc` 使用 22.22.0。可在当前终端执行 `export PATH=/usr/local/n/versions/node/22.22.0/bin:$PATH`，再运行 `npm ci`、`npm run dev`。详见 `README.md`。
- `npm test` 通过 4 项测试，覆盖九个切片、整体转向、2500 步逆序还原和回放记录恢复。`npm run build` 通过，主 JS 约 673 KB，仍触发 Vite 体积警告。
- 第一阶段已在 Chrome 验证鼠标和模拟触摸转层。第二阶段已用 Chromium 验证刷新续局、撤销、回放、设置保存、全屏、完成挑战入榜及手机横竖屏布局。仓库未包含浏览器自动化脚本。
- 优先用 `npm run dev -- --host` 在可信局域网测试 iPhone Safari 和 Android Chrome，重点检查双指缩放、手势中断和横竖屏切换。若采用 GitHub Pages 项目站点，先配置 Vite `base` 为 `/online-magic-cube/`，再验证资源路径和部署流程。

## Git 基线

[Sunday-web/online-magic-cube](https://github.com/Sunday-web/online-magic-cube) 的 `main` 跟踪 `origin/main`。整理时两者均为 `c2620bc`（独立 replay 函数修复 Vue 模板编译），首版为 `0d456df`。
