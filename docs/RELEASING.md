# Platform 发布说明

README 回答“今天能用哪个版本”；一个 GitHub Release 对应一个版本，记录“这一版改了什么、该下载哪个文件、实际在哪跑过”。网页版可以单独发版，不必等桌面版。按用户授权选择正式发布或预发布；发布标签不能替代各平台验收。未验证的平台附件明确标为测试包，不能宣称兼容性通过。推送、发布及可能的自动部署须在授权范围内完成。

## 0.134 网页版 · 2026-12-30

- [打开 Platform](https://ml-play.onrender.com/)。首页明确区分导入副本和打开已有项目，完善录制提示、旧项目保护及手部短时丢失后的重复触发保护。
- 三个工作台按需加载，优化动态匹配和静态资源传输。六个相机运行时文件由构建过程从锁定的 MediaPipe 依赖生成，原有访问路径不变。
- 本地通过 264 项前端测试、33 项服务端测试、生产构建和 8 个示例压缩包校验。详见[本地验收](当前交互与验收.md#0134-本地验收)。
- 桌面版仍在 [v0.132.0 发布页](https://github.com/ZhichenGu/ml-play/releases/tag/v0.132.0) 下载。网页和桌面项目保存在各自的本地存储中，换端前先导出重要项目。

## v0.132.0 网页与桌面发布 · 2026-12-15

- [网页版 0.132](https://ml-play.onrender.com/) 经 Render 从 GitHub `main` 部署。[发布页](https://github.com/ZhichenGu/ml-play/releases/tag/v0.132.0) 提供下列两个附件及 `SHA256SUMS.txt`。源码由同名标签定位，安装包和校验清单可从该发布页重新下载。
- 保存冲突、写入失败和离开前提示覆盖四个工作台，失败时可重试或导出草稿。MQTT 确认超时后断开，重连不补发。新追踪项目默认 115200，保留旧设置。同步接收案例，也包含麦克风恢复和视觉重复请求修复。
- 升级前导出重要项目并关闭运行旧版的标签页。旧项目可直接打开。网页、不同端口及桌面各自存储，跨端请导出再导入。官方站的密码和访客入口没有改动。
- 桌面复用已核对的 Electron 45.2.3 运行时，重新打包 0.132.0 应用、版本及完整性信息。两端最终安装包内的应用归档逐字节相同，与桌面构建内容一致。
- Mac Apple Silicon，`Platform-0.132.0-macOS-arm64.dmg`。在 macOS 15.7.5 验证映像、挂载复制、临时签名和卸载映像后的启动，未经 Apple 公证。独立用户目录从 0.128.0 创建含两个动作的项目，升级后核对旧项目 9600、新项目 115200、动作对照、导入副本、虚拟摄像头与麦克风、本机 OSC UDP 中文消息，退出重开后五个项目均保留。
- Windows Intel/AMD x64，`Platform-0.132.0-Windows-x64-Setup.exe`。未签名测试包。NSIS 外层及内嵌载荷解包通过，已核对 x64 架构、版本、归档和完整性字段。Windows 10 与 11 的安装、启动和权限均待真机验收。
- 284 项自动化测试、生产构建、8 个 ZIP、4 项 TouchDesigner 回调测试及 6 次草图编译通过。网页用本机 MQTT 测试端和模拟串口。真实板卡、外部 Broker、真人识别及付费 API 仍待验证。见[网页回归记录](当前交互与验收.md#0132-保存与输出修复)。

## v0.128.0 桌面本地候选 · 2026-11-22

- 来源为 GitHub `main` 的 [`12e1022038`](https://github.com/ZhichenGu/ml-play/commit/12e102203821416778f8b2bf05510d2d6a2ffab4)。历史候选产物曾位于 `desktop/out/release-0.128.0/`，包括 `Platform-0.128.0-macOS-arm64.dmg`、`Platform-0.128.0-Windows-x64-Setup.exe` 和 `SHA256SUMS.txt`。当时 GitHub 下载使用 [v0.107.0](https://github.com/ZhichenGu/ml-play/releases/tag/v0.107.0)，网页入口为 [Platform](https://ml-play.onrender.com/)。
- Electron 下载未继续，复用已验收的 Electron 45.2.3 运行时，重新生成 0.128.0 的应用归档、平台版本和完整性信息。构建、276 项测试、8 个案例 ZIP 以及两个最终安装包的 SHA-256 检查通过。
- Mac Apple Silicon，macOS 15.7.5：最终 DMG 校验、挂载、应用复制及签名校验通过。应用用独立数据目录启动，验证动态动作导入、示范回放、模拟摄像头与手部模型初始化、模拟麦克风音量、本地 OSC UDP 实收以及重启后项目保留。应用使用临时签名，未经过 Apple 公证。真实摄像头、麦克风、外部设备和付费 API 未实测。
- Windows x64：最终 NSIS 安装包和内嵌载荷均通过解包完整性检查。内含 x64 程序及 0.128.0 版本信息，应用归档与桌面构建逐字节一致。Mac 上隔离的 CrossOver 环境中，静默安装退出码为 2。直接运行解包后的程序可启动本机服务，未核对界面。安装包未签名，Windows 10/11 真机安装、启动与设备权限待验。

## 0.128 网页 · 2026-11-20

- [正式站](https://ml-play.onrender.com/) 通过 GitHub `main` 在 Render 发布。正式站沿用已配置的四位数密码，访客可直接进入。
- 精修中英文项目首页，桌面保留三个完整列表，手机按类别切换。修复单密码预览和「实时画面」旁的动态动作对照入口。
- 本机构建、276 项测试和桌面／手机模拟的首页管理流程及示范回放通过。真人摄像头叠加留待实测。
- Mac Apple Silicon DMG、Windows x64 测试包及校验文件继续使用 [v0.107.0 桌面发布](https://github.com/ZhichenGu/ml-play/releases/tag/v0.107.0)。

## 0.125 网页发布候选 · 2026-11-19

- 本地发布分支 `codex/web-0.123`。登录主按钮的灰蓝色提亮，中英文、手机窄屏和桌面均复验配色、居中和双入口。
- 网页构建、275 项自动测试和 8 个案例 ZIP 通过。模拟 DeepSeek 验证正确密码可使用内置权限，访客只能用自备 Key。
- 用正式启动脚本核对未配置、仅配置站点账号、配置账号和模拟 Key 三种入口，以及错误账号拒绝启动和 Secure Cookie。[部署配置](DEVELOPMENT.md#网页单密码与内置-deepseek)已同步。真实 Render 环境变量和真实 DeepSeek 调用仍待核对。
- 上次核验的正式网页为 [0.118](https://ml-play.onrender.com/)。桌面附件沿用 [v0.107.0](https://github.com/ZhichenGu/ml-play/releases/tag/v0.107.0)；本轮由用户自行上传。

## 0.124 网页发布候选 · 2026-11-19

- 访问页主按钮改为低饱和灰蓝，两个入口间距调整为 22 像素。手机窄屏、桌面及中英文四组均复验卡片居中、入口正常。
- 此版本在本地 `codex/web-0.123` 分支，包含下方 0.123 候选的功能与权限配置。

## 0.123 网页发布候选 · 2026-11-19

- 本地候选分支 `codex/web-0.123`。网页入口支持单密码登录或访客进入，并打磨英文界面。部署端单密码和内置 DeepSeek 设置见 [开发导航](DEVELOPMENT.md)。正式网页发布和部署由用户执行。
- 手机与桌面中英文两种入口均检查。用模拟 DeepSeek 验证密码会话可使用内置凭证、访客只走自备 Key，以及未经同意的内置检测被拒绝。密码连续失败会暂时限流，访客入口仍可用。
- [正式网页](https://ml-play.onrender.com/) 上次核对为 0.118。安装包继续使用 [v0.107.0](https://github.com/ZhichenGu/ml-play/releases/tag/v0.107.0) 的 Apple Silicon DMG 与 Windows x64 测试包。

## 0.118 正式网页 · 2026-11-18

- 正式候选可在本机 [127.0.0.1:5185](http://127.0.0.1:5185/) 验证，提供三种追踪的手机与桌面模型缓存，以及手机竖屏的追踪、视觉和声音工作台。[正式网页](https://ml-play.onrender.com/) 已通过访客入口核验为 0.118，对应用户上传的 `0fcb65b`。
- 桌面附件沿用 [v0.107.0](https://github.com/ZhichenGu/ml-play/releases/tag/v0.107.0) 的 Apple Silicon DMG、Windows x64 测试包和校验文件。
- 检查范围与待验事项见[当前交互与验收](当前交互与验收.md)。Render 已核对版本、脚本和模型。

## v0.107.0 桌面发布验收 · 2026-11-16

- 候选包位于 `desktop/out/release-0.107.0/`：`Platform-0.107.0-macOS-arm64.dmg`、`Platform-0.107.0-Windows-x64-Setup.exe`、`SHA256SUMS.txt`。已发布至 [v0.107.0](https://github.com/ZhichenGu/ml-play/releases/tag/v0.107.0)，标记为 Latest；公开 Assets 中两个安装包的 GitHub SHA256 均与本地校验文件一致。
- 274 项测试（244 应用 + 30 服务端）、生产构建和八个案例 ZIP 一致性检查通过；未发现阻塞发布的问题。未修改功能代码。
- 常规 Electron 下载停滞后，核对并复用 45.2.3 运行环境，完整重建 app.asar，更新双平台版本、完整性信息和 Mac 签名。ASAR 59 个文件与 desktop/stage 一致。Windows EXE 为 x64，内部版本 0.107.0；NSIS 解包成功，内嵌 app.asar 与构建字节一致。
- macOS 15.7.5 / Apple Silicon：最终 DMG 校验通过，从映像复制到独立 `/tmp/platform-107-installed/Platform.app` 后卸载映像；签名校验、启动、界面版本 0.107、动作关系示意与退出重开后的项目列表保留通过。本轮未替换 `/Applications` 中的旧应用。
- Mac ad hoc 签名，未 Apple 公证；Windows 未签名，Win10/11 真机安装、启动和设备权限待验。本轮未测真人识别、物理 Serial/MQTT、付费 API 或全部接收软件。网页入口 https://ml-play.onrender.com/ ，本轮未核对部署版本。
- 发布源码对应 `1e997573c66f388b687725d3c777ef2d8ea46f8e`；用户已授权检查通过后上传两平台附件并更新 GitHub Release，未授权推送分支或部署。

## 0.107 本地源码合回 · 2026-11-16

示意动画覆盖手/脸/身体六类交互及视觉/声音，动态加入动作对照、独立轨迹参考和推荐选择。详细行为与验证见当前规格及当前验收。仅更新本地正式源码和文档；未提交、推送、创建标签、发布 Release 或生成安装包。公开附件仍使用下方 v0.97.0，不能把源码更新描述为桌面包已更新。线上版本需在用户推送部署后另行确认。

## v0.97.0 · 2026-11-15

- 网页：https://ml-play.onrender.com/，线上已确认 0.97。
- 新增单/双手独立坐标输出与 21/42 点选择；稳定选手、遮挡暂停、录制换手/歧义取消和录制结束等待在途检测。标题旁可切换动态学习方式；新建手部动态项目默认整体轨迹；六种手部点位统一小尺寸，白点 75%、红点 100%。
- 附件：`Platform-0.97.0-macOS-arm64.dmg`、`Platform-0.97.0-Windows-x64-Setup.exe` 和 `SHA256SUMS.txt`，位于 `desktop/out/release-0.97.0/`。Windows 为测试包。
- 本机 macOS 15.7.5 / Apple Silicon：最终 DMG 校验、挂载复制到 /Applications、卸载映像、签名校验和启动通过；界面显示 0.97，原有坐标项目仍可见，新建默认整体轨迹，切换局部形变退出重开保留。239 项回归（209 前端/算法/案例、30 服务端）通过。
- Windows：NSIS 及嵌入归档校验通过，解出 app.asar 与构建字节一致。未进行 Windows 10/11 真机安装、启动、摄像头和设备权限验证。Mac 仍为 ad hoc 签名、未 Apple 公证；Windows 未签名。真人识别准确率、物理串口/MQTT 和付费 API 本轮未测。
- 同版本 Electron 45.2.3 运行环境经核对后复用；完整重建 app.asar、更新 Mac/Windows 版本和归档完整性信息，重新签署 Mac 并制作 DMG/NSIS。旧 App 备份保留于 `desktop/out/release-0.97.0/previous-install/`，用户项目存储未清理。

## v0.94.0 网页源码更新 · 2026-11-14

- 合入预览副本的单手/双手坐标输出、21/42 点选择、稳定选手、遮挡触发保护、录制换手与身份歧义取消、结束等待在途检测、保存竞态及键盘修复。
- 正式源码版本 0.94。网站入口为 https://ml-play.onrender.com/，部署状态须另行核实。
- 本批次未生成新安装包和 GitHub Release 附件，桌面下载继续使用下述 0.79 附件。
- 验证范围和已知高可信错标签限制见 HAND_INTERACTION_AUDIT.md。

## v0.79.0 · 2026-11-13

- 修正版已合入正式本地源码。147 项前端/算法/案例测试、30 项服务端测试和 3 项 Python 回调检查通过；构建与八个 ZIP 一致性检查通过。
- 新包为 `Platform-0.79.0-macOS-arm64.dmg` 与 `Platform-0.79.0-Windows-x64-Setup.exe`，校验文件为 `SHA256SUMS.txt`，集中在 `desktop/out/release-0.79.0/`。对应 [v0.79.0 发布页](https://github.com/ZhichenGu/ml-play/releases/tag/v0.79.0)，中英文 README 使用本版附件链接。Windows 附件明确作为测试包提供。
- Mac 在当前 macOS 15.7.5 / Apple Silicon 上校验最终 DMG、挂载复制应用、卸载映像后启动。界面版本 0.79，原项目可读，新坐标项目退出重开保留。应用内测试发送经独立本机 UDP 接收，验证 `/platform/hand/index_tip/x` 与 `/y` 均为 Float 0.5；未启动外部桥接。未测试真人准确率、真实串口、付费 API。
- Mac 为 ad hoc 签名，已校验签名，未获 Apple 公证。Windows 无签名；安装程序的嵌入压缩包完整性通过，解出的 app.asar 与构建内容逐字节一致，应用和 EXE 版本均为 0.79.0。未声称 Windows 10/11 真机安装、启动或设备权限通过。
- 本次正常构建遇到 Electron 下载缓慢；核对本地既有运行环境为相同 Electron 45.2.3 后复用运行环境，重新生成完整 app.asar，更新 Mac/Windows 版本与 ASAR 完整性信息，再签署 Mac、制作 DMG 和 NSIS。不是把 0.75 安装包改名。
- 当前来源、旧协议兼容和接收端限制见[当前验收](当前交互与验收.md)、[全量文档审阅](DOCS_AUDIT.md)、[教程审阅](TUTORIAL_AUDIT.md)。网页部署另行核对，不把 GitHub 发布当作 Render 已成功部署。

## v0.75.0 桌面预发布版

- 网页入口为 [Platform](https://ml-play.onrender.com/)。桌面与线上可以分别更新，请在发布时核对网站实际版本。
- 安装包内含 Electron、工作台、三种追踪模型、音量处理和教程资源。OSC 直接发送 UDP。已有网页项目可导出 JSON，再由桌面首页打开。
- Mac 附件名为 `Platform-0.75.0-macOS-arm64.dmg`，适用 Apple Silicon。当前采用 ad hoc 签名，尚无 Developer ID 签名与 Apple 公证。
- Windows 附件名为 `Platform-0.75.0-Windows-x64-Setup.exe`，面向 Intel/AMD 64 位电脑。本地测试包未签名。Windows 10、11 的真机安装与设备权限待分别验证。
- 桌面安装包位于本地 `desktop/out/`。仓库忽略此目录，维护者发布时将附件上传至对应版本的 Assets。

### 本次安装包验收

| 平台 | 实际结果 |
| --- | --- |
| macOS 15.7.5 / Apple Silicon | 校验 DMG，挂载并复制其中的应用，卸载映像后启动。阻断外网域名解析后，新建并保存动作、视觉、声音项目，退出应用后重新打开，三个项目均保留。 |
| Mac 输入和输出 | 模拟摄像头成功加载手部模型。模拟麦克风的 RMS 为 0.4635，映射输出为 0.464。内置 OSC 经应用的「测试发送」发到独立的本机 UDP 接收端，核对了连续浮点数与文本、整数、浮点数触发。真实设备、外接硬件和付费 API 待测。 |
| Windows x64 | NSIS 安装程序的嵌入压缩包完整性通过，解出了 x64 主程序，应用资源与构建产物一致。在这台 Mac 的 CrossOver 中，静默安装返回 2。从解包目录启动时遇到图形进程异常。Windows 10、11 真机仍待安装、启动及设备测试。 |
| 网页回归 | 本地正式构建通过，132 项前端及算法测试、29 项服务端测试通过。 |

两个安装包已上传至 [v0.75.0 公开预发布页](https://github.com/ZhichenGu/ml-play/releases/tag/v0.75.0)。本地副本及 `SHA256SUMS.txt` 集中在 `desktop/out/release-0.75.0/`。本地 Mac DMG 使用系统的 `hdiutil` 从已签名的应用生成，包含“应用程序”快捷方式。

### 从源码打包

在仓库根目录运行 `npm ci` 和 `npm ci --prefix desktop`。按目标系统执行以下命令之一，默认只生成本地文件：

```sh
# Apple Silicon Mac
npm --prefix desktop run package -- --mac --arm64

# Windows x64
npm --prefix desktop run package -- --win --x64
```

桌面工作台使用独立、固定的本机地址（127.0.0.1:43879）来保留项目存储。桌面进程启动本地服务，关闭应用时退出。端口冲突时会显示启动错误。网页版 OSC 桥接继续使用 8765。

## v0.74.0 发布说明草稿

- **网页版**：[打开 Platform](https://ml-play.onrender.com/)，可以访客进入。
- **本次亮点**：首页新增独立的 OSC 入门；网页可通过本机桥接输出动作触发和连续数值。案例代码提供 Max、Processing（动作触发）和 openFrameworks（连续数值）接收示例。
- **macOS / Windows 10、11**：本版均无桌面安装包。源码压缩包不能双击当作应用安装。
- **验证范围**：本机 Apple Silicon、macOS 15.7.5，网页版正式构建成功，132 项前端/算法检查和 29 项服务端检查通过。三类项目均已验证新建、保存、刷新和重开；线上访客入口可用。OSC 以临时空闲端口验证了文本、整数和浮点数收包；本机默认桥接端口 8765 被其他程序占用。浏览器模拟输入确认了手部模型启动、音量输入及映射值显示；这不衡量真人识别准确率。没有进行桌面安装、真实付费 API 或硬件联调验收。

## 以后每版可复制

> **Platform v〈版本〉 · 〈日期〉**

> 主要变化：〈一至三条用户能体验到的变化〉

> 网页版：〈线上链接、实际部署版本〉

> macOS：〈实际附件名、芯片类型、已测系统；无包写未发布〉

> Windows：〈实际附件名、架构、Windows 10 / 11 各自验证状态；无包写未发布〉

> 项目与升级：〈旧项目如何打开，是否需要先导出备份〉

> 已验证 / 已知限制：〈列出实际跑过的路径，以及未测或受限的功能〉

首批建议文件名：Mac 用 `Platform-<version>-macOS-arm64.dmg`（内含 Platform.app）；Windows 用 `Platform-<version>-Windows-x64-Setup.exe`。同一个 Windows 安装包经 Win 10、Win 11 分别测试后才标注两者兼容。Intel Mac、Windows ARM 等架构不从其他架构的结果推断。

## 有安装包时怎样验收

1. 从候选 Release 下载最终附件，在未装 Node.js、没有项目源码的目标系统上，以普通用户身份安装、启动。记录系统版本、CPU、签名和系统提示；无需关闭系统安全保护才能使用。
2. 从新建项目走一轮摄像头录制、训练、运行，再测试麦克风音量。退出重开检查保存结果；从上一版导出并导入一份项目。声称离线可用的功能在断网后从冷启动重试。
3. 按本版宣称的输出验证：Serial 看设备实际收到什么；MQTT 看独立订阅端；OSC 用接收软件核对触发和连续数值。用模拟输入或未用真实凭证时如实标注。
4. 核对附件、版本标签、中英文 README 和线上页面。只有实际上传的附件才写成下载链接；不要把开发环境里成功启动等同于安装包验证。
