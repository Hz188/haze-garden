import React from "react";
import type { Metadata } from "next";
import { getGardenData } from "@/lib/heptabase/fetch";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "活跃热力图",
  description: "可视化展示 Heptabase 数字花园的每日创作与更新活跃度。",
};

export default async function ActivityPage() {
  const garden = await getGardenData();

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          活跃热力图
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          累计活跃 {garden.stats.activeDays} 天 · 点击任意日期方块可查看当天的卡片创建与更新记录。
        </p>
      </header>

      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800/80 dark:bg-zinc-950">
        <ActivityHeatmap heatmap={garden.heatmap} />
      </div>
    </main>
  );
}
