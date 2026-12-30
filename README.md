# 裂空对决 · Break Rush

**[在线试玩](https://lippchan-cloud.github.io/breakrush/)** · [下载安装包和离线版](https://github.com/lippchan-cloud/breakrush/releases/latest) · [美术记录](docs/art.md)

一款原创的横版街机格斗游戏。32 名斗士，3 座擂台，支持人机、同屏双人和带演示的训练场。游戏数据在本机计算，进入对局后无需联网。

![选人画面](previews/roster.jpg)

## 先打出一记升龙

选赤霄，切到训练场。依次按 **J → J → U**，最后的重拳会把对手击飞。按 **B** 打开招式表，点击一行就能看完整演示。换用 **J → J → I**，试试重腿收招。

每人有 32 条三键路线。轻拳或轻腿起手，再接任意两次拳腿。共用基础动作库，收招按角色调整。32 种角色特性会改变伤害、破防、回气、击飞或恢复能力。

![收招命中](previews/hit.jpg)

## 控制

| 动作 | 1P | 2P | 标准手柄 |
|---|---|---|---|
| 移动，双击冲刺 | A D | ← → | 左摇杆或方向键 |
| 跳跃 / 防御 | W / S | ↑ / ↓ | 上 / LB |
| 轻拳 / 轻腿 | J / K | 1 / 2 | X / A |
| 重拳 / 重腿 | U / I | 4 / 5 | Y / B |
| 爆气 | L | 3 | RB |

选人时点名字或按 Tab 换边，M 换模式，R 随机，Enter 开局。对战按 Esc 暂停，可更换场地及调整镜头与震动强度。手机推荐横屏。手柄映射以标准布局为准，震动取决于设备和运行环境。

- 命中前 3 个模拟帧内按防御可弹开普通攻击。提前长按会进入持续防御，防御条耗尽会破防。
- 抓起手打反击，抓收招打惩罚。注意靠墙位置，重击能让对手反弹，创造追击机会。
- 单回合 60 秒，先胜两局获胜。超时比较剩余体力比例。双人模式为本地同屏。

## 安装与构建

- macOS 安装包支持 Apple Silicon 和 Intel。Windows x64 使用系统 Microsoft Edge WebView2 运行时。发布包没有商业代码签名或 Apple 公证，系统可能提示未知发行者。
- 离线版解压后双击 index.html。浏览器优先用 Chrome 或 Safari。
- 源码运行需要 Node.js 22 或更新版。用 `npm start` 启动 Python 静态服务。用 `npm test` 检查 1,024 套连招与对战机制。用 `npm run build` 打包离线版。
- macOS 在安装 Xcode 命令行工具后运行 `npm run build:mac`。Windows 上安装 NSIS 3 并用 PowerShell 7 运行 `desktop/windows/build.ps1`。CI 在干净的 Windows 环境进行安装、运行与卸载测试。
- 自动化浏览器检查需要 Playwright 和 Chrome。运行 `node tests/browser.mjs` 测试离线版。静态站检查脚本支持追加网址，默认指向本机 4179 端口。

游戏采用原生 JavaScript 与 Canvas 2D，固定每秒 60 次模拟。角色立绘和关节动画分开制作。音效使用 Web Audio，配乐使用 Sound 生成。Ma Shan Zheng 和 Anton 的许可保留在 public/assets 及离线版内。

[打击反馈参数与复测方法](docs/impact.md) · [Windows 构建与安装验证](https://github.com/lippchan-cloud/breakrush/actions/workflows/windows.yml)
