"use client";

import React, { useMemo, useState } from "react";
import { PenTool, X } from "lucide-react";

export interface RawSketchStroke {
  id?: string;
  brush?: string;
  color?: string;
  width?: number;
  points?: string;
}

interface SketchBlockProps {
  height?: number;
  strokes?: RawSketchStroke[];
}

interface Point3D {
  x: number;
  y: number;
  p: number;
}

/** Decode IEEE-754 binary16 (half-precision float) */
function float16ToNumber(bits: number): number {
  const sign = (bits & 0x8000) !== 0 ? -1 : 1;
  const exp = (bits >> 10) & 0x1f;
  const frac = bits & 0x03ff;

  if (exp === 0) {
    if (frac === 0) return sign * 0;
    return sign * Math.pow(2, -14) * (frac / 1024);
  }
  if (exp === 31) {
    return frac === 0 ? sign * Infinity : NaN;
  }
  return sign * Math.pow(2, exp - 15) * (1 + frac / 1024);
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Decode Heptabase sketch points binary stream:
 * - Version 2: [1 byte version=2][3 x float32 LE start][N x 3 x float16 LE deltas]
 * - Version 1 fallback: [1 byte version=1][N x 3 x float32 LE]
 */
function decodeStrokePoints(b64: string): Point3D[] {
  try {
    const bytes = decodeBase64ToBytes(b64);
    if (bytes.length < 13) return [];
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = bytes[0];

    if (version === 2) {
      let x = view.getFloat32(1, true);
      let y = view.getFloat32(5, true);
      let p = view.getFloat32(9, true);
      const pts: Point3D[] = [{ x, y, p }];

      for (let off = 13; off + 6 <= bytes.length; off += 6) {
        const dx = float16ToNumber(view.getUint16(off, true));
        const dy = float16ToNumber(view.getUint16(off + 2, true));
        const dp = float16ToNumber(view.getUint16(off + 4, true));
        if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dp)) {
          x += dx;
          y += dy;
          p += dp;
          pts.push({ x, y, p });
        }
      }
      return pts;
    }

    // Fallback for version 1 or raw float32 triplets
    const startOffset = version === 1 ? 1 : 0;
    const pts: Point3D[] = [];
    for (let off = startOffset; off + 12 <= bytes.length; off += 12) {
      const x = view.getFloat32(off, true);
      const y = view.getFloat32(off + 4, true);
      const p = view.getFloat32(off + 8, true);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        pts.push({ x, y, p: Number.isFinite(p) ? p : 0.5 });
      }
    }
    return pts;
  } catch {
    return [];
  }
}

/** Build a smooth variable-width SVG ribbon path for natural fountain/pen strokes */
function buildVariableWidthPath(points: Point3D[], baseWidth: number): string {
  if (points.length < 2) return "";

  const leftSide: { x: number; y: number }[] = [];
  const rightSide: { x: number; y: number }[] = [];

  for (let i = 0; i < points.length; i++) {
    const curr = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];

    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) {
      dx = 1;
      dy = 0;
    } else {
      dx /= len;
      dy /= len;
    }

    // Normal vector
    const nx = -dy;
    const ny = dx;

    // Pressure-modulated radius (clamped for natural ink feel)
    const pressureFactor = Math.max(0.35, Math.min(1.6, curr.p || 0.8));
    // Taper slightly at very start/end
    const endTaper =
      i === 0 || i === points.length - 1 ? 0.55 : 1;
    const r = Math.max(0.8, (baseWidth * 0.42 * pressureFactor * endTaper));

    leftSide.push({ x: curr.x + nx * r, y: curr.y + ny * r });
    rightSide.push({ x: curr.x - nx * r, y: curr.y - ny * r });
  }

  const fmt = (v: number) => v.toFixed(1);
  const parts: string[] = [];
  parts.push(`M ${fmt(leftSide[0].x)} ${fmt(leftSide[0].y)}`);

  for (let i = 1; i < leftSide.length - 1; i++) {
    const mx = (leftSide[i].x + leftSide[i + 1].x) / 2;
    const my = (leftSide[i].y + leftSide[i + 1].y) / 2;
    parts.push(
      `Q ${fmt(leftSide[i].x)} ${fmt(leftSide[i].y)} ${fmt(mx)} ${fmt(my)}`
    );
  }
  const lastL = leftSide[leftSide.length - 1];
  parts.push(`L ${fmt(lastL.x)} ${fmt(lastL.y)}`);

  const lastR = rightSide[rightSide.length - 1];
  parts.push(`L ${fmt(lastR.x)} ${fmt(lastR.y)}`);

  for (let i = rightSide.length - 2; i > 0; i--) {
    const mx = (rightSide[i].x + rightSide[i - 1].x) / 2;
    const my = (rightSide[i].y + rightSide[i - 1].y) / 2;
    parts.push(
      `Q ${fmt(rightSide[i].x)} ${fmt(rightSide[i].y)} ${fmt(mx)} ${fmt(my)}`
    );
  }
  parts.push(`L ${fmt(rightSide[0].x)} ${fmt(rightSide[0].y)} Z`);
  return parts.join(" ");
}

/** Build a smooth center-line SVG path for monoline / highlighter strokes */
function buildCenterlinePath(points: Point3D[]): string {
  if (points.length < 2) return "";
  const fmt = (v: number) => v.toFixed(1);
  const parts: string[] = [`M ${fmt(points[0].x)} ${fmt(points[0].y)}`];
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2;
    parts.push(
      `Q ${fmt(points[i].x)} ${fmt(points[i].y)} ${fmt(mx)} ${fmt(my)}`
    );
  }
  const last = points[points.length - 1];
  parts.push(`L ${fmt(last.x)} ${fmt(last.y)}`);
  return parts.join(" ");
}

function getInkClass(color?: string): { fill: string; stroke: string } {
  const c = (color || "white").toLowerCase();
  switch (c) {
    case "white":
    case "black":
    case "default":
      return {
        fill: "fill-zinc-900 dark:fill-zinc-100",
        stroke: "stroke-zinc-900 dark:stroke-zinc-100",
      };
    case "red":
      return {
        fill: "fill-red-600 dark:fill-red-400",
        stroke: "stroke-red-600 dark:stroke-red-400",
      };
    case "orange":
      return {
        fill: "fill-orange-500 dark:fill-orange-400",
        stroke: "stroke-orange-500 dark:stroke-orange-400",
      };
    case "yellow":
      return {
        fill: "fill-amber-500 dark:fill-amber-400",
        stroke: "stroke-amber-500 dark:stroke-amber-400",
      };
    case "green":
      return {
        fill: "fill-emerald-600 dark:fill-emerald-400",
        stroke: "stroke-emerald-600 dark:stroke-emerald-400",
      };
    case "blue":
      return {
        fill: "fill-blue-600 dark:fill-blue-400",
        stroke: "stroke-blue-600 dark:stroke-blue-400",
      };
    case "purple":
      return {
        fill: "fill-purple-600 dark:fill-purple-400",
        stroke: "stroke-purple-600 dark:stroke-purple-400",
      };
    case "grey":
    case "gray":
      return {
        fill: "fill-zinc-500 dark:fill-zinc-400",
        stroke: "stroke-zinc-500 dark:stroke-zinc-400",
      };
    default:
      return {
        fill: "fill-zinc-900 dark:fill-zinc-100",
        stroke: "stroke-zinc-900 dark:stroke-zinc-100",
      };
  }
}

export function SketchBlock({ height = 240, strokes = [] }: SketchBlockProps) {
  const [zoomed, setZoomed] = useState(false);

  const parsed = useMemo(() => {
    const decoded = strokes
      .map((s, idx) => ({
        id: s.id || `s-${idx}`,
        brush: (s.brush || "fountain").toLowerCase(),
        color: s.color || "white",
        width: typeof s.width === "number" && s.width > 0 ? s.width : 5,
        points: s.points ? decodeStrokePoints(s.points) : [],
      }))
      .filter((s) => s.points.length > 0);

    if (decoded.length === 0) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const s of decoded) {
      for (const pt of s.points) {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      }
    }

    const pad = 24;
    const vbX = Math.max(0, minX - pad);
    const vbY = Math.max(0, minY - pad);
    const vbW = Math.max(200, maxX - vbX + pad);
    const vbH = Math.max(height, maxY - vbY + pad);

    return {
      decoded,
      viewBox: `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`,
    };
  }, [strokes, height]);

  if (!parsed) {
    return null;
  }

  const renderSvg = (className: string) => (
    <svg
      viewBox={parsed.viewBox}
      className={className}
      role="img"
      aria-label="Heptabase 手写笔迹"
    >
      {parsed.decoded.map((s) => {
        const ink = getInkClass(s.color);
        const isHex = s.color.startsWith("#") || s.color.startsWith("rgb");
        const isHighlighter = s.brush.includes("highlight");

        // Single dot stroke
        if (s.points.length === 1) {
          const pt = s.points[0];
          const r = Math.max(1.8, s.width * 0.45);
          return (
            <circle
              key={s.id}
              cx={pt.x}
              cy={pt.y}
              r={r}
              fill={isHex ? s.color : undefined}
              className={isHex ? undefined : ink.fill}
              opacity={isHighlighter ? 0.35 : 0.95}
            />
          );
        }

        // Highlighter or monoline uses smooth centerline stroke
        if (isHighlighter || s.brush === "monoline") {
          const d = buildCenterlinePath(s.points);
          return (
            <path
              key={s.id}
              d={d}
              fill="none"
              stroke={isHex ? s.color : undefined}
              strokeWidth={isHighlighter ? s.width * 2.2 : s.width * 0.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={isHex ? undefined : ink.stroke}
              opacity={isHighlighter ? 0.35 : 0.92}
            />
          );
        }

        // Fountain / pen / pencil uses variable-width pressure ribbon
        const d = buildVariableWidthPath(s.points, s.width);
        return (
          <path
            key={s.id}
            d={d}
            fill={isHex ? s.color : undefined}
            className={isHex ? undefined : ink.fill}
            opacity={0.95}
          />
        );
      })}
    </svg>
  );

  return (
    <>
      <div className="group relative my-5 overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-zinc-900/40 dark:hover:border-zinc-700">
        <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <PenTool className="h-3 w-3" />
            <span>手写笔迹</span>
          </span>
          <span className="opacity-0 transition-opacity group-hover:opacity-100">
            点击放大
          </span>
        </div>

        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="block w-full cursor-zoom-in"
          aria-label="放大查看手写笔迹"
        >
          {renderSvg("h-auto max-h-[420px] w-full")}
        </button>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-sm"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-6 top-6 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
            aria-label="关闭预览"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="max-h-[88vh] w-full max-w-4xl overflow-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSvg("h-auto w-full")}
          </div>
        </div>
      )}
    </>
  );
}
