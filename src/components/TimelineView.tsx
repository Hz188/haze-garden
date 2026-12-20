"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { FileEdit, FilePlus2 } from "lucide-react";
import { TimelineEvent } from "@/lib/heptabase/types";
import { formatMonthDay } from "@/lib/date";

interface TimelineViewProps {
  events: TimelineEvent[];
}

export function TimelineView({ events }: TimelineViewProps) {
  const [typeFilter, setTypeFilter] = useState<"all" | "created" | "updated">(
    "all"
  );
  const [yearFilter, setYearFilter] = useState<string>("all");

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const ev of events) {
      set.add(ev.dateKey.slice(0, 4));
    }
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [events]);

  const grouped = useMemo(() => {
    const filtered = events.filter((ev) => {
      if (typeFilter !== "all" && ev.type !== typeFilter) return false;
      if (yearFilter !== "all" && !ev.dateKey.startsWith(yearFilter))
        return false;
      return true;
    });

    const map = new Map<string, TimelineEvent[]>();
    for (const ev of filtered) {
      const ym = ev.dateKey.slice(0, 7); // YYYY-MM
      const arr = map.get(ym) || [];
      arr.push(ev);
      map.set(ym, arr);
    }
    return Array.from(map.entries());
  }, [events, typeFilter, yearFilter]);

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50/70 p-1 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
          {(
            [
              { key: "all", label: "全部动态" },
              { key: "updated", label: "内容更新" },
              { key: "created", label: "新建卡片" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTypeFilter(item.key)}
              className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                typeFilter === item.key
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setYearFilter("all")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              yearFilter === "all"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
            }`}
          >
            全部年份
          </button>
          {years.map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setYearFilter(y)}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                yearFilter === y
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped vertical timeline */}
      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 py-14 text-center text-sm text-zinc-400 dark:border-zinc-800">
          当前筛选条件下暂无更新记录
        </div>
      ) : (
        <div className="space-y-10">
          {grouped.map(([ym, items]) => (
            <section key={ym}>
              <div className="mb-4 flex items-center gap-3">
                <h2 className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {ym}
                </h2>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                  {items.length}
                </span>
                <div className="h-px flex-1 bg-zinc-200/80 dark:bg-zinc-800/80" />
              </div>

              <div className="relative ml-2 space-y-4 border-l border-zinc-200 pl-6 dark:border-zinc-800">
                {items.map((ev) => (
                  <div key={ev.id} className="relative">
                    {/* Timeline dot */}
                    <span
                      className={`absolute -left-[29px] top-2.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-zinc-950 ${
                        ev.type === "created"
                          ? "bg-emerald-500"
                          : "bg-blue-500"
                      }`}
                    />

                    <Link
                      href={`/notes/${ev.cardId}`}
                      className="group block rounded-xl border border-zinc-200/80 bg-white p-4 transition-colors hover:border-zinc-400 dark:border-zinc-800/80 dark:bg-zinc-950 dark:hover:border-zinc-600"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              ev.type === "created"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                                : "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
                            }`}
                          >
                            {ev.type === "created" ? (
                              <FilePlus2 className="h-3 w-3" />
                            ) : (
                              <FileEdit className="h-3 w-3" />
                            )}
                            {ev.type === "created" ? "新建" : "更新"}
                          </span>
                          <h3 className="text-sm font-semibold text-zinc-950 group-hover:underline dark:text-zinc-50">
                            {ev.cardTitle}
                          </h3>
                          {ev.section && (
                            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                              {ev.section}
                            </span>
                          )}
                        </div>
                        <time className="font-mono text-xs text-zinc-400">
                          {formatMonthDay(ev.timestamp)}
                        </time>
                      </div>

                      {ev.excerpt && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                          {ev.excerpt}
                        </p>
                      )}
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
