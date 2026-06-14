# OpenClaw Desktop

<p align="center">
  <img src="resources/icon.png" alt="OpenClaw Desktop" width="128" />
</p>

<p align="center">
  <strong>OpenClaw AI 助手的简约桌面界面 | A minimalist desktop interface for OpenClaw AI</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/electron-33.3.1-47848f?logo=electron" alt="Electron" />
  <img src="https://img.shields.io/badge/react-18.3-61DAFB?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/typescript-5.7-3178C6?logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/vite-6.0-646CFF?logo=vite" alt="Vite" />
  <img src="https://img.shields.io/badge/tailwind-3.4-06B6D4?logo=tailwindcss" alt="Tailwind" />
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License" />
</p>

---

<details open>
<summary><b>🇨🇳 中文</b></summary>

## 项目简介

OpenClaw Desktop 是一个仿照 OpenAI Codex 桌面版交互体验的桌面可视化应用，为 [OpenClaw AI](https://github.com/openclaw) 助手平台提供快速、简洁的三栏式桌面交互界面。

### 特性

- **三栏式布局** — 左侧会话列表 | 中央聊天区 | 右侧上下文面板，面板可拖拽调整大小
- **流式对话** — 实时 token 逐字渲染，支持多轮对话上下文
- **会话管理** — 新建、重命名、删除、搜索过滤，基于 JSONL 的轻量存储
- **Markdown 渲染** — 代码语法高亮、表格、列表，支持工具调用卡片展开/折叠
- **命令面板** — `/` 命令菜单、`@` 文件选择、`$` 技能选择
- **暗/亮主题** — 一键切换，跟随系统
- **WebSocket 实时通信** — 自动重连、心跳保活、网关状态监控
- **快捷键** — `Ctrl+B` 侧栏、`Ctrl+N` 新建会话、`Ctrl+\` 右侧面板

### 技术栈

| 技术 | 用途 |
|------|------|
| Electron 33 | 桌面框架 |
| React 18 + TypeScript 5.7 | UI 渲染 |
| Vite 6 | 构建工具 |
| Tailwind CSS 3.4 | 样式 |
| Zustand 5 | 状态管理 |
| react-virtuoso | 虚拟滚动 |
| react-markdown + remark-gfm | Markdown 渲染 |
| lucide-react | 图标 |

### 快速开始

```bash
# 克隆仓库
git clone https://github.com/Car-Ox/openclaw-desktop.git
cd openclaw-desktop

# 安装依赖
npm install

# 开发模式启动 (bash 环境)
npm run dev:bash

# 生产构建
npm run build

# 打包 Windows 安装包
npm run package
```

> **注意**: 如果设置了 `ELECTRON_RUN_AS_NODE=1` 环境变量，需要先清除：`unset ELECTRON_RUN_AS_NODE && npm run dev`

### 前置条件

- Node.js 18+
- [OpenClaw CLI](https://github.com/openclaw) 已安装并可用
- OpenClaw 网关运行在 `127.0.0.1:18789`

### 项目结构

```
openclaw-desktop/
├── src/
│   ├── main/          # Electron 主进程 (IPC, CLI, WebSocket)
│   ├── preload/       # contextBridge API
│   ├── renderer/      # React 渲染进程
│   │   ├── components/
│   │   │   ├── layout/    # TitleBar, StatusBar, AppShell
│   │   │   ├── sidebar/   # LeftSidebar, SessionList, SkillsPanel
│   │   │   ├── chat/      # MessageStream, MessageBubble, ToolCallCard
│   │   │   ├── composer/  # Composer, SlashCommandMenu, FilePicker
│   │   │   ├── details/   # RightPanel, ContextTab, SessionTab
│   │   │   └── shared/    # MarkdownRenderer, ResizablePanel
│   │   ├── stores/    # Zustand (config, gateway, session, workspace, ui)
│   │   ├── types/     # TypeScript 类型定义
│   │   └── utils/     # format, constants, gateway-renderer-client
│   └── shared/        # IPC 通道常量
├── resources/         # 应用图标
├── improve.md         # 审计计划 & 整改清单
├── package.json
└── electron-builder.yml
```

### 改进计划

详见 [improve.md](improve.md) — 包含 8 个模块、40 个问题的完整整改清单，按优先级排列，每项附确认栏。

</details>

<details>
<summary><b>🇬🇧 English</b></summary>

## Overview

OpenClaw Desktop is a fast, minimalist desktop UI for the [OpenClaw AI](https://github.com/openclaw) assistant platform, modeled after the OpenAI Codex desktop experience. It features a three-column layout with session browsing, streaming chat, and file management.

### Features

- **Three-Column Layout** — Left sidebar (sessions) | Center (chat) | Right panel (context), with draggable resizers
- **Streaming Chat** — Real-time token-by-token rendering with multi-turn conversation support
- **Session Management** — Create, rename, delete, search & filter, JSONL-based lightweight storage
- **Markdown Rendering** — Code syntax highlighting, tables, lists, collapsible tool-call cards
- **Command Palette** — `/` commands, `@` file picker, `$` skill picker
- **Dark/Light Theme** — One-click toggle, follows system preference
- **WebSocket Communication** — Auto-reconnect, heartbeat, gateway status monitoring
- **Keyboard Shortcuts** — `Ctrl+B` sidebar, `Ctrl+N` new session, `Ctrl+\` right panel

### Tech Stack

| Technology | Purpose |
|------------|---------|
| Electron 33 | Desktop framework |
| React 18 + TypeScript 5.7 | UI rendering |
| Vite 6 | Build tooling |
| Tailwind CSS 3.4 | Styling |
| Zustand 5 | State management |
| react-virtuoso | Virtual scrolling |
| react-markdown + remark-gfm | Markdown rendering |
| lucide-react | Icons |

### Quick Start

```bash
# Clone the repository
git clone https://github.com/Car-Ox/openclaw-desktop.git
cd openclaw-desktop

# Install dependencies
npm install

# Start development mode (bash)
npm run dev:bash

# Production build
npm run build

# Package Windows installer
npm run package
```

> **Note**: If `ELECTRON_RUN_AS_NODE=1` is set, clear it first: `unset ELECTRON_RUN_AS_NODE && npm run dev`

### Prerequisites

- Node.js 18+
- [OpenClaw CLI](https://github.com/openclaw) installed and available
- OpenClaw gateway running at `127.0.0.1:18789`

### Project Structure

```
openclaw-desktop/
├── src/
│   ├── main/          # Electron main process (IPC, CLI, WebSocket)
│   ├── preload/       # contextBridge API
│   ├── renderer/      # React renderer process
│   │   ├── components/
│   │   │   ├── layout/    # TitleBar, StatusBar, AppShell
│   │   │   ├── sidebar/   # LeftSidebar, SessionList, SkillsPanel
│   │   │   ├── chat/      # MessageStream, MessageBubble, ToolCallCard
│   │   │   ├── composer/  # Composer, SlashCommandMenu, FilePicker
│   │   │   ├── details/   # RightPanel, ContextTab, SessionTab
│   │   │   └── shared/    # MarkdownRenderer, ResizablePanel
│   │   ├── stores/    # Zustand stores (config, gateway, session, workspace, ui)
│   │   ├── types/     # TypeScript type definitions
│   │   └── utils/     # format, constants, gateway-renderer-client
│   └── shared/        # IPC channel constants
├── resources/         # App icons
├── improve.md         # Audit plan & improvement checklist
├── package.json
└── electron-builder.yml
```

### Improvement Plan

See [improve.md](improve.md) — a comprehensive 8-module, 40-item improvement checklist ordered by priority, each with a confirmation checkbox.

</details>

---

## License

MIT © 2026 OpenClaw Desktop
