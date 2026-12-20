"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Network } from "lucide-react";

export interface GraphNeighbor {
  id: string;
  title: string;
  relation: "outbound" | "backlink" | "both";
}

interface LocalGraphProps {
  currentTitle: string;
  neighbors: GraphNeighbor[];
}

export function LocalGraph({ currentTitle, neighbors }: LocalGraphProps) {
  const router = useRouter();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const layoutNodes = useMemo(() => {
    const visible = neighbors.slice(0, 10);
    const cx = 120;
    const cy = 92;
    const rx = 82;
    const ry = 60;

    return visible.map((node, index) => {
      const angle =
        (index / Math.max(visible.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * rx;
      const y = cy + Math.sin(angle) * ry;
      return {
        ...node,
        x,
        y,
        labelY: y < cy ? y - 10 : y + 16,
      };
    });
  }, [neighbors]);

  if (neighbors.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/30">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Network className="h-3.5 w-3.5" />
          <span>局部关系图谱</span>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
          当前卡片暂无公开的双向链接，在 Heptabase 中关联其他公开卡片后会自动呈现知识脉络。
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/30">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Network className="h-3.5 w-3.5" />
          <span>局部关系图谱</span>
        </div>
        <span className="font-mono text-[11px] text-zinc-400">
          {neighbors.length} 关联
        </span>
      </div>

      <svg
        viewBox="0 0 240 184"
        className="w-full select-none overflow-visible"
        role="img"
        aria-label={`${currentTitle} 的局部关系图谱`}
      >
        {/* Edges */}
        {layoutNodes.map((n) => {
          const active = hoveredId === n.id;
          return (
            <line
              key={`edge-${n.id}`}
              x1={120}
              y1={92}
              x2={n.x}
              y2={n.y}
              stroke="currentColor"
              strokeWidth={active ? 2 : 1.2}
              strokeDasharray={n.relation === "backlink" ? "3 3" : undefined}
              className={
                active
                  ? "text-zinc-900 transition-colors dark:text-zinc-100"
                  : "text-zinc-300 transition-colors dark:text-zinc-700"
              }
            />
          );
        })}

        {/* Neighbor Nodes */}
        {layoutNodes.map((n) => {
          const active = hoveredId === n.id;
          const shortTitle =
            n.title.length > 9 ? `${n.title.slice(0, 9)}…` : n.title;
          return (
            <g
              key={n.id}
              onMouseEnter={() => setHoveredId(n.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => router.push(`/notes/${n.id}`)}
              className="cursor-pointer"
            >
              <circle
                cx={n.x}
                cy={n.y}
                r={active ? 6.5 : 5}
                className={
                  n.relation === "backlink"
                    ? "fill-emerald-500 transition-all dark:fill-emerald-400"
                    : n.relation === "both"
                      ? "fill-blue-500 transition-all dark:fill-blue-400"
                      : "fill-zinc-400 transition-all hover:fill-zinc-900 dark:fill-zinc-500 dark:hover:fill-zinc-100"
                }
              />
              <text
                x={n.x}
                y={n.labelY}
                textAnchor="middle"
                fontSize="10.5"
                className={
                  active
                    ? "fill-zinc-950 font-medium dark:fill-zinc-50"
                    : "fill-zinc-500 dark:fill-zinc-400"
                }
              >
                {shortTitle}
              </text>
            </g>
          );
        })}

        {/* Center Current Node */}
        <g>
          <circle
            cx={120}
            cy={92}
            r={8}
            className="fill-zinc-950 stroke-white stroke-2 dark:fill-zinc-100 dark:stroke-zinc-950"
          />
          <text
            x={120}
            y={112}
            textAnchor="middle"
            fontSize="11"
            className="fill-zinc-900 font-semibold dark:fill-zinc-100"
          >
            {currentTitle.length > 10
              ? `${currentTitle.slice(0, 10)}…`
              : currentTitle}
          </text>
        </g>
      </svg>

      {/* Legend */}
      <div className="mt-2 flex items-center justify-center gap-3 border-t border-zinc-200/70 pt-2 text-[10.5px] text-zinc-400 dark:border-zinc-800/70">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
          出链
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          反链
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-blue-500" />
          双向
        </span>
      </div>
    </div>
  );
}
