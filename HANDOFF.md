# CubeFlow 开发交接

## 目标与进度

面向 PC 和手机浏览器的三阶魔方。第一阶段支持九个切片跟手旋转、松手吸附、自由视角、缩放、打乱、撤销、重置、计时、计步和还原检测。第二阶段加入本地成绩和最佳统计、进度自动恢复、旋转音效、主题、配色、速度、快捷键、全屏、庆祝与回放。第三阶段加入自动求解、逐步教学、公式练习和自定义贴纸状态。已发布到 GitHub Pages，手机真机验收待完成。[CubeFlow 公网站点](https://sunday-web.github.io/online-magic-cube/)

## 文件与业务约定

- `src/model.js` 用整数位置和朝向基向量维护 26 块。转动参数 `{ axis, layer, dir }` 中，轴 0/1/2 对应 X/Y/Z，层为 -1/0/1，方向 ±1 表示转 90°。引擎的 0 方向仅用于回弹，不能传给 `rotate`。六面各自同色即还原，允许整体转向。
- `src/engine.js` 用 Three.js 和 GSAP 渲染。Pointer Events 区分色块转层、空白转视角与双指缩放。动画完成后更新模型，再用 `sync()` 校准网格。动画期间锁定输入，不排队。
- `src/App.vue` 管理计时、快捷键、设置、成绩、回放和高级功能界面。`mountCube` 保留 `action(name)` 和 `destroy()`，并提供六面快捷键、实时改色、回放和进度快照。
- `src/game-data.js` 将设置、成绩和进度存入三个独立的浏览器本地存储键。进度由开局序列、操作序列、计时状态及视角组成。操作序列包含撤销的逆向转动，恢复时同时重建计步和撤销栈。
- 打乱执行 25 次外层转动，不计步、不进撤销历史。第一次有效转层开始计时，`elapsed` 单位为毫秒。撤销扣一步，零步还原时清零且不弹窗。正步数独立还原保存成绩，最佳成绩仅统计打乱后完成的挑战。
- 回放从记录的开局状态播放转层与撤销。播放期间暂停当前局计时，结束或退出后恢复当前局。设置实时应用，音效由 Web Audio 在用户手势后启动。
- `src/facelets.js` 按 URFDLB 顺序转换贴纸和三维模型。中层转动可能改变中心的位置，`src/cube-state.js` 按当前中心重新命名贴纸后再校验或求解。
- `src/solver.worker.js` 在 Web Worker 中求解。自动求解与教学共用转层动画，执行辅助操作后本局不计成绩。自定义状态的初始贴纸通过可选的 `base` 字段随进度和回放存储，旧存档可继续读取。`src/CubeEditor.vue` 提供六面录入，`src/formulas.js` 定义练习公式。
- `src/style.less` 管理响应式布局，调整时同步检查引擎的画布尺寸和缩放。入口为 `index.html`、`src/main.js`，构建配置见 `vite.config.js`，依赖见 `package.json` 和 `package-lock.json`。

## 运行、验证与下一步

- Vue 3 + JavaScript + Vite + Less，要求 WebGL 2。本机默认 Node 14 过旧，按 `.nvmrc` 使用 22.22.0。可在当前终端执行 `export PATH=/usr/local/n/versions/node/22.22.0/bin:$PATH`，再运行 `npm ci`、`npm run dev`。详见 `README.md`。
- `npm test` 通过 8 项测试，覆盖转层、回放恢复、贴纸往返转换、状态校验、求解和公式练习。`npm run build` 通过，主 JS 约 692 KB，仍触发 Vite 体积警告。
- 第一阶段已在 Chrome 验证鼠标和模拟触摸转层。第二阶段已用 Chromium 验证刷新续局、撤销、回放、设置保存、全屏、完成挑战入榜及手机横竖屏布局。第三阶段用 Chromium 验证了自定义录入和续局、教学前进和后退、公式反馈、自动求解及手机布局。仓库未包含浏览器自动化脚本。
- `vite.config.js` 让开发和预览服务默认监听局域网。真机验收待办包括 iPhone Safari 和 Android Chrome 上的双指缩放、手势中断、横竖屏切换及求解流程。

## 公网部署与验证

- 仓库 Pages 的发布来源为 **GitHub Actions**。推送到 `main` 会运行 [Deploy CubeFlow](.github/workflows/deploy.yml)，也可以在工作流页面通过 **Run workflow** 手动发布 `main`。[查看部署记录](https://github.com/Sunday-web/online-magic-cube/actions/workflows/deploy.yml)
- 工作流根据 `.nvmrc` 安装 Node.js，通过 `npm ci` 安装锁定依赖，再执行 `npm run build -- --base=/online-magic-cube/`，将 `dist` 发布到 `github-pages` 环境。Pages 子路径由构建参数指定，本地开发和预览仍在根路径提供服务。
- 首次部署使用提交 `2df4169`，公网首页返回 HTTP 200，浏览器中已验证转层和自动求解。后续部署可用相同操作检查主页面和求解 Worker 是否正常加载。[首次部署记录](https://github.com/Sunday-web/online-magic-cube/actions/runs/52476206967)

## Git 基线

`main` 跟踪 `origin/main`。`8c50cd8` 包含第三阶段功能及局域网启动配置，`5c9d89f` 加入转法示例，`2df4169` 加入 Pages 部署工作流。[Sunday-web/online-magic-cube](https://github.com/Sunday-web/online-magic-cube)
