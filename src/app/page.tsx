import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookMarked,
  BookOpen,
  Clock,
  FileText,
  Layers,
  Link2,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { getGardenData } from "@/lib/heptabase/fetch";
import { formatDate, formatMonthDay, formatRelativeTime } from "@/lib/date";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";

export const revalidate = 60;

export default async function HomePage() {
  const garden = await getGardenData();
  const recentCards = garden.cards.slice(0, 6);
  const recentEvents = garden.timeline.slice(0, 5);

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Hero */}
      <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>
              已从 Heptabase 公开白板自动同步 ·{" "}
              {garden.stats.lastUpdated
                ? `最近更新于 ${formatRelativeTime(garden.stats.lastUpdated)}`
                : "实时在线"}
            </span>
          </div>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
            {siteConfig.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            {siteConfig.author.bio} 这里融合了
            <span className="font-medium text-zinc-900 dark:text-zinc-200">
              博客的清晰阅读体验
            </span>
            与
            <span className="font-medium text-zinc-900 dark:text-zinc-200">
              数字花园的双向链接漫游
            </span>
            ，记录持续生长的想法与笔记。
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5 md:pb-1">
          <Link
            href="/notes"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 dark:bg-zinc-100 dark:text-zinc-950"
          >
            <BookOpen className="h-4 w-4" />
            <span>浏览全部文章</span>
          </Link>
          <Link
            href="/garden"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600"
          >
            <Layers className="h-4 w-4" />
            <span>堆叠卡片漫游</span>
          </Link>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "公开卡片", value: garden.stats.totalCards, suffix: "篇" },
          {
            label: "累计字数",
            value: garden.stats.totalWords.toLocaleString(),
            suffix: "字",
          },
          { label: "双向链接", value: garden.stats.totalLinks, suffix: "条" },
          { label: "活跃天数", value: garden.stats.activeDays, suffix: "天" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-zinc-200/80 bg-zinc-50/40 px-4 py-3.5 dark:border-zinc-800/80 dark:bg-zinc-900/30"
          >
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {stat.label}
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="font-mono text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {stat.value}
              </span>
              <span className="text-xs text-zinc-400">{stat.suffix}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Featured Series strip (auto-shown when whiteboards/sections exist) */}
      {garden.series.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              <BookMarked className="h-4 w-4 text-zinc-400" />
              <span>垂类专栏</span>
            </h2>
            <Link
              href="/series"
              className="inline-flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              <span>全部 {garden.series.length} 个专栏</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {garden.series.slice(0, 3).map((s) => (
              <Link
                key={s.id}
                href={`/series/${s.id}`}
                className="group rounded-2xl border border-zinc-200/80 bg-white p-4 transition-colors hover:border-zinc-400 dark:border-zinc-800/80 dark:bg-zinc-950 dark:hover:border-zinc-600"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-zinc-950 group-hover:underline dark:text-zinc-50">
                    {s.title}
                  </h3>
                  <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                    {s.cardIds.length} 篇
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {s.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Main Content Grid: Recent Notes + Sidebar (Timeline & Heatmap) */}
      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        {/* Recent Notes (Blog style) */}
        <section className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              <FileText className="h-4 w-4 text-zinc-400" />
              <span>最近更新</span>
            </h2>
            <Link
              href="/notes"
              className="inline-flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              <span>全部 {garden.cards.length} 篇</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-zinc-200/80 rounded-2xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800/80 dark:bg-zinc-950">
            {recentCards.map((card) => (
              <Link
                key={card.id}
                href={`/notes/${card.id}`}
                className="group block p-4 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-zinc-950 group-hover:underline dark:text-zinc-50">
                    {card.title}
                  </h3>
                  <time className="shrink-0 font-mono text-xs text-zinc-400">
                    {formatDate(card.lastEditedTime)}
                  </time>
                </div>
                {card.excerpt && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {card.excerpt}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-3 font-mono text-[11px] text-zinc-400">
                  <span>{card.wordCount} 字</span>
                  {card.backlinks.length > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Link2 className="h-3 w-3" />
                      {card.backlinks.length} 反链
                    </span>
                  )}
                  {card.section && (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                      {card.section.title}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Right Column: Mini Timeline + Mini Heatmap */}
        <aside className="space-y-8 lg:col-span-5">
          {/* Mini Timeline */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                <Clock className="h-4 w-4 text-zinc-400" />
                <span>更新时间线</span>
              </h2>
              <Link
                href="/timeline"
                className="inline-flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                <span>完整时间线</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800/80 dark:bg-zinc-950">
              <ol className="relative ml-1.5 space-y-3.5 border-l border-zinc-200 pl-4 dark:border-zinc-800">
                {recentEvents.map((ev) => (
                  <li key={ev.id} className="relative">
                    <span
                      className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${
                        ev.type === "created"
                          ? "bg-emerald-500"
                          : "bg-blue-500"
                      }`}
                    />
                    <Link
                      href={`/notes/${ev.cardId}`}
                      className="group flex items-baseline justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-medium text-zinc-800 group-hover:underline dark:text-zinc-200">
                        <span className="mr-1.5 text-zinc-400">
                          {ev.type === "created" ? "新建" : "更新"}
                        </span>
                        {ev.cardTitle}
                      </span>
                      <time className="shrink-0 font-mono text-[11px] text-zinc-400">
                        {formatMonthDay(ev.timestamp)}
                      </time>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Mini Activity Heatmap */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                <Activity className="h-4 w-4 text-zinc-400" />
                <span>活跃热力图</span>
              </h2>
              <Link
                href="/activity"
                className="inline-flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                <span>查看年度详情</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800/80 dark:bg-zinc-950">
              <ActivityHeatmap heatmap={garden.heatmap} compact />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
