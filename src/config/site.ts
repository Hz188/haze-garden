export const siteConfig = {
  title: "Navigating Through the Haze",
  shortTitle: "Haze",
  tagline: "在不确定的迷雾中探索方向 · 博客与数字花园",
  description:
    "由 Heptabase 公开白板自动同步驱动的个人博客与数字花园，记录思考、笔记与持续演进的知识脉络。",
  author: {
    name: "Haze",
    bio: "在不确定的迷雾中探索方向——求知、努力、自驱。",
    github: "https://github.com/Hz188",
    twitter: "https://twitter.com/Hzz188",
    email: "haze188@qq.com",
  },
  // 支持新版实时公开白板 UUID（/p/whiteboard/<UUID>）或旧版静态分享 secret（/w/<secret>）
  whiteboardId:
    process.env.HEPTABASE_WHITEBOARD_ID ||
    "1c52601b-2b2d-4266-b018-fc18753e5032",
  // ISR 自动同步间隔（秒），默认 60 秒（1 分钟准实时同步）
  revalidateSeconds: Number(process.env.REVALIDATE_SECONDS || 60),
  // 站点 URL，用于 SEO / RSS
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  // 特殊卡片 ID（用于快捷入口，若白板中不存在会自动降级）
  specialCards: {
    about: "8ea72150-16f3-4170-a59b-a5397de651ee",
    links: "dbdf9372-708a-4ba5-8c9c-8c58d68a0c2b",
  },
} as const;
