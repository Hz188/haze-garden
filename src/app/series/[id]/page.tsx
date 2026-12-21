import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FolderKanban,
  Layers,
  LayoutGrid,
} from "lucide-react";
import { getGardenData } from "@/lib/heptabase/fetch";
import { formatDate } from "@/lib/date";

export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const garden = await getGardenData();
    return garden.series.map((s) => ({ id: s.id }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const garden = await getGardenData();
  const s = garden.seriesById[id];
  if (!s) return { title: "未找到专栏" };
  return {
    title: `${s.title} · 专栏`,
    description: s.description,
  };
}

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const garden = await getGardenData();
  const series = garden.seriesById[id];

  if (!series) {
    notFound();
  }

  const firstCardId = series.cardIds[0];
  const moduleCount = series.groups.filter((g) => g.title).length;

  let globalIndex = 0;

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <Link
          href="/series"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>返回全部专栏</span>
        </Link>
      </div>

      {/* Series Header */}
      <header className="mb-10 rounded-2xl border border-zinc-200/80 bg-zinc-50/40 p-6 dark:border-zinc-800/80 dark:bg-zinc-900/30 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            {series.sourceType === "whiteboard" ? (
              <>
                <LayoutGrid className="h-3 w-3" />
                <span>白板专栏</span>
              </>
            ) : (
              <>
                <FolderKanban className="h-3 w-3" />
                <span>分区专题</span>
              </>
            )}
          </span>
          <span className="font-mono text-xs text-zinc-400">
            {series.cardIds.length} 篇
            {moduleCount > 0 ? ` · ${moduleCount} 个模块` : ""} ·{" "}
            {series.totalWords.toLocaleString()} 字 · 更新于{" "}
            {formatDate(series.lastEditedTime)}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {series.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {series.description}
        </p>

        {firstCardId && (
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link
              href={`/notes/${firstCardId}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 dark:bg-zinc-100 dark:text-zinc-950"
            >
              <BookOpen className="h-4 w-4" />
              <span>从第 1 篇开始阅读</span>
            </Link>
            <Link
              href={`/garden?stack=${firstCardId}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600"
            >
              <Layers className="h-4 w-4" />
              <span>堆叠模式漫游</span>
            </Link>
          </div>
        )}
      </header>

      {/* Two-Level Outline: Module (Section) -> Numbered Chapters */}
      <div className="space-y-8">
        {series.groups.map((group) => (
          <section key={group.id}>
            {group.title && (
              <div className="mb-3 flex items-center gap-3">
                <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {group.title}
                </h2>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                  {group.cardIds.length} 篇
                </span>
                <div className="h-px flex-1 bg-zinc-200/80 dark:bg-zinc-800/80" />
              </div>
            )}

            <div className="divide-y divide-zinc-200/80 rounded-2xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800/80 dark:bg-zinc-950">
              {group.cardIds.map((cardId) => {
                const card = garden.cardsById[cardId];
                if (!card) return null;
                globalIndex += 1;
                const orderLabel = String(globalIndex).padStart(2, "0");

                return (
                  <Link
                    key={card.id}
                    href={`/notes/${card.id}`}
                    className="group flex items-start justify-between gap-4 p-4 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40 sm:p-5"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="mt-0.5 font-mono text-xs font-semibold text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100">
                        {orderLabel}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-zinc-950 group-hover:underline dark:text-zinc-50 sm:text-base">
                          {card.title}
                        </h3>
                        {card.excerpt && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                            {card.excerpt}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-3 font-mono text-[11px] text-zinc-400">
                          <span>更新 {formatDate(card.lastEditedTime)}</span>
                          <span>·</span>
                          <span>{card.wordCount} 字</span>
                          <span>·</span>
                          <span>约 {card.readingMinutes} 分钟</span>
                        </div>
                      </div>
                    </div>

                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-zinc-300 transition-all group-hover:translate-x-0.5 group-hover:text-zinc-700 dark:text-zinc-700 dark:group-hover:text-zinc-200" />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
