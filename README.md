# 掌中宇宙 · Palm Universe

**握拳，让银河坍缩成黑洞。张开手，让星光从掌心喷涌而出。**

我是电子鸡腿堡。这是我的 HTML 实验室第 001 号作品。灵感来自上一场 HTML 演讲[《奇点已来》](https://github.com/tc52773-tech/beyond-ppt)里的 8192 颗粒子。这一次，浏览器实时绘制 199,500 颗星点，你可以用双手改变它们的轨迹。

![深空银河，浏览器实时渲染截图](galaxy.jpg)

## 先看一遍

[下载完整 ZIP](https://github.com/tc52773-tech/palm-universe/archive/refs/heads/main.zip)，解压后用新版 Chrome 打开 `index.html`。30 秒演出会自动循环。按 **F** 全屏，按 **R** 重播。拖动旋转、滚轮推进、长按后松开触发爆发。

## 打开摄像头

在解压后的项目目录打开终端，启动仅本机可访问的静态服务器。需要 Python 3。

**macOS / Linux**

```sh
python3 -m http.server 8712 --bind 127.0.0.1
```

**Windows**

```powershell
py -m http.server 8712 --bind 127.0.0.1
```

访问 [http://127.0.0.1:8712](http://127.0.0.1:8712)，按 **C**，允许摄像头权限。Mac 也可以在项目目录运行 `bash 启动掌中宇宙.command`。退出时在终端按 Ctrl+C。

摄像头默认关闭。模型和运行库已随项目打包，识别在浏览器本地完成。作品不会上传或保存摄像头画面。再次按 C 即可关闭摄像头。

| 张掌 · 持续星流 | 握拳 · 引力坍缩 |
| --- | --- |
| ![星流](flow.jpg) | ![黑洞](hole.jpg) |
| **捏合 · 蓝白星环** | **双手分开 · 双星系** |
| ![星环](rings.jpg) | ![双星系](twins.jpg) |

## 怎么演

- 张开手掌，移动、翻掌或转腕，改变星流的中心和方向。握拳变成黑洞。
- 单伸食指牵动旋臂。拇指和食指捏合，拖动星环，其余三指自然伸展。
- 双手分开拉出两个星系，快速合拢触发碰撞。双手靠近镜头会推近视角。
- 按 **D** 检查识别到的手势。手腕和指尖都要入镜，尽量避免逆光和两手重叠。
- 按 **1 / 2 / 3 / 4** 切换银河、黑洞、双星或爆发。空格暂停，H 查看提示。R 关闭摄像头并返回自动演出。

## 技术与许可

需要支持 WebGL 2 和 WebAssembly SIMD 的现代浏览器，建议开启硬件加速。横屏、竖屏均可。直接双击 HTML 时请使用鼠标或触屏，摄像头模式请走上面的本机服务或 HTTPS。

- `galaxy.js` 使用 WebGL 2 和 GLSL 绘制 186,000 颗星系粒子和 13,500 颗背景星。旋臂、尘带和引力偏折采用数学轨迹和视觉近似。
- `stage.js` 管理演出时间轴、镜头与手势识别。页面无需打包或安装 npm 依赖。
- 原创程序采用 [MIT 许可](LICENSE)。随附的 Google MediaPipe 组件保留其原有许可，见 [Apache 2.0](LICENSE-mediapipe.txt)。来源为 [Tasks Vision 0.10.22-rc.20250304](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304) 和 [Hand Landmarker 模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)。
- 手势与星系分布思路参考 [Gesture Controlled Particle Universe](https://github.com/jenifermarry-19/GESTURE-CONTROLLED-PARTICLE-UNIVERSE) 和 [Particle 3D](https://github.com/brucesweater/particle-3d)。
