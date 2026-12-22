import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GitBranch, Layers } from "lucide-react";
import { getGardenData } from "@/lib/heptabase/fetch";
import { formatDate } from "@/lib/date";
import { MindMapViewer } from "@/components/MindMapViewer";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "专栏",
  description: "由 Heptabase 思维导图（MindMap）自动生成的体系化知识专栏。",
};

export default async function SeriesListPage() {
  const garden = await getGardenData();

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          导图专栏
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          在 Heptabase 公开白板（或子白板）中绘制{" "}
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            MindMap 思维导图
          </span>{" "}
          并挂载卡片，网站会自动同步为可交互的知识导图与连读专栏。
        </p>
      </header>

      {garden.series.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/40 p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/20">
          <GitBranch className="mx-auto h-8 w-8 text-zinc-400" />
          <h2 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
            还没有思维导图专栏
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            在你的 Heptabase 公开白板或子白板里新建一棵{" "}
            <strong>MindMap</strong>，把系列卡片挂到分支上，大约 1
            分钟后就会自动出现在这里。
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
        <div className="grid gap-6 md:grid-cols-2">
          {garden.series.map((s) => (
            <Link
              key={s.id}
              href={`/series/${s.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 transition-all hover:border-zinc-400 hover:shadow-xs dark:border-zinc-800/80 dark:bg-zinc-950 dark:hover:border-zinc-600"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                      <GitBranch className="h-3 w-3" />
                      <span>思维导图</span>
                    </span>
                    {s.whiteboardName && (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                        {s.whiteboardName}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-zinc-400">
                    {formatDate(s.lastEditedTime)}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold tracking-tight text-zinc-950 group-hover:underline dark:text-zinc-50">
                  {s.title}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {s.description}
                </p>

                {/* Live miniature MindMap preview */}
                <div className="mt-4">
                  <MindMapViewer root={s.mindMapRoot} compact />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3.5 text-xs text-zinc-400 dark:border-zinc-900">
                <div className="flex items-center gap-2.5 font-mono">
                  <span>{s.nodeCount} 节点</span>
                  <span>·</span>
                  <span>{s.cardIds.length} 篇文章</span>
                  {s.totalWords > 0 && (
                    <>
                      <span>·</span>
                      <span>{s.totalWords.toLocaleString()} 字</span>
                    </>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 font-medium text-zinc-700 transition-transform group-hover:translate-x-0.5 dark:text-zinc-300">
                  <span>打开导图</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {garden.series.length > 0 && (
        <div className="mt-10 flex items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/40 px-4 py-3 text-xs text-zinc-500 dark:border-zinc-800/70 dark:bg-zinc-900/20 dark:text-zinc-400">
          <span>
            共 {garden.series.length} 个导图专栏 · 支持在 Heptabase
            中拖拽调整分支顺序，60 秒内自动同步。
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
