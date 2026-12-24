# LinkVault · 链接资源库

一个**纯静态、零后端、数据自持**的链接收藏站。用于集中管理图片链接与文件链接及其元信息（分类、标签、尺寸、体积、备注等），视觉上更像个人收藏站 / 画廊，而不是后台管理系统。

所有数据保存在你自己的 GitHub Gist（一个 JSON 文件），本机优先、离线可用；无需自建服务器，构建产物可直接托管到 GitHub Pages。

> 项目状态：**已完成开发**（v1.0）。本文档基于当前源码（`src/`）、需求文档（`requirement.md`）与部署工作流（`.github/workflows/deploy.yml`）整理。

---

## 目录

- [1. 项目概述](#1-项目概述)
- [2. 功能特性](#2-功能特性)
- [3. 技术栈与架构说明](#3-技术栈与架构说明)
- [4. 环境要求](#4-环境要求)
- [5. 安装与启动](#5-安装与启动)
- [6. 配置说明](#6-配置说明)
- [7. 使用说明](#7-使用说明)
- [8. 部署说明](#8-部署说明)
- [9. 测试与验证](#9-测试与验证)
- [10. 常见问题与排查](#10-常见问题与排查)
- [11. 贡献与维护说明](#11-贡献与维护说明)
- [12. 许可证与联系方式](#12-许可证与联系方式)

---

## 1. 项目概述

### 1.1 项目名称与定位

- **名称**：LinkVault（界面显示为「链接库」）
- **定位**：轻量、纯静态、本地优先的「图片 + 文件链接」收藏与编目工具

### 1.2 核心功能

- **图片卡片化管理**：分类浏览、增删改、一键复制链接、灯箱大图预览。
- **文件链接分类预览**：按文件类型自动分流「新窗口打开」或「站内弹窗预览」（代码高亮、Markdown 渲染、JSON 折叠、CSV 表格、音视频播放等）。
- **全局搜索**：跨图片 / 文件搜索，支持标签、URL、名称等字段，命令面板风格下拉结果。
- **数据自持**：所有数据存为单个 JSON（`linkvault.json`），通过 GitHub Gist 同步，用户完全掌控数据；支持本地导入 / 导出备份。
- **辅助能力**：失效链接检测、重复链接检测、二维码、批量操作、拖拽排序、多 Vault、中英文切换、深色主题等。

### 1.3 适用场景与目标用户

- 拥有自己的图床 / CDN / GitHub 仓库资源，需要统一编目与检索的个人开发者、设计师、内容创作者。
- 需要「找图 → 复制链接 → 贴到文档」「查文档 → 站内预览 Markdown / 代码」「换设备恢复数据」等场景的用户。
- 愿意自行申请一个 GitHub Personal Access Token（仅 `gist` 读写权限），接受「数据放在自己的 Gist 里」。

### 1.4 项目当前状态

已完成开发，具备可用的完整功能闭环，并通过 GitHub Actions 自动构建、测试并发布到 GitHub Pages。

---

## 2. 功能特性

### 2.1 图片管理

- **卡片展示**：缩略图（懒加载、加载失败占位）+ 名称 + 元信息（格式 · 宽高 · 体积）+ 标签；hover 显示操作按钮。
- **新增 / 编辑 / 删除**：URL 必填，粘贴后自动解析格式、探测尺寸与体积（跨域失败时静默降级）；删除带 3 秒「撤销」Toast。
- **灯箱大图预览**：全屏浮层，支持键盘 `←/→` 切换、`Esc` 关闭、`C` 复制链接，右侧元信息面板。
- **分类管理**：自定义图片分类，支持新增、改名、换色、换图标、排序、删除（非空分类可转移或一并删除）。
- **批量操作**：多选后移动分类、添加标签、收藏、批量删除。
- **排序与视图**：最新添加 / 最近修改 / 名称 A→Z / 手动（拖拽）/ 常用优先；网格视图 / 时间轴视图。
- **复制能力**：复制链接、复制 Markdown `![](url)`、复制 HTML `<img>`。

### 2.2 文件管理

- **紧凑卡片 / 列表**：左侧类型徽标（按分类着色）+ 名称 + URL + 元信息 + 主操作按钮。
- **按类型自动分流**：
  - 站内弹窗预览：`js` / `css` / `txt`（代码高亮）、`md`（Markdown 渲染 + 目录 + 源码/渲染切换）、`json`（树形折叠 / 美化 / 压缩）、`csv`（表格预览）、`video` / `audio`（站内播放）。
  - 新窗口打开：`html` / `pdf`（外链统一带 `rel="noopener noreferrer"`）。
- **打开方式覆盖**：每条文件可单独设置 `openMode`（站内预览 / 新窗口打开）。
- **分类推断**：粘贴 URL 后按扩展名自动匹配分类（`.md` → md、`.mp4` → video 等）。
- **GitHub 链接转换**：识别 `github.com/.../blob/...`，一键转为 `raw.githubusercontent.com` 直链以启用预览。
- **内容拉取降级**：`fetch` 受 CORS 限制，失败时给出友好提示并提供「新窗口打开 / 复制链接 / 重试」。

### 2.3 全局搜索

- 顶部搜索框（快捷键 `Ctrl/⌘+K` 或 `/` 聚焦），跨图片与文件搜索。
- 匹配 `name`、`url`、`category`、`tags`、`note`、`format`；支持多关键词、`#tag` 标签搜索。
- 命令面板风格下拉结果，键盘 `↑/↓` 选择、`Enter` 打开、`Esc` 关闭；支持命令模式（输入 `>` 触发「新建图片 / 新建文件 / 打开设置 / 立即同步」等）。

### 2.4 同步与数据持久化

- **本地优先**：所有编辑先写 `localStorage`，标记 `dirty`；断网可继续编辑，恢复后同步。
- **手动同步（默认）+ 可选自动同步**：三方比对（本地 dirty / 远端 updatedAt / 上次同步快照）决定 push / pull / 冲突 / 无需操作。
- **冲突处理**：本地与云端均有修改时弹出冲突对话框，选择「以本机为准」或「以云端为准」。
- **历史版本**：利用 Gist 自带 revision，支持查看并恢复到历史版本。
- **多 Vault**：可创建多个 Vault，各自独立的数据分片与 Gist 连接。
- **导入 / 导出**：下载 `linkvault-YYYYMMDD.json` 备份，或从本地 JSON 导入（合并 / 覆盖）。

### 2.5 其它

- **失效链接检测**：图片用 `<img>` 探测、文件用 `HEAD` 请求，批量巡检并列出失效 / 无法确认的条目。
- **重复链接检测**：识别重复 URL 分组，一键删除多余项。
- **二维码**：卡片 / 灯箱内生成二维码，便于手机扫码。
- **主题**：浅色 / 深色 / 跟随系统。
- **国际化**：中文 / 英文切换。
- **快捷键**：新建（`N`）、搜索（`/`）、切换 Tab（`G`），可在设置中自定义。
- **数据统计**：图片 / 文件数量、收藏数、总大小、分类分布。
- **剪贴板快捷添加**：页面任意位置粘贴 URL 快速新建，多条自动进入批量添加。

---

## 3. 技术栈与架构说明

### 3.1 技术栈

| 层 | 选型 | 版本 |
|---|---|---|
| 构建工具 | Vite | 7.3.8 |
| 框架 | React | 18.3.1 |
| 语言 | TypeScript（严格模式） | 5.9.3 |
| 样式 | Less | 4.9.1 |
| 状态管理 | Zustand | 5.1.1 |
| 路由 | react-router-dom（Hash 模式） | 6.30.6 |
| 图标 | lucide-react | 1.95.0 |
| 数据校验 | zod | 3.25.76 |
| Markdown | react-markdown + remark-gfm + rehype-sanitize | 10.1.0 |
| 代码高亮 | highlight.js | 11.13.0 |
| 二维码 | qrcode | 1.5.4 |
| 测试 | Vitest | 3.2.7 |

> 未引入重型 UI 组件库，视觉样式由手写 Less 设计令牌（`src/styles/`）实现，以保持「收藏站而非后台」的观感。

### 3.2 目录结构

```
linkvault/
├─ index.html                  # 入口 HTML（含 meta / theme-color / referrer 配置）
├─ vite.config.ts              # Vite 配置（base: './'，适配子路径与自定义域名）
├─ tsconfig.json               # TypeScript 严格模式配置
├─ package.json                # 依赖与脚本
├─ .github/workflows/deploy.yml# GitHub Pages 自动部署流水线
├─ public/                     # 静态资源（favicon 等）
└─ src/
   ├─ main.tsx                 # 应用入口（HashRouter + 全局样式）
   ├─ App.tsx                  # 根组件（布局、路由、全局弹窗、引导流程）
   ├─ pages/                   # 页面：ImagesPage / FilesPage
   ├─ components/
   │  ├─ layout/               # TopBar、CategoryChips、SyncIndicator
   │  ├─ image/                # ImageCard、ImageForm、Lightbox、CategoryManager 等
   │  ├─ file/                 # FileCard、FileForm、PreviewModal、renderers/
   │  ├─ search/               # GlobalSearch（命令面板）
   │  ├─ settings/             # SettingsDrawer、ConflictDialog、GistHistory、StatsPanel
   │  ├─ onboarding/           # OnboardingFlow（首次引导）
   │  └─ common/               # Modal、Toast、ConfirmDialog、ContextMenu、EmptyState、BatchBar、LinkChecker、DuplicateChecker、QrCodeModal、BackToTop 等
   ├─ store/                   # Zustand store：vaultStore、syncStore、uiStore、toastStore、visitStatsStore、shortcutsStore、colorCacheStore
   ├─ services/                # gist、storage、sync、settings、vaults、metadata、fetchFile、checkLink、colorExtract、diff、duplicates、recent、stats、visitStats、shortcuts
   ├─ models/                  # vault（Schema/类型/解析）、mutations、search
   ├─ hooks/                   # useInfiniteList
   ├─ i18n/                    # 中英文文案
   ├─ utils/                   # clipboard、format、id、github、highlight、markdown、csv、palette、timeline、categoryIcons
   ├─ styles/                  # global.less（设计令牌、全局样式）
   └─ vite-env.d.ts
```

### 3.3 核心模块关系与职责

```
┌─────────────────────────────────────────────────────────────┐
│                        UI 层（React 组件）                    │
│  pages → components（image / file / search / settings / ...）│
└──────────────────────────┬──────────────────────────────────┘
                           │ 读写状态、触发操作
┌──────────────────────────▼──────────────────────────────────┐
│                     Store 层（Zustand）                       │
│  vaultStore（数据）· syncStore（同步）· uiStore（弹窗/抽屉）   │
│  toastStore（提示）· shortcutsStore · visitStatsStore · ...  │
└───────┬──────────────────────────────┬──────────────────────┘
        │                              │
┌───────▼────────┐           ┌─────────▼──────────────────────┐
│  models/       │           │  services/                     │
│  vault.ts      │           │  gist.ts（Gist API 封装）        │
│  mutations.ts  │           │  sync.ts（三方比对/冲突决策）     │
│  search.ts     │           │  storage.ts（localStorage）      │
│  （Schema 校验、│           │  settings.ts（连接配置/快照）     │
│   不可变更新）   │           │  vaults.ts（多 Vault 索引）      │
└───────┬────────┘           │  metadata.ts（格式/尺寸探测）     │
        │                    │  fetchFile.ts（内容拉取降级）     │
        │                    │  checkLink / diff / duplicates … │
        │                    └─────────┬──────────────────────┘
        │                              │ HTTPS（fetch）
        │                    ┌─────────▼──────────────────────┐
        │                    │  GitHub Gist API（读写 JSON）    │
        └──────► localStorage（草稿 / 快照 / Token / 配置）     │
                              └────────────────────────────────┘
```

- **`models/`**：定义数据结构与 Zod Schema（`schemaVersion: 1`），负责校验、解析与不可变更新逻辑。
- **`services/`**：与外部环境交互（Gist API、localStorage、远端内容拉取、元数据探测），不依赖 React。
- **`store/`**：把 `services` 的能力接入 Zustand 状态，供 UI 层订阅。
- **`components/` + `pages/`**：纯 UI 与交互，通过 store 读写数据。

---

## 4. 环境要求

- **Node.js**：建议 **20.19+ 或 22.12+**（Vite 7 要求）。CI 使用 **Node 22**，本地建议保持一致。
- **npm**：建议使用 9+（项目含 `package-lock.json`，推荐用 `npm` 安装以保证依赖一致）。
- **浏览器**：Chrome / Edge / Firefox / Safari 最近 2 个主版本（不支持 IE）。
- **网络**：本地纯离线也可使用；同步与站内预览需要访问 `api.github.com` 与目标资源 URL。

> 项目无服务端、无数据库、无必需的环境变量。仅同步功能需要用户自行申请 GitHub Token（见 [配置说明](#6-配置说明)）。

---

## 5. 安装与启动

```bash
# 1. 安装依赖
npm ci          # 依据 lockfile 精确安装（CI 同款）；首次克隆推荐
# 或
npm install

# 2. 本地开发启动（Vite 开发服务器，热更新）
npm run dev

# 3. 类型检查 + 构建生产版本（输出到 dist/）
npm run build

# 4. 本地预览生产构建产物
npm run preview
```

- `npm run dev`：启动开发服务器（默认 `http://localhost:5173`）。
- `npm run build`：先执行 `tsc --noEmit` 做类型检查，再执行 `vite build`，产物输出到 `dist/`。
- `npm run preview`：在本地以接近生产的方式预览 `dist/`。

---

## 6. 配置说明

### 6.1 环境变量 / 配置项

**本项目无必需的环境变量、无密钥、无后端配置。** 构建产物为纯静态文件。

Vite 的 `base` 已设为 `'./'`（相对路径），同一份 `dist` 既可放在 `https://username.github.io/linkvault/` 子路径下，也可放在自定义域名根目录，无需按仓库名修改。

### 6.2 运行时配置（用户侧，存于浏览器）

这些配置**不是**代码仓库内的配置文件，而是在应用运行时由用户填写并保存在浏览器 `localStorage`：

| 配置 | 存储键 | 说明 |
|---|---|---|
| 连接配置 | `linkvault:config:v1` | `{ token, gistId, autoSync }`，即 GitHub Token 与 Gist ID |
| 数据草稿 | `linkvault:draft:v1`（及多 Vault 分片） | 当前工作数据 + `dirty` 标记 |
| 同步快照 | `linkvault:snapshot:v1`（及多 Vault 分片） | 上次同步的远端 `updatedAt` / revision |
| 多 Vault 索引 | `linkvault:vaults:v1` | Vault 列表与当前激活项 |
| 快捷键 | `linkvault:shortcuts:v1` | 自定义快捷键 |
| 已引导标记 | `linkvault:onboarded:v1` | 是否完成首次引导 |

**默认值**（见 `src/models/vault.ts` 的 `emptyVault`）：

- `settings.theme`：`auto`（跟随系统）
- `settings.lang`：`zh`（中文）
- `settings.autoSync`：`false`（手动同步）
- `settings.defaultImageCategory`：`uncategorized`（未分类）
- 内置文件分类：`html / js / css / json / txt / md / pdf / csv / video / audio`（10 类）

### 6.3 Token 注意事项

- 使用 GitHub **Fine-grained PAT**（细粒度令牌），权限仅勾选 **Gists: Read and write**。
- Token **仅保存在本机浏览器 `localStorage`**，绝不写入仓库、不写入数据 JSON、不上报。
- 提供「退出并清除 Token」能力；在公共电脑上请勿保存 Token。
- 数据文件默认命名 `linkvault.json`，Gist 描述为 `LinkVault Data`，创建为 Secret Gist（私有）。
- **Secret Gist 并非真正私密**：知道链接即可访问，请勿存放敏感信息。

---

## 7. 使用说明

### 7.1 首次使用

1. 打开站点，进入欢迎引导页。
2. 选择「配置同步」填写 GitHub Token（可绑定已有 Gist ID，或留空新建 Gist），或「跳过，先本地使用」。
3. 未配置 Token 时站点完全可用（本地模式），仅禁用同步并显示「未连接 Gist」。

### 7.2 常见操作流程

- **添加图片**：点击「添加图片」（或快捷键 `N` / 直接粘贴 URL），填写 URL → 自动解析格式尺寸 → 选分类 → 保存。
- **找图**：顶部搜索框输入关键词 → `Enter` 打开对应条目；或用分类胶囊 / 标签 / 收藏筛选。
- **复制链接**：卡片 hover 后点击「复制链接」，或右键选择复制 Markdown / HTML。
- **预览文件**：文件 Tab 点击 `md/js/css/txt/json/csv` 条目站内弹窗预览；`html/pdf` 新窗口打开；`video/audio` 站内播放。
- **同步**：顶部同步指示器显示状态，点击或在设置中「立即同步」；冲突时按提示选择保留本机或云端。
- **备份**：顶栏「导出」下载 JSON 备份；「导入」从本地 JSON 恢复。

### 7.3 页面 / 入口说明

- 路由（Hash 模式）：`#/images`（图片，默认）、`#/files`（文件），其它路径重定向到图片页。
- 顶部栏：Logo、全局搜索、图片 / 文件切换、Vault 切换（多 Vault 时）、同步状态、主题、设置、失效检测、重复检测、导出 / 导入。
- 设置抽屉：连接 Gist、同步、历史版本、多 Vault、数据统计、快捷键、语言、关于。

### 7.4 快捷键（默认）

| 按键 | 功能 |
|---|---|
| `Ctrl/⌘+K` 或 `/` | 聚焦全局搜索 |
| `N` | 新建条目 |
| `G` | 切换图片 / 文件 Tab |

可在设置中自定义；输入框聚焦时快捷键不响应。

---

## 8. 部署说明

### 8.1 自动化部署流程（`.github/workflows/deploy.yml`）

部署使用 GitHub Pages 官方 Actions 流水线，分为两个 Job：

1. **`build`**（`ubuntu-latest`）：
   - `actions/checkout@v4` 检出代码
   - `actions/setup-node@v4` 使用 **Node 22** + npm 缓存
   - `npm ci` 安装依赖
   - `npm test` 运行单元测试
   - `npm run build` 构建（含 `tsc --noEmit` 类型检查）
   - `actions/configure-pages@v5` + `actions/upload-pages-artifact@v3` 上传 `dist/`
2. **`deploy`**（依赖 `build` 成功）：
   - 使用 `actions/deploy-pages@v4` 发布到 GitHub Pages。

### 8.2 触发条件

- **push 到 `master` 分支**：自动触发。
- **手动触发**：`workflow_dispatch`，在 GitHub Actions 页面手动运行。

### 8.3 所需权限（Secrets）

- 流水线通过 OIDC（`id-token: write`）向 Pages 部署，**无需额外配置 Secrets**。
- Job 级权限：`build` 仅需 `contents: read`；`deploy` 需要 `pages: write` 与 `id-token: write`（已在工作流中声明）。
- 部署环境：`github-pages`，站点 URL 自动由 `actions/deploy-pages` 输出。

### 8.4 手动部署 / 发布注意事项

1. **启用 Pages**：在仓库 `Settings → Pages` 中，将 Source 设为 **GitHub Actions**。
2. **无需修改 `base`**：`vite.config.ts` 已设 `base: './'`，子路径与自定义域名均可用。
3. **测试失败会阻塞部署**：`build` Job 中先 `npm test` 再 `npm run build`，测试不通过则不会发布，请确保测试通过。
4. **本地构建预览**：部署前可先 `npm run build && npm run preview` 验证产物。
5. **静态产物**：`dist/` 为纯静态文件，无环境变量、无密钥，可托管到任意静态托管服务（GitHub Pages、Vercel、Netlify 等）。

---

## 9. 测试与验证

### 9.1 测试命令

```bash
npm test          # 等价于 vitest run，一次性运行全部单元测试
```

测试文件分布于 `src/**/*.test.ts`，覆盖以下模块：

- `models/`：mutations（增删改 / 排序 / 分类）、search（搜索匹配与排序）
- `services/`：diff（差异对比）、duplicates（重复检测）、metadata（格式 / 分类推断）、recent、stats、storage、sync（三方比对决策）、visitStats
- `utils/`：csv、format、github（blob→raw 转换）、id、markdown、timeline

### 9.2 验证运行是否正常

1. `npm run dev` 启动后浏览器打开开发地址，无控制台报错。
2. `npm run build` 无类型错误、成功产出 `dist/`。
3. `npm test` 全部通过。
4. 功能冒烟：新增图片 / 文件 → 刷新后数据仍在（localStorage 持久化）；配置 Token 后创建或绑定 Gist → 点击同步 → 换浏览器用同一 Token + Gist ID 可拉取数据。

---

## 10. 常见问题与排查

| 问题 | 可能原因 | 解决 |
|---|---|---|
| `npm ci` / `npm run build` 报 Node 版本错误 | Node 版本过低 | 升级到 Node 20.19+ 或 22.12+（推荐 22，与 CI 一致） |
| 站内预览提示「无法在站内读取该文件内容」 | 源站未开放 CORS | 点击「新窗口打开」；若是 GitHub 链接，用「转换为 raw 链接」 |
| 图片体积显示「—」 | 源站未开放 CORS，HEAD 请求失败 | 属正常降级，可在编辑面板手动填写或点「自动获取」 |
| 同步返回「Token 缺少 gist 权限」 | Token 未勾选 Gists 读写 | 重新申请 Fine-grained PAT，仅勾选 `Gists: Read and write` |
| 同步返回「请求过于频繁」 | 触发 GitHub 频率限制 | 稍后重试 |
| 同步冲突 | 本地与云端均有修改 | 在冲突对话框选择「以本机为准」或「以云端为准」 |
| 数据无法解析（顶部黄色横幅） | localStorage 中草稿损坏 | 点击「导出原始草稿」备份后重新导入修复 |
| GitHub Pages 部署失败 | 未开启 Pages 的 Actions 来源 | 仓库 `Settings → Pages` 选择 Source = GitHub Actions |
| 部署后页面空白 | 未用相对路径 / 路径不对 | 项目已设 `base: './'`；确认 Pages 已正确发布 `dist/` |
| 剪贴板粘贴无反应 | 浏览器未授权剪贴板读取 | 允许剪贴板权限；或改用「添加」按钮手动粘贴 |

---

## 11. 贡献与维护说明

### 11.1 代码规范

- TypeScript **严格模式**（`strict: true`），提交前确保 `npm run build`（含 `tsc --noEmit`）通过。
- 数据层与 UI 层分离：数据 Schema / 不可变更新放 `models/`，外部交互放 `services/`，状态接入放 `store/`。
- 文案统一从 `src/i18n/index.ts` 取用，新增文案需同步补中英文。
- 样式使用 `src/styles/global.less` 中的设计令牌，避免散落硬编码色值。

### 11.2 提交与协作建议

- 遵循常规的 feature 分支 + Pull Request 流程。
- 提交信息建议采用 `type: subject` 风格（如 `feat:` / `fix:` / `refactor:` / `docs:` / `test:`）。
- 涉及数据模型改动时，保持 `schemaVersion` 与向后兼容策略（未知字段保留、新字段可选给默认值）。
- 关键逻辑（冲突合并、校验、迁移、搜索）应有单元测试（Vitest）。

### 11.3 后续维护 / 扩展方向

- 需求文档第 7 节列出的 P1/P2 增强项（如标签体系、PWA、虚拟列表、书签导入、多 Vault 进阶等）可作为后续迭代参考。
- 数据模型已预留扩展位（`.passthrough()` 保留未知字段），新增字段建议可选，避免破坏旧版本兼容。

---

## 12. 许可证与联系方式

### 12.1 许可证

- 根据 `package.json`，项目当前使用 **ISC** 许可证。

### 12.2 作者 / 仓库

- 源码仓库：<https://github.com/donough-chen/linkvault>
- `package.json` 中 `author` 字段暂未填写，如需反馈问题或参与贡献，请通过仓库的 Issue / Pull Request 渠道联系。

---

*本文档依据项目实际源码与配置整理，未虚构不存在的功能、命令或配置；需求文档中标记为「规划阶段 / P1 / P2」而源码尚未实现的内容，均已按当前实现为准描述。*
