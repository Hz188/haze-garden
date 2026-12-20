import React from "react";
import type { Metadata } from "next";
import { getGardenData } from "@/lib/heptabase/fetch";
import { TimelineView } from "@/components/TimelineView";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "更新时间线",
  description: "按时间脉络追踪每一张卡片的新建与持续迭代记录。",
};

export default async function TimelinePage() {
  const garden = await getGardenData();

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          更新时间线
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          共记录 {garden.timeline.length} 次公开卡片的创建与迭代，见证知识库的持续生长。
        </p>
      </header>

      <TimelineView events={garden.timeline} />
    </main>
  );
}
