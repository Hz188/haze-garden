export const siteConfig = {
  title: "Navigate in Haze",
  shortTitle: "Haze",
  tagline: "在迷蒙中探索方向 · 博客与数字花园",
  description:
    "由 Heptabase 公开白板自动同步驱动的个人博客与数字花园，记录思考、笔记与持续演进的知识脉络。",
  author: {
    name: "Haze",
    bio: "在迷蒙中寻找方向——求知、努力、自驱。",
    github: "https://github.com/Hz188",
    twitter: "https://twitter.com/Hzz188",
    email: "haze188@qq.com",
  },
  // 可通过环境变量 HEPTABASE_WHITEBOARD_ID 覆盖
  whiteboardId:
    process.env.HEPTABASE_WHITEBOARD_ID ||
    "147e656f8ddeba8698eaa5caceb66836fceb945598e81c59cd8de750de350a8c",
  // ISR 自动同步间隔（秒），默认 10 分钟
  revalidateSeconds: Number(process.env.REVALIDATE_SECONDS || 600),
  // 站点 URL，用于 SEO / RSS
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  // 特殊卡片 ID（用于快捷入口，若白板中不存在会自动降级）
  specialCards: {
    about: "8ea72150-16f3-4170-a59b-a5397de651ee",
    links: "dbdf9372-708a-4ba5-8c9c-8c58d68a0c2b",
  },
} as const;
