import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  FolderKanban,
  Layers,
  LayoutGrid,
} from "lucide-react";
import { getGardenData } from "@/lib/heptabase/fetch";
import { formatDate } from "@/lib/date";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "专栏",
  description: "由 Heptabase 子白板与分区（Section）自动生成的垂类系列专栏。",
};

export default async function SeriesListPage() {
  const garden = await getGardenData();

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          专栏与专题
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          在 Heptabase 公开白板中拖入
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            子白板
          </span>
          作为垂类专栏、使用{" "}
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            Section
          </span>{" "}
          划分二级模块，站点会自动同步为结构化系列小册。
        </p>
      </header>

      {garden.series.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/40 p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/20">
          <BookMarked className="mx-auto h-8 w-8 text-zinc-400" />
          <h2 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
            还没有创建专栏
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            在你的 Heptabase 公开白板中，将任意<strong>子白板</strong>拖入画布（子白板内可用
            Section 划分二级章节），或直接在主白板用 <strong>Section</strong>{" "}
            框住一组系列卡片，大约 1 分钟后这里就会自动出现你的专栏。
          </p>
          <div className="mt-6 flex justify-center gap-2.5">
            <Link
              href="/notes"
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-zinc-100 dark:text-zinc-950"
            >
              <span>浏览全部文章</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {garden.series.map((s) => {
            const moduleCount = s.groups.filter((g) => g.title).length;
            const previewCards = s.cardIds
              .slice(0, 3)
              .map((id) => garden.cardsById[id])
              .filter(Boolean);

            return (
              <Link
                key={s.id}
                href={`/series/${s.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 transition-all hover:border-zinc-400 hover:shadow-xs dark:border-zinc-800/80 dark:bg-zinc-950 dark:hover:border-zinc-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                      {s.sourceType === "whiteboard" ? (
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
                      更新于 {formatDate(s.lastEditedTime)}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold tracking-tight text-zinc-950 group-hover:underline dark:text-zinc-50">
                    {s.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {s.description}
                  </p>

                  {/* Top 3 chapters preview */}
                  {previewCards.length > 0 && (
                    <ol className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3.5 dark:border-zinc-900">
                      {previewCards.map((c, idx) => (
                        <li
                          key={c.id}
                          className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400"
                        >
                          <span className="font-mono text-[11px] text-zinc-400">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate">{c.title}</span>
                        </li>
                      ))}
                      {s.cardIds.length > 3 && (
                        <li className="pl-6 text-[11px] text-zinc-400">
                          还有 {s.cardIds.length - 3} 篇…
                        </li>
                      )}
                    </ol>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 text-xs text-zinc-400 dark:border-zinc-900">
                  <div className="flex items-center gap-2.5 font-mono">
                    <span>{s.cardIds.length} 篇</span>
                    {moduleCount > 0 && (
                      <>
                        <span>·</span>
                        <span>{moduleCount} 个模块</span>
                      </>
                    )}
                    <span>·</span>
                    <span>{s.totalWords.toLocaleString()} 字</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-zinc-700 transition-transform group-hover:translate-x-0.5 dark:text-zinc-300">
                    <span>进入专栏</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Subtle footer tip */}
      {garden.series.length > 0 && (
        <div className="mt-10 flex items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/40 px-4 py-3 text-xs text-zinc-500 dark:border-zinc-800/70 dark:bg-zinc-900/20 dark:text-zinc-400">
          <span>
            共 {garden.series.length} 个专栏 · 支持在 Heptabase 白板中随时增删章节，60 秒内自动同步。
          </span>
          <Link
            href="/garden"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>堆叠漫游</span>
          </Link>
        </div>
      )}
    </main>
  );
}
