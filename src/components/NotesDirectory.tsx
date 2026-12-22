"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Layers, Link2, Search } from "lucide-react";
import { formatDate } from "@/lib/date";

export interface DirectoryCardItem {
  id: string;
  title: string;
  excerpt: string;
  createdTime: string;
  lastEditedTime: string;
  wordCount: number;
  readingMinutes: number;
  backlinkCount: number;
  section: { id: string; title: string } | null;
  whiteboardName: string | null;
}

interface NotesDirectoryProps {
  cards: DirectoryCardItem[];
  sections: { id: string; title: string; count: number }[];
  domains?: { name: string; count: number }[];
}

type SortKey = "edited" | "created" | "backlinks";

export function NotesDirectory({
  cards,
  sections,
  domains = [],
}: NotesDirectoryProps) {
  const [query, setQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("edited");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = cards.filter((c) => {
      if (selectedFilter.startsWith("sec:")) {
        if (c.section?.id !== selectedFilter.slice(4)) return false;
      } else if (selectedFilter.startsWith("wb:")) {
        if (c.whiteboardName !== selectedFilter.slice(3)) return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.excerpt.toLowerCase().includes(q) ||
        (c.section?.title.toLowerCase().includes(q) ?? false) ||
        (c.whiteboardName?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "created") {
        return (
          new Date(b.createdTime).getTime() - new Date(a.createdTime).getTime()
        );
      }
      if (sortBy === "backlinks") {
        return b.backlinkCount - a.backlinkCount;
      }
      return (
        new Date(b.lastEditedTime).getTime() -
        new Date(a.lastEditedTime).getTime()
      );
    });
  }, [cards, query, selectedFilter, sortBy]);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="筛选标题或摘要..."
            className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-600"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50/70 p-1 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
          {(
            [
              { key: "edited", label: "最近更新" },
              { key: "created", label: "创建时间" },
              { key: "backlinks", label: "最多反链" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSortBy(item.key)}
              className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                sortBy === item.key
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sections & Sub-whiteboard domain filters */}
      {(sections.length > 0 || domains.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFilter("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedFilter === "all"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                : "border border-zinc-200 text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:text-zinc-400"
            }`}
          >
            全部 ({cards.length})
          </button>
          {domains.map((dom) => (
            <button
              key={`wb:${dom.name}`}
              type="button"
              onClick={() => setSelectedFilter(`wb:${dom.name}`)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                selectedFilter === `wb:${dom.name}`
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "border border-zinc-200 text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:text-zinc-400"
              }`}
            >
              {dom.name} ({dom.count})
            </button>
          ))}
          {sections.map((sec) => (
            <button
              key={`sec:${sec.id}`}
              type="button"
              onClick={() => setSelectedFilter(`sec:${sec.id}`)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                selectedFilter === `sec:${sec.id}`
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "border border-zinc-200 text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:text-zinc-400"
              }`}
            >
              #{sec.title} ({sec.count})
            </button>
          ))}
        </div>
      )}

      {/* Cards list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 py-14 text-center text-sm text-zinc-400 dark:border-zinc-800">
          没有找到匹配的笔记
        </div>
      ) : (
        <div className="divide-y divide-zinc-200/80 rounded-2xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800/80 dark:bg-zinc-950">
          {filtered.map((card) => (
            <div
              key={card.id}
              className="group flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 sm:flex-row sm:items-start"
            >
              <Link href={`/notes/${card.id}`} className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-zinc-950 transition-colors group-hover:text-zinc-700 dark:text-zinc-50 dark:group-hover:text-zinc-200">
                    {card.title}
                  </h2>
                  {card.whiteboardName && (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                      {card.whiteboardName}
                    </span>
                  )}
                  {card.section && (
                    <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                      #{card.section.title}
                    </span>
                  )}
                </div>
                {card.excerpt && (
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {card.excerpt}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-xs text-zinc-400">
                  <span>更新 {formatDate(card.lastEditedTime)}</span>
                  <span>·</span>
                  <span>{card.wordCount} 字</span>
                  <span>·</span>
                  <span>约 {card.readingMinutes} 分钟</span>
                  {card.backlinkCount > 0 && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                        <Link2 className="h-3 w-3" />
                        {card.backlinkCount} 反链
                      </span>
                    </>
                  )}
                </div>
              </Link>

              <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                <Link
                  href={`/garden?stack=${card.id}`}
                  title="在堆叠卡片模式中打开"
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">漫游</span>
                </Link>
                <Link
                  href={`/notes/${card.id}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
                  aria-label="阅读文章"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
