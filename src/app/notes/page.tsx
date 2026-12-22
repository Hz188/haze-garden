import React from "react";
import type { Metadata } from "next";
import { getGardenData } from "@/lib/heptabase/fetch";
import {
  DirectoryCardItem,
  NotesDirectory,
} from "@/components/NotesDirectory";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "文章与笔记",
  description: "浏览全部从 Heptabase 公开白板同步的文章与思考卡片。",
};

export default async function NotesPage() {
  const garden = await getGardenData();

  const items: DirectoryCardItem[] = garden.cards.map((c) => ({
    id: c.id,
    title: c.title,
    excerpt: c.excerpt,
    createdTime: c.createdTime,
    lastEditedTime: c.lastEditedTime,
    wordCount: c.wordCount,
    readingMinutes: c.readingMinutes,
    backlinkCount: c.backlinks.length,
    section: c.section,
    whiteboardName: c.whiteboardName,
  }));

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          文章与笔记
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          共 {garden.cards.length} 篇公开卡片，支持按白板分区（Section）、子白板空间、更新时间或反向链接数筛选排序。
        </p>
      </header>

      <NotesDirectory
        cards={items}
        sections={garden.sections}
        domains={garden.domains}
      />
    </main>
  );
}
