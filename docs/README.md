# 文档导航

当前版本与发布状态见下方「当前交接」。默认只读 AGENTS → PROJECT_CONTEXT → 本次任务相关源码。不要把全部文档作为新聊天的启动上下文。

| 文件 | 作用 / 何时读 |
| --- | --- |
| [当前交接](../PROJECT_CONTEXT.md) | 版本、目录、范围、最近变更和下一步；每次接手先读 |
| [开发约定](../AGENTS.md) | 稳定的开发与兼容约束 |
| [用户 README（中英）](../README.md) | 使用入口、下载和安装包版本边界 |
| [产品规格](产品与技术规格.md) | 全功能现状与协议 |
| [长期开发路线图](ROADMAP.md) | P0–P3 优先级、架构拆分顺序与每阶段验收 |
| [开发导航](DEVELOPMENT.md) | 模块、存储、环境和运行/API 配置 |
| [设计决定](DECISIONS.md) | 已选方向和理由，避免反复推翻 |
| [限制与候选待办](KNOWN_ISSUES.md) | 已知边界、待测与暂缓，非自动开发授权 |
| [当前验收](当前交互与验收.md) | 手机和电脑网页验收；历史证据分节保留 |
| [发布记录](RELEASING.md) | 网页与桌面版本、签名与待验范围 |
| [新聊天启动文本](开发启动Prompt.md) | 一段可直接发给新聊天的接手说明 |
| [本次整理记录](DOCS_HANDOFF_0.107.md) | 文档分层、状态核对与清单 |
| [坐标接收说明](../public/examples/coordinates/README.md) | 五种创作软件、格式、例程与待验边界 |

## 按需追溯，不默认加载

- [旧交接全文至 0.107](archive/project-context-through-0.107.md)：含 0.80–0.107 过程与架构旧说明，已被当前交接概括；其中过期“当前版本”只代表当时。
- [手部复查](HAND_INTERACTION_AUDIT.md)、[教程审阅](TUTORIAL_AUDIT.md)、[旧文档审阅](DOCS_AUDIT.md)：有日期和验证边界的历史证据。
- 0.2–0.6、preview-*、COORDINATE_PREVIEW、识别增强说明、指令审阅、验证记录和 archive 内首版文件：版本历史，不是当前开发要求。
- examples/ContinuousOSC 和 examples/ProcessingTrigger：接收端源码/说明，只有相关协议任务需要读取。

历史不删除，不把旧测试数量/未实现功能当当前结论；新验收写当前验收或对应版本记录，不再往默认交接里不断追加长日志。
