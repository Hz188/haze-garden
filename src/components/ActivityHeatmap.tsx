"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, FileEdit, FilePlus2 } from "lucide-react";
import { HeatmapDay } from "@/lib/heptabase/types";

interface ActivityHeatmapProps {
  heatmap: Record<string, HeatmapDay>;
  compact?: boolean;
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getLevelClass(count: number, selected: boolean): string {
  const ring = selected ? "ring-2 ring-zinc-900 dark:ring-zinc-100" : "";
  if (count === 0) {
    return `bg-zinc-100 dark:bg-zinc-900/90 ${ring}`;
  }
  if (count === 1) {
    return `bg-emerald-200 dark:bg-emerald-900/80 ${ring}`;
  }
  if (count === 2) {
    return `bg-emerald-400 dark:bg-emerald-700 ${ring}`;
  }
  if (count <= 4) {
    return `bg-emerald-500 dark:bg-emerald-500 ${ring}`;
  }
  return `bg-emerald-600 dark:bg-emerald-400 ${ring}`;
}

export function ActivityHeatmap({
  heatmap,
  compact = false,
}: ActivityHeatmapProps) {
  const availableYears = useMemo(() => {
    const set = new Set<number>();
    set.add(new Date().getFullYear());
    for (const key of Object.keys(heatmap)) {
      const y = Number(key.slice(0, 4));
      if (y > 2000) set.add(y);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [heatmap]);

  const [selectedRange, setSelectedRange] = useState<"rolling" | number>(
    "rolling"
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const sorted = Object.keys(heatmap).sort((a, b) => (a < b ? 1 : -1));
    return sorted[0] || null;
  });

  const { weeks, monthMarkers, totalCountInRange } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let start: Date;
    let end: Date;

    if (selectedRange === "rolling") {
      end = new Date(today);
      start = new Date(today);
      start.setDate(start.getDate() - (compact ? 140 : 364));
    } else {
      start = new Date(selectedRange, 0, 1);
      end = new Date(selectedRange, 11, 31);
    }

    // Align start to Sunday
    const alignedStart = new Date(start);
    alignedStart.setDate(alignedStart.getDate() - alignedStart.getDay());

    const weeksArr: { date: string; count: number; inRange: boolean }[][] = [];
    const markers: { weekIndex: number; label: string }[] = [];
    let lastMonth = -1;
    let total = 0;

    const cursor = new Date(alignedStart);
    let weekIdx = 0;

    while (cursor <= end || cursor.getDay() !== 0) {
      const week: { date: string; count: number; inRange: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const key = formatKey(cursor);
        const inRange = cursor >= start && cursor <= end;
        const count = inRange ? heatmap[key]?.count || 0 : 0;
        if (inRange) total += count;

        if (d === 0 && inRange && cursor.getMonth() !== lastMonth) {
          lastMonth = cursor.getMonth();
          markers.push({
            weekIndex: weekIdx,
            label: MONTH_LABELS[cursor.getMonth()],
          });
        }

        week.push({ date: key, count, inRange });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeksArr.push(week);
      weekIdx += 1;
      if (weekIdx > 55) break;
    }

    return {
      weeks: weeksArr,
      monthMarkers: markers,
      totalCountInRange: total,
    };
  }, [heatmap, selectedRange, compact]);

  const handleRangeChange = (range: "rolling" | number) => {
    setSelectedRange(range);
    const matchingDates = Object.keys(heatmap)
      .filter((d) =>
        range === "rolling" ? true : d.startsWith(String(range))
      )
      .sort((a, b) => (a < b ? 1 : -1));
    setSelectedDate(matchingDates[0] || null);
  };

  const activeDayDetail = selectedDate ? heatmap[selectedDate] : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-zinc-500 dark:text-zinc-400">
          {selectedRange === "rolling"
            ? compact
              ? "近半年共 "
              : "过去 12 个月共 "
            : `${selectedRange} 年共 `}
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {totalCountInRange}
          </span>{" "}
          次笔记创作与更新
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => handleRangeChange("rolling")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedRange === "rolling"
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              }`}
            >
              近一年
            </button>
            {availableYears.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => handleRangeChange(y)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                  selectedRange === y
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-block">
          {/* Month labels */}
          <div className="relative mb-1.5 ml-7 h-4 text-[10px] font-mono text-zinc-400">
            {monthMarkers.map((m, i) => (
              <span
                key={`${m.label}-${i}`}
                style={{ left: `${m.weekIndex * 12.5}px` }}
                className="absolute top-0"
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex items-start gap-2">
            {/* Weekday labels */}
            <div className="flex h-[86px] flex-col justify-between py-0.5 font-mono text-[10px] text-zinc-400">
              <span className="opacity-0">S</span>
              <span>Mon</span>
              <span className="opacity-0">T</span>
              <span>Wed</span>
              <span className="opacity-0">T</span>
              <span>Fri</span>
              <span className="opacity-0">S</span>
            </div>

            {/* Cells */}
            <div className="flex gap-[2.5px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[2.5px]">
                  {week.map((day) => {
                    if (!day.inRange) {
                      return (
                        <div key={day.date} className="h-[10px] w-[10px]" />
                      );
                    }
                    const isSelected = selectedDate === day.date;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedDate(day.date)}
                        title={`${day.date}: ${day.count} 次记录`}
                        className={`h-[10px] w-[10px] rounded-[2px] transition-transform hover:scale-125 ${getLevelClass(
                          day.count,
                          isSelected && !compact
                        )}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend outside scroll container so it never clips */}
      <div className="flex items-center justify-end gap-1.5 text-[11px] text-zinc-400">
        <span>Less</span>
        <span className="h-[10px] w-[10px] rounded-[2px] bg-zinc-100 dark:bg-zinc-900" />
        <span className="h-[10px] w-[10px] rounded-[2px] bg-emerald-200 dark:bg-emerald-900/80" />
        <span className="h-[10px] w-[10px] rounded-[2px] bg-emerald-400 dark:bg-emerald-700" />
        <span className="h-[10px] w-[10px] rounded-[2px] bg-emerald-500 dark:bg-emerald-500" />
        <span className="h-[10px] w-[10px] rounded-[2px] bg-emerald-600 dark:bg-emerald-400" />
        <span>More</span>
      </div>

      {/* Selected Day Detail (full mode) */}
      {!compact && (
        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/30">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <Calendar className="h-3.5 w-3.5 text-zinc-400" />
            <span className="font-mono">{selectedDate || "点击上方任意日期"}</span>
            {activeDayDetail && (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                {activeDayDetail.count} 条动态
              </span>
            )}
          </div>

          {activeDayDetail && activeDayDetail.cards.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {activeDayDetail.cards.map((item) => (
                <li key={`${item.id}-${item.type}`}>
                  <Link
                    href={`/notes/${item.id}`}
                    className="flex items-center justify-between rounded-lg border border-zinc-200/70 bg-white px-3 py-2 text-sm transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
                  >
                    <span className="flex items-center gap-2 font-medium text-zinc-900 dark:text-zinc-100">
                      {item.type === "created" ? (
                        <FilePlus2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <FileEdit className="h-3.5 w-3.5 text-blue-500" />
                      )}
                      {item.title}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        item.type === "created"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                          : "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
                      }`}
                    >
                      {item.type === "created" ? "新建" : "更新"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-zinc-400">
              这一天没有公开卡片的创建或更新记录，可以点击其他有颜色的方块查看。
            </p>
          )}
        </div>
      )}
    </div>
  );
}
