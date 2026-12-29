# CubeFlow · 在线三阶魔方

Vue 3、JavaScript、Vite、Less、Three.js 和 GSAP 实现的纯前端三阶魔方。需要支持 WebGL 2 的浏览器。

## 本地运行

推荐 Node.js 22.22.0。安装依赖后启动 Vite。

```sh
npm ci
npm run dev
```

同一局域网内的手机调试可用 `npm run dev -- --host`，在手机浏览器打开终端输出的 Network 地址。仅在可信网络使用。

- `npm test` 测试九个切片、整体旋转和随机序列的可逆性。
- `npm run build` 生成 dist 目录，支持静态部署。
- `npm run preview` 本地检查构建结果。

## 操作

拖动色块旋转对应层，松手后自动吸附。拖动空白区域调整视角，滚轮或双指缩放。右侧或底部的取景框图标恢复视角。

按 R、L、U、D、F、B 转动初始视角下的右、左、上、下、前、后面，按住 Shift 反转。Ctrl 或 Command 加 Z 撤销。

打乱执行 25 次合法的外层转动。打乱后第一次有效转层启动计时，撤销扣回一步，观察视角不计步。六面恢复单色时停止计时。重置清空本局并还原魔方。

## 代码

- src/model.js 使用整数坐标和三个局部基向量记录每块的位置与方向。
- src/engine.js 处理三维渲染、手势投影、旋转吸附和动画。
- src/App.vue 管理计时、步数和弹窗。游戏数据仅保留在当前页面。
