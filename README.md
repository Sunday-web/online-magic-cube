# CubeFlow · 在线三阶魔方

Vue 3、JavaScript、Vite、Less、Three.js 和 GSAP 实现的纯前端三阶魔方。需要支持 WebGL 2 的浏览器。

在线体验 [CubeFlow 公网站点](https://sunday-web.github.io/online-magic-cube/)。

## 本地运行

推荐 Node.js 22.22.0。安装依赖后启动 Vite。

```sh
npm ci
npm run dev
```

开发和预览服务默认支持局域网访问。同一局域网的设备可在浏览器打开终端输出的 Network 地址。开发端口通常是 5173，预览端口通常是 4173。如果端口被占用，以终端实际显示的地址为准。

- `npm test` 覆盖转层、操作记录恢复、贴纸校验、自动求解和公式练习。
- `npm run build` 生成 dist 目录，支持静态部署。
- `npm run preview` 启动预览服务，请先运行 `npm run build`。

## GitHub Pages 自动部署

仓库的 **Settings → Pages → Source** 已设为 **GitHub Actions**。每次推送到 `main`，[Deploy CubeFlow](.github/workflows/deploy.yml) 都会按 `.nvmrc` 安装 Node.js，执行 `npm ci` 和 `npm run build -- --base=/online-magic-cube/`，然后将 `dist` 发布到 GitHub Pages。

可在工作流页面查看每次部署的状态，也可通过 **Run workflow** 手动发布 `main`。[查看部署记录](https://github.com/Sunday-web/online-magic-cube/actions/workflows/deploy.yml)

## 操作

拖动色块旋转对应层，松手后自动吸附。拖动空白区域调整视角，滚轮或双指缩放。右侧或底部的取景框图标恢复视角。

按 R、L、U、D、F、B 转动初始视角下的右、左、上、下、前、后面，按住 Shift 反转。Ctrl 或 Command 加 Z 撤销。S 打乱，V 复位视角，P 回放本局，G 在浏览器支持时切换全屏，Esc 结束回放。

打乱执行 25 次合法的外层转动。打乱后第一次有效转层启动计时，撤销扣回一步，观察视角不计步。六面恢复单色时停止计时。重置清空本局并还原魔方。

## 续局、成绩和设置

本局的已完成操作、计时、视角和缩放会自动保存在当前浏览器。刷新或重新打开页面后可继续，页面关闭期间暂停计时。设置中可以切换深浅主题、开关旋转音效、调整旋转速度和自定义六面配色。

还原后会显示庆祝动画并保存成绩。历史成绩包含挑战和练习，最快用时和最少步数按打乱后完成的挑战统计。可以回放本局或任意历史成绩，回放包含撤销，并在结束后返回本局。回放期间暂停本局计时。

## 高级功能

从导航栏的「高级功能」进入以下工具。

- **自动求解**会按计算出的步骤转动当前魔方，可随时退出。使用了自动或教学转动的本局不计成绩。
- **分步骤还原教学**显示当前公式符号、转动面和方向，可点「下一步」演示，或点「上一步」反向转回。上、下、前、后、左、右以初始视角为准，撇号表示逆时针，数字 2 表示 180°。
- **魔方公式练习**提供右手四步、左手四步和顶层十字公式。选定公式后，按屏幕提示用手势或键盘完成；如果转错了，可以撤销后继续。完成后可点「重练公式」，回到同一练习起点。
- **自定义魔方状态**可以编辑六面的贴纸。录入实体魔方时，侧面以上面为顶，上面以后面为顶，下面以前面为顶。应用前会检查颜色数量、块的组合、朝向和排列。应用后可以继续操作、刷新续局或求解。

## 代码

- src/model.js 使用整数坐标和三个局部基向量记录每块的位置与方向。
- src/engine.js 处理三维渲染、手势投影、旋转吸附和动画。
- src/App.vue 管理计时、成绩与设置界面。
- src/game-data.js 负责本地存储和从转动记录恢复魔方及撤销历史。
- src/turn-sound.js 通过 Web Audio 生成短促的旋转音效。
- src/facelets.js 和 src/cube-state.js 负责贴纸状态与三维模型之间的转换和合法性校验。
- src/solver.worker.js 在 Web Worker 中使用 [@turnwise/cube-solver](https://www.npmjs.com/package/@turnwise/cube-solver) 计算还原步骤。
