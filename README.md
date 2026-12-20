# Navigating Through the Haze — Heptabase Blog & Digital Garden

由 **Heptabase 公开白板** 自动同步驱动的个人博客与数字花园，基于 **Next.js (App Router) + TypeScript + Tailwind CSS** 从零独立开发。

## 核心特性

- **直连公开白板自动同步**：直接从 Heptabase 官方公开白板接口拉取数据，配合 Next.js ISR（默认每 10 分钟后台增量更新），无需第三方中转、无需手动提交 `data.json`。同时提供 `/api/revalidate` 按需即时刷新。
- **博客 × 数字花园双模式融合**：
  - **博客模式（`/notes`、`/notes/[id]`）**：清爽单栏阅读、自动目录大纲（TOC）、字数与阅读时长估算、白板 Section 自动映射为专题分类。
  - **堆叠漫游模式（`/garden`）**：类似 Andy Matuschak 的横向堆叠卡片体验，点击双链或反链在右侧展开新卡片。
- **更新时间线（`/timeline`）**：按年月时间轴追踪每张卡片的新建与持续更新动态，支持按类型和年份筛选。
- **活跃热力图（`/activity`）**：GitHub 风格贡献热力图，支持按年份切换，点击任意日期可查看当天新建/更新的卡片。
- **完整的富文本渲染**：原生 React AST 渲染器，支持代码语法高亮与一键复制、KaTeX 数学公式、折叠列表（Toggle）、表格、多样式叠加、图片灯箱放大、双链悬停预览。
- **现代体验**：`⌘K / Ctrl+K` 全站即时搜索、浅色/深色/跟随系统主题切换、RSS 订阅（`/feed.xml`）。

## 本地开发

```bash
npm install
npm run dev
```

访问 `http://localhost:3000`。

## 部署到 Vercel

1. 将本仓库推送到你自己的 GitHub 仓库。
2. 在 Vercel 中导入该仓库，按需配置 `.env.example` 中的环境变量（可选，默认已配置好你的公开白板 ID）。
3. 部署完成后即可自动定时同步；若想修改后立刻生效，请求 `POST /api/revalidate?secret=你的密钥` 即可。
