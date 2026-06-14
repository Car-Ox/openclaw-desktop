# OpenClaw Desktop — 代码审查、黑屏修复与代码优化

## Context

OpenClaw Desktop 项目已通过 M1-M20 全部模块完成开发，构建可正常通过（`npm run build` 成功），但存在**交互页面黑屏**问题以及多个功能性 Bug。用户要求：

1. 审查全部代码，找出错误与不合理之处
2. 定位黑屏根因并修复
3. 在开始前选定要使用的 plugins 和 skills

经过 3 个 Explore Agent 全面扫描（项目结构/主进程/渲染进程），共发现 **25 个问题**，按严重程度分级。

---

## 黑屏根因分析（3 个候选）

### 根因 #1（最可能）：`FeishuIcon` 导入崩溃 → React 树卸载

- **文件**: [SessionItem.tsx](src/renderer/components/sidebar/SessionItem.tsx#L5)
- `FeishuIcon` 在 `lucide-react` v0.468.0 中**不存在**
- `SessionItem` → `SessionList` → `LeftSidebar` → `App` 渲染链中，此导入失败导致整个 React 组件树无法挂载
- 无 ErrorBoundary 兜底 → 白屏/黑屏

### 根因 #2：`ELECTRON_RUN_AS_NODE` 环境变量

- 已知问题（CLAUDE.md M10 记录），但代码中无主动检测
- 若被设置，Electron 以 Node 模式启动，BrowserWindow 创建失败或渲染进程无法加载
- 用户直接运行 `npm run dev`（非 `dev:bash`）时触发

### 根因 #3：Preload 脚本路径可能解析错误

- [index.ts:17](src/main/index.ts#L17): `join(__dirname, '../preload/index.js')`
- 开发模式下 electron-vite 的 `__dirname` 可能指向 `src/main/` 而非 `dist/main/`
- Preload 加载失败 → `contextBridge` 未执行 → `window.openclaw` undefined → 渲染进程崩溃

---

## 发现的全部问题清单（25 项）

### 🔴 严重 (5) — 直接导致黑屏或崩溃

| # | 文件 | 行 | 描述 |
|---|------|-----|------|
| C1 | [SessionItem.tsx](src/renderer/components/sidebar/SessionItem.tsx#L5) | 5 | `FeishuIcon` 不存在于 lucide-react，导入失败导致 React 树崩溃 |
| C2 | [index.tsx](src/renderer/index.tsx) | 全局 | 无 React ErrorBoundary，任何渲染错误 → 白屏 |
| C3 | [index.ts](src/main/index.ts) | 全局 | 未检测 `ELECTRON_RUN_AS_NODE`，可能导致 Electron 以 Node 模式启动 |
| C4 | [index.ts](src/main/index.ts#L17) | 17 | Preload 路径 `../preload/index.js` 在 dev 模式下可能解析错误 |
| C5 | [ipc-handlers.ts](src/main/ipc-handlers.ts#L77-93) | 81-91 | GATEWAY_CONNECT 每次调用都注册新监听器不清理，重连时倍增 |

### 🟠 高 (6) — 功能性 Bug

| # | 文件 | 行 | 描述 |
|---|------|-----|------|
| H1 | [ResizablePanel.tsx](src/renderer/components/shared/ResizablePanel.tsx) + [App.tsx](src/renderer/App.tsx#L85) | 25-28, 85 | handleMouseDown 从未绑定到 DOM；ResizeHandle 传入 `() => {}`，面板完全不可拖拽 |
| H2 | [SessionTab.tsx](src/renderer/components/details/SessionTab.tsx#L31) | 31 | `msg.toolCall`（不存在）→ 应改为 `msg.toolCalls?.length \|\| 0` |
| H3 | [filesystem.ts](src/main/filesystem.ts#L419-423) | 419-423 | `readWorkspaceFile` 路径遍历检测区分大小写，Windows 上可绕过 |
| H4 | [cli-bridge.ts](src/main/cli-bridge.ts#L13) | 13 | `shell: true` 存在命令注入风险 |
| H5 | [index.ts](src/main/index.ts) | 全局 | 缺少 renderer crash/unresponsive 处理，渲染崩溃无法恢复 |
| H6 | [index.ts](src/main/index.ts) | 全局 | 缺少 maximize/unmaximize 事件转发，标题栏按钮状态不同步 |

### 🟡 中 (7) — 状态/类型/UI 问题

| # | 文件 | 行 | 描述 |
|---|------|-----|------|
| M1 | [ChatHeader.tsx](src/renderer/components/chat/ChatHeader.tsx#L62) | 62 | 父 div 缺少 `group` 类，铅笔图标 `group-hover:opacity-100` 永远不显示 |
| M2 | [config-store.ts](src/renderer/stores/config-store.ts#L48) | 48 | `config.agents?.defaults?.models` 在类型定义中不存在（类型定义是 `model` 单数） |
| M3 | [session-store.ts](src/renderer/stores/session-store.ts#L56) | 56 | `loadMessages` 在 try 前设置 `activeSessionId`，失败时未回滚 |
| M4 | [ContextTab.tsx](src/renderer/components/details/ContextTab.tsx#L25) | 25 | `getPaths()` 在循环内调用，应提至循环外 |
| M5 | [index.ts](src/main/index.ts) | 全局 | 缺少 `will-navigate` 导航防护 |
| M6 | [filesystem.ts](src/main/filesystem.ts#L6-10) | 6-10 | HOME/USERPROFILE 均为空时路径变为相对 CWD |
| M7 | [index.html](index.html#L7) | 7 | 生产环境无 CSP，XSS 风险 |

### 🟢 低 (7) — 代码质量

| # | 文件 | 行 | 描述 |
|---|------|-----|------|
| L1 | [SessionItem.tsx](src/renderer/components/sidebar/SessionItem.tsx#L49) | 49 | setTimeout 未在组件卸载时清理 |
| L2 | [filesystem.ts](src/main/filesystem.ts#L338) | 338 | `deleteSession` 动态 import `rm`，应改为静态导入 |
| L3 | [filesystem.ts](src/main/filesystem.ts#L281-319) | 281-318 | `createSession` 无文件锁，并发调用可能损坏 sessions.json |
| L4 | [electron-builder.yml](electron-builder.yml#L17) | 17 | App 图标注释掉了，未使用现有 icon.ico |
| L5 | [gateway-client.ts](src/main/gateway-client.ts) | 53-73 | 非 JSON 二进制消息被静默忽略 |
| L6 | [filesystem.ts](src/main/filesystem.ts) | 全部 | sessions.json 无原子写入保护（先写临时文件再 rename） |
| L7 | [format.ts](src/renderer/utils/format.ts) | 全部 | 硬编码 zh-CN locale |

---

## 选定插件与 Skills

### 项目使用的插件（已安装并验证可用）

| 插件 | 用途 | 状态 |
|------|------|------|
| `agent-skills@addy-agent-skills` | 全生命周期工程技能（spec→plan→build→review→ship） | ✅ 本次 /compact 后修复生效 |
| `feature-dev@claude-plugins-official` | 功能开发工作流 | ✅ 可用 |
| `superpowers@claude-plugins-official` | 调试、验证、脑暴等元技能 | ✅ 可用 |
| `code-review@claude-plugins-official` | 代码审查 | ✅ 可用 |
| `code-simplifier@claude-plugins-official` | 代码简化 | ✅ 可用 |
| `security-guidance@claude-plugins-official` | 安全审查 | ✅ 可用 |
| `commit-commands@claude-plugins-official` | Git 提交规范 | ✅ 可用 |
| `github@claude-plugins-official` | GitHub 操作 | ✅ 可用 |

### 各阶段技能分配

| 阶段 | 技能 | 调用方式 |
|------|------|----------|
| Phase 1 - 黑屏修复 | `agent-skills:debugging-and-error-recovery` | `/debugging-and-error-recovery` |
| Phase 1 - 验证 | `superpowers:systematic-debugging` | Skill 工具 |
| Phase 2 - UI 修复 | `agent-skills:frontend-ui-engineering` | Skill 工具 |
| Phase 3 - 安全加固 | `agent-skills:security-and-hardening` | `/security-and-hardening` |
| Phase 4 - 网关/状态 | `agent-skills:code-simplification` + `agent-skills:observability-and-instrumentation` | Skill 工具 |
| Phase 5 - 清理 | `agent-skills:code-simplification` + `agent-skills:performance-optimization` | `/code-simplify` + `/webperf` |
| 全阶段 | `superpowers:verification-before-completion` | Skill 工具 |
| 最终审查 | `agent-skills:code-review-and-quality` | `/review` |

---

## 实施计划

### Phase 1: 黑屏修复（优先级最高）

**目标**: 让应用能正常渲染

| 步骤 | 操作 | 文件 |
|------|------|------|
| 1.1 | 删除 `FeishuIcon` 导入 | [SessionItem.tsx:5](src/renderer/components/sidebar/SessionItem.tsx#L5) |
| 1.2 | 新建 ErrorBoundary 组件，包裹 `<App />` | 新建 [ErrorBoundary.tsx](src/renderer/components/shared/ErrorBoundary.tsx)，改 [index.tsx](src/renderer/index.tsx) |
| 1.3 | 在 `createWindow()` 前检测并清除 `ELECTRON_RUN_AS_NODE` | [index.ts](src/main/index.ts) |
| 1.4 | 验证 preload 路径并添加日志 | [index.ts:17](src/main/index.ts#L17) |
| 1.5 | 添加 renderer crash/unresponsive 处理 | [index.ts](src/main/index.ts) |

**验证**: `npm run typecheck` 通过 → `npm run dev:bash` 启动 → 三栏布局正常渲染

---

### Phase 2: 功能性 Bug 修复

**目标**: 修复可直接观察到的交互问题

| 步骤 | 操作 | 文件 |
|------|------|------|
| 2.1 | 重构 ResizablePanel（内嵌 ResizeHandle 或共享 hook） | [ResizablePanel.tsx](src/renderer/components/shared/ResizablePanel.tsx), [App.tsx](src/renderer/App.tsx) |
| 2.2 | 修复 `msg.toolCall` → `msg.toolCalls?.length` | [SessionTab.tsx:31](src/renderer/components/details/SessionTab.tsx#L31) |
| 2.3 | 父 div 添加 `group` 类 | [ChatHeader.tsx:62](src/renderer/components/chat/ChatHeader.tsx#L62) |
| 2.4 | setTimeout 清理 | [SessionItem.tsx:49](src/renderer/components/sidebar/SessionItem.tsx#L49) |

**验证**: 拖拽面板 → 工具调用计数正确 → 铅笔图标 hover 可见

---

### Phase 3: 安全加固

**目标**: 修复安全漏洞

| 步骤 | 操作 | 文件 |
|------|------|------|
| 3.1 | 路径遍历：`toLowerCase()` + `path.resolve()` 后再比较 | [filesystem.ts:419-423](src/main/filesystem.ts#L419-423) |
| 3.2 | 移除 `shell: true` | [cli-bridge.ts:13](src/main/cli-bridge.ts#L13) |
| 3.3 | 生产环境添加 CSP meta 标签 | [index.html](index.html) |

**验证**: 混合大小写路径测试 → CLI 命令正常执行 → 外部资源被 CSP 拦截

---

### Phase 4: 网关与状态管理修复

**目标**: 修复内存泄漏和状态不一致

| 步骤 | 操作 | 文件 |
|------|------|------|
| 4.1 | GATEWAY_CONNECT 注册前清理旧监听器 | [ipc-handlers.ts:77-93](src/main/ipc-handlers.ts#L77-93) |
| 4.2 | 转发 maximize/unmaximize 事件到渲染进程 | [index.ts](src/main/index.ts), [TitleBar.tsx](src/renderer/components/layout/TitleBar.tsx) |
| 4.3 | `loadMessages` 在 try 成功后设置 `activeSessionId` | [session-store.ts:56](src/renderer/stores/session-store.ts#L56) |
| 4.4 | 修复类型定义 `agents.defaults.models` | [types/index.ts](src/renderer/types/index.ts) |

**验证**: 多次重连无内存增长 → 最大化按钮状态同步 → 加载失败时不残留错误会话 ID

---

### Phase 5: 代码质量清理

**目标**: 提升代码健壮性和可维护性

| 步骤 | 操作 | 文件 |
|------|------|------|
| 5.1 | `getPaths()` 提至循环外 | [ContextTab.tsx:25](src/renderer/components/details/ContextTab.tsx#L25) |
| 5.2 | `rm` 改为静态 import | [filesystem.ts:1,338](src/main/filesystem.ts) |
| 5.3 | 取消注释 `icon: resources/icon.ico` | [electron-builder.yml:17](electron-builder.yml#L17) |
| 5.4 | HOME 路径用 `app.getPath('home')` | [filesystem.ts:6](src/main/filesystem.ts#L6) |
| 5.5 | `createSession` 添加内存锁 | [filesystem.ts:281-318](src/main/filesystem.ts#L281-318) |
| 5.6 | 添加 `will-navigate` 导航防护 | [index.ts](src/main/index.ts) |

**验证**: `npm run typecheck && npm run build` 零错误 → 应用功能正常

---

## 验证方式

1. **Phase 1 后**: `npm run dev:bash` 启动，确认不再黑屏，三栏正确渲染
2. **Phase 2 后**: 手动拖拽面板宽度、查看工具调用计数、hover 铅笔图标
3. **Phase 3 后**: 安全测试用例（路径遍历、命令注入、CSP）
4. **Phase 4 后**: 多次重连网关、最大化/还原窗口、切换会话
5. **Phase 5 后**: `npm run typecheck && npm run build && npm run package` 全部通过
6. **最终**: 跑 M20 中 8 个集成测试场景
