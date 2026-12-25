# 云朵初醒 · 银线　Yunduo Silver

在 ChatGPT / Codex 窗口里播放 8.5 秒静音片头。第 7.13 秒，银环从右下方展开，聊天界面逐渐显现。云朵停在原来的位置，约 3 秒后淡到 25% 不透明度，继续眨眼，发梢随风轻动。

[下载 Windows 桌面插件](https://github.com/DIF8/yunduo-silver/releases/latest/download/Yunduo-Silver-Desktop.zip)　·　[下载 Chrome / Edge 扩展](https://github.com/DIF8/yunduo-silver/releases/latest/download/Yunduo-Silver-Web.zip)　·　[校验文件](https://github.com/DIF8/yunduo-silver/releases/latest/download/SHA256SUMS.txt)

| 银环展开 | 淡入背景 |
| --- | --- |
| ![银环展开](docs/sweep.png) | ![背景浓度 25%](docs/ambient.png) |

[观看 15 秒转场预览](https://github.com/DIF8/yunduo-silver/releases/latest/download/Yunduo-Silver-Preview.mp4)。截图和录像来自安装包的离线预览页，使用模拟聊天内容。下载桌面包后，完整解压并双击 `preview.html`，可直接体验转场、重播和浓度切换。

## 选哪个版本

| 使用场景 | 安装方式 | 日常启动 |
| --- | --- | --- |
| Windows 商店版 ChatGPT / Codex | 通过第三方 [ChatGPT Layer](https://github.com/LightHaru/chatgpt-layer) 加载桌面插件 | 从 **ChatGPT Layer** 快捷方式打开 |
| 在 Chrome 或 Edge 使用 chatgpt.com | 加载浏览器扩展，无需桌面加载器 | 正常打开或刷新聊天页面 |

两个版本都在聊天窗口内绘制。无需旧版启动器、悬浮窗口、托盘控制程序、后台服务或手动发送指令。动画在聊天窗口加载时开始，与 Windows 开机登录无关。

## Windows 桌面版

1. 下载并完整解压 **Yunduo-Silver-Desktop.zip**，保存工作，完全退出桌面客户端。
2. 双击 `install.cmd`。已安装兼容加载器时，只复制插件文件。首次安装加载器需要 [Node.js 20 或更高版本及 npm](https://nodejs.org/)，阅读提示后按 Y 才会下载并安装 ChatGPT Layer 1.1.4。按 N 可退出。
3. 使用 **ChatGPT Layer** 快捷方式启动。进入设置里的 **Tweaks** 调整片头、背景动作和浓度。无需同时打开原有的「启动Codex.exe」。

这是第三方桌面插件。[官方插件接口](https://developers.openai.com/plugins/build/plugins)和[会话钩子](https://learn.chatgpt.com/docs/hooks)没有提供主窗口启动画面的绘制接口。商店版的原始快捷方式仍会打开原版界面，不能直接加载本插件。

**安装前请了解加载器的影响。** ChatGPT Layer 会为受支持的 Windows 商店版创建并修改本地应用副本，能加载第三方代码。请先查看[加载器说明](https://github.com/LightHaru/chatgpt-layer#readme)，只使用可信插件。本项目调用安装命令时指定 `--no-watcher`。应用升级后若加载器失效，请先回到原版入口，再核对兼容性。

也可以手动安装。将桌面包内整个 `plugin` 文件夹改名为 `io.github.dif8.yunduo-silver`，放入 `%APPDATA%\codex-plusplus\tweaks\`，确保 `manifest.json` 和 `index.js` 直接位于改名后的文件夹中。请勿重复安装。

通过脚本安装的用户可双击 `uninstall.cmd` 并按 Y，仅移除云朵插件。手动安装的用户可将该文件夹移出 `tweaks`。加载器独立管理，如需一并移除，按其项目说明执行 `chatgpt-layer uninstall`。

## Chrome / Edge 网页版

1. 将 **Yunduo-Silver-Web.zip** 解压到一个长期保留的文件夹。也可以直接使用下载的 GitHub 源码根目录。
2. 在 `chrome://extensions` 或 `edge://extensions` 打开开发者模式，选择「加载已解压的扩展程序」，选中含根级 `manifest.json` 的文件夹。
3. 打开或刷新 [ChatGPT](https://chatgpt.com/)，点击扩展图标调整选项。在扩展管理页可以停用或移除。

## 交互和隐私

- 点击画面或按 Esc 跳过片头，动态背景会保留。聊天窗口内切换会话不会重复播放。背景不拦截点击、滚轮或输入。
- 支持关闭背景或选择 14%、25%、36%。可以单独暂停动作。页面隐藏时停止动画，系统开启「减少动态效果」时只显示静态角色。WebGL 2 不可用时保留眨眼，停用发梢动画。
- 角色是位于界面上方、鼠标可穿透的半透明图层。它可能覆盖侧栏或面板的一部分。全屏播放的片头可随时跳过。
- 插件不读取、保存或发送聊天正文、登录凭据或文件。偏好保存在本机。网页扩展只对 `https://chatgpt.com/*` 声明内容脚本，读取本包内的两份素材。桌面插件只声明设置权限，所有素材内嵌于渲染脚本。
- 插件不含遥测。加载器自身的安装、更新检查和权限由其上游项目管理。

## 从源码构建和验证

构建和单元测试只需要 Node.js 20+。在项目根目录执行以下命令。

```sh
node scripts/build.mjs
node --test tests/motion.test.cjs
```

生成目录为 `dist/Yunduo-Silver-Desktop` 和 `dist/Yunduo-Silver-Web`。Windows 可运行 `node tests/installer.cjs` 在模拟目录测试安装、更新与卸载。PowerShell 运行 `.\scripts\package.ps1` 生成两个 ZIP 和 SHA-256 文件。

以下可选测试使用独立的 Chrome for Testing 和模拟页面，不需要登录账号。

```sh
npm install --no-save --ignore-scripts playwright-core@1.66.1
npx playwright-core install chromium --no-shell
node tests/render.cjs
```

本版已校验 ChatGPT Layer 1.1.4 的插件清单，并在 Chromium 中测试桌面渲染入口和解压后的浏览器扩展。尚未在真实的商店版桌面客户端内完成端到端验证。主应用或加载器更新可能影响兼容性。

## 素材和许可

`assets/SilverLayer.mp4` 为原版 1920 × 1080、60 fps 无声片头。`assets/Yunduo.dat` 为原角色图及 14 个眼睑姿势，采用原始 DEFLATE 压缩和预乘 BGRA 像素格式。`src/motion.js` 保存时间轴，`src/portrait.js` 负责角色渲染，`src/stage.js` 负责转场与清理。

本仓库代码、原始视频、角色数据和图标均按 [MIT 许可](LICENSE) 发布。第三方加载器、浏览器及应用各自遵循其原有许可。本项目由社区制作，与 OpenAI 无隶属关系。
