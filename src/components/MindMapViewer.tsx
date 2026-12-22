"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { MindMapTreeNode } from "@/lib/heptabase/types";

interface MindMapViewerProps {
  root: MindMapTreeNode;
  compact?: boolean;
}

interface PositionedNode {
  node: MindMapTreeNode;
  x: number;
  y: number;
  w: number;
  h: number;
  isRoot: boolean;
  isCollapsed: boolean;
  hasChildren: boolean;
  hiddenCount: number;
}

interface PositionedEdge {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

const EDGE_COLOR_MAP: Record<string, string> = {
  yellow: "#eab308",
  amber: "#f59e0b",
  red: "#f87171",
  orange: "#fb923c",
  green: "#34d399",
  blue: "#60a5fa",
  purple: "#a78bfa",
  pink: "#f472b6",
  grey: "#a1a1aa",
  gray: "#a1a1aa",
  white: "#a1a1aa",
};

function resolveEdgeColor(color: string | null): string {
  if (!color) return "#a1a1aa";
  const c = color.toLowerCase();
  if (c.startsWith("#") || c.startsWith("rgb")) return color;
  return EDGE_COLOR_MAP[c] || "#a1a1aa";
}

function estimateTextWidth(text: string, isRoot: boolean): number {
  let units = 0;
  for (const ch of text) {
    units += /[\u4e00-\u9fff\u3000-\u30ff\uff00-\uffef]/.test(ch) ? 1.85 : 1;
  }
  const fontSize = isRoot ? 15 : 13;
  return Math.min(260, Math.max(56, Math.ceil(units * (fontSize * 0.58))));
}

function countDescendants(node: MindMapTreeNode): number {
  let count = 0;
  for (const ch of node.children) {
    count += 1 + countDescendants(ch);
  }
  return count;
}

function truncateLabel(text: string, maxUnits: number): string {
  let units = 0;
  let out = "";
  for (const ch of text) {
    const u = /[\u4e00-\u9fff\u3000-\u30ff\uff00-\uffef]/.test(ch) ? 1.8 : 1;
    if (units + u > maxUnits) return `${out}…`;
    units += u;
    out += ch;
  }
  return out;
}

function computeLayout(
  root: MindMapTreeNode,
  collapsedSet: Set<string>
): {
  nodes: PositionedNode[];
  edges: PositionedEdge[];
  width: number;
  height: number;
} {
  const H_GAP = 64;
  const V_GAP = 16;

  const measureNode = (node: MindMapTreeNode, isRoot: boolean) => {
    const textW = estimateTextWidth(node.label, isRoot);
    if (isRoot) {
      return { w: textW + 32, h: 40 };
    }
    if (node.nodeType === "card") {
      return { w: Math.max(150, Math.min(270, textW + 56)), h: 44 };
    }
    if (node.cardId) {
      return { w: textW + 34, h: 32 };
    }
    return { w: textW + 24, h: 30 };
  };

  const subtreeHeight = new Map<string, number>();

  const calcHeight = (node: MindMapTreeNode, isRoot: boolean): number => {
    const { h } = measureNode(node, isRoot);
    const isCollapsed = collapsedSet.has(node.id);
    if (isCollapsed || node.children.length === 0) {
      subtreeHeight.set(node.id, h);
      return h;
    }
    let sum = 0;
    node.children.forEach((ch, idx) => {
      if (idx > 0) sum += V_GAP;
      sum += calcHeight(ch, false);
    });
    const total = Math.max(h, sum);
    subtreeHeight.set(node.id, total);
    return total;
  };

  const totalH = calcHeight(root, true);
  const nodes: PositionedNode[] = [];
  const edges: PositionedEdge[] = [];

  let maxRight = 0;

  const placeNode = (
    node: MindMapTreeNode,
    x: number,
    yTop: number,
    isRoot: boolean
  ) => {
    const { w, h } = measureNode(node, isRoot);
    const boxH = subtreeHeight.get(node.id) || h;
    const y = yTop + (boxH - h) / 2;
    const isCollapsed = collapsedSet.has(node.id);
    const hasChildren = node.children.length > 0;

    nodes.push({
      node,
      x,
      y,
      w,
      h,
      isRoot,
      isCollapsed,
      hasChildren,
      hiddenCount: isCollapsed ? countDescendants(node) : 0,
    });

    maxRight = Math.max(maxRight, x + w);

    if (!isCollapsed && hasChildren) {
      const childTotalH = node.children.reduce(
        (acc, ch, idx) =>
          acc + (idx > 0 ? V_GAP : 0) + (subtreeHeight.get(ch.id) || 30),
        0
      );
      let cursorY = yTop + (boxH - childTotalH) / 2;
      const childX = x + w + H_GAP;

      for (const ch of node.children) {
        const chBoxH = subtreeHeight.get(ch.id) || 30;
        const { h: chH } = measureNode(ch, false);
        const chY = cursorY + (chBoxH - chH) / 2;

        edges.push({
          id: `${node.id}->${ch.id}`,
          x1: x + w,
          y1: y + h / 2,
          x2: childX,
          y2: chY + chH / 2,
          color: resolveEdgeColor(ch.edgeColor),
        });

        placeNode(ch, childX, cursorY, false);
        cursorY += chBoxH + V_GAP;
      }
    }
  };

  const PAD_X = 28;
  const PAD_Y = 24;
  placeNode(root, PAD_X, PAD_Y, true);

  return {
    nodes,
    edges,
    width: Math.max(360, maxRight + PAD_X + 16),
    height: Math.max(140, totalH + PAD_Y * 2),
  };
}

export function MindMapViewer({ root, compact = false }: MindMapViewerProps) {
  const router = useRouter();
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const collapsedSet = useMemo(() => new Set(collapsedIds), [collapsedIds]);
  const layout = useMemo(
    () => computeLayout(root, collapsedSet),
    [root, collapsedSet]
  );

  const toggleCollapse = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) =>
      prev.includes(nodeId)
        ? prev.filter((id) => id !== nodeId)
        : [...prev, nodeId]
    );
  };

  const renderSvg = (scale: number) => (
    <svg
      width={Math.round(layout.width * scale)}
      height={Math.round(layout.height * scale)}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={compact ? "h-auto w-full select-none" : "block select-none"}
      role="img"
      aria-label={`${root.label} 思维导图`}
    >
      {/* Smooth Cubic Bezier Edges */}
      {layout.edges.map((edge) => {
        const midX = edge.x1 + (edge.x2 - edge.x1) * 0.5;
        const d = `M ${edge.x1} ${edge.y1} C ${midX} ${edge.y1}, ${midX} ${edge.y2}, ${edge.x2} ${edge.y2}`;
        return (
          <path
            key={edge.id}
            d={d}
            fill="none"
            stroke={edge.color}
            strokeWidth={2.2}
            strokeLinecap="round"
            opacity={0.9}
          />
        );
      })}

      {/* Nodes */}
      {layout.nodes.map((item) => {
        const { node, x, y, w, h, isRoot, isCollapsed, hasChildren } = item;
        const isClickable = !compact && Boolean(node.cardId);
        const displayLabel = truncateLabel(node.label, isRoot ? 26 : 24);

        const handleNodeClick = () => {
          if (isClickable && node.cardId) {
            router.push(`/notes/${node.cardId}`);
          }
        };

        return (
          <g
            key={node.id}
            onClick={handleNodeClick}
            className={isClickable ? "cursor-pointer group" : ""}
          >
            {isRoot ? (
              <>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={10}
                  className="fill-zinc-950 dark:fill-zinc-100"
                />
                <text
                  x={x + w / 2}
                  y={y + h / 2 + 5}
                  textAnchor="middle"
                  fontSize="14.5"
                  fontWeight="600"
                  className="fill-white dark:fill-zinc-950"
                >
                  {displayLabel}
                </text>
              </>
            ) : node.nodeType === "card" ? (
              <>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={10}
                  className="fill-white stroke-zinc-300 transition-colors group-hover:stroke-zinc-900 dark:fill-zinc-900 dark:stroke-zinc-700 dark:group-hover:stroke-zinc-200"
                  strokeWidth={1.4}
                />
                <text
                  x={x + 14}
                  y={y + h / 2 + 4.5}
                  fontSize="13"
                  fontWeight="600"
                  className="fill-zinc-900 dark:fill-zinc-100"
                >
                  {displayLabel}
                </text>
                {node.cardId && (
                  <text
                    x={x + w - 12}
                    y={y + h / 2 + 4}
                    textAnchor="end"
                    fontSize="12"
                    className="fill-zinc-400 group-hover:fill-zinc-900 dark:group-hover:fill-zinc-100"
                  >
                    →
                  </text>
                )}
              </>
            ) : node.cardId ? (
              <>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={8}
                  className="fill-blue-50/70 stroke-blue-200/90 transition-colors group-hover:border-blue-400 group-hover:stroke-blue-500 dark:fill-blue-500/10 dark:stroke-blue-500/30 dark:group-hover:stroke-blue-400"
                  strokeWidth={1.2}
                />
                <text
                  x={x + 12}
                  y={y + h / 2 + 4.5}
                  fontSize="13"
                  fontWeight="500"
                  className="fill-blue-600 underline decoration-blue-400/60 underline-offset-2 dark:fill-blue-400"
                >
                  {displayLabel}
                </text>
              </>
            ) : (
              <>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={7}
                  className="fill-zinc-50/80 stroke-zinc-200/80 dark:fill-zinc-900/70 dark:stroke-zinc-800"
                  strokeWidth={1}
                />
                <text
                  x={x + 12}
                  y={y + h / 2 + 4.5}
                  fontSize="13"
                  className="fill-zinc-700 dark:fill-zinc-300"
                >
                  {displayLabel}
                </text>
              </>
            )}

            {/* Collapse / Expand toggle pill on non-compact parent nodes */}
            {!compact && hasChildren && !isRoot && (
              <g
                onClick={(e) => toggleCollapse(node.id, e)}
                className="cursor-pointer"
              >
                <circle
                  cx={x + w + 8}
                  cy={y + h / 2}
                  r={8}
                  className="fill-white stroke-zinc-300 hover:stroke-zinc-900 dark:fill-zinc-950 dark:stroke-zinc-700 dark:hover:stroke-zinc-200"
                  strokeWidth={1.2}
                />
                <text
                  x={x + w + 8}
                  y={y + h / 2 + 3.5}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  className="fill-zinc-600 dark:fill-zinc-300"
                >
                  {isCollapsed ? `+${item.hiddenCount}` : "−"}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );

  if (compact) {
    return (
      <div className="overflow-hidden rounded-xl border border-zinc-200/70 bg-zinc-50/40 p-2 dark:border-zinc-800/70 dark:bg-zinc-900/30">
        {renderSvg(1)}
      </div>
    );
  }

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 bg-zinc-50/60 px-4 py-2 text-xs text-zinc-500 dark:border-zinc-800/80 dark:bg-zinc-900/50 dark:text-zinc-400">
      <span>点击蓝色链接或卡片节点可直接进入阅读 · 点击分支圆点可折叠</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
          className="rounded-md p-1 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          title="缩小"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[3rem] text-center font-mono text-[11px]">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
          className="rounded-md p-1 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          title="放大"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setCollapsedIds([]);
          }}
          className="rounded-md p-1 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          title="重置视图与展开全部"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setFullscreen((v) => !v)}
          className="rounded-md p-1 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          title={fullscreen ? "退出全屏" : "全屏查看"}
        >
          {fullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-zinc-950">
        {toolbar}
        <div className="flex-1 overflow-auto p-6">{renderSvg(zoom)}</div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-950">
      {toolbar}
      <div className="overflow-x-auto p-4">{renderSvg(zoom)}</div>
    </div>
  );
}
