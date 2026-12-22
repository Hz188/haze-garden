"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import hljs from "highlight.js";
import katex from "katex";
import {
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  ImageOff,
  Lock,
  X,
} from "lucide-react";
import { CardHeading, PMDoc, PMMark, PMNode } from "@/lib/heptabase/types";
import { extractCardLinkFromHref } from "@/lib/heptabase/parser";
import { RawSketchStroke, SketchBlock } from "./SketchBlock";

export interface CardPreviewMeta {
  id: string;
  title: string;
  excerpt: string;
  lastEditedTime: string;
}

interface HeptabaseRendererProps {
  doc: PMDoc;
  cardId?: string;
  headings?: CardHeading[];
  cardsPreviewMap: Record<string, CardPreviewMeta>;
  mentionMap: Record<string, string>;
  skipFirstH1?: boolean;
  onCardLinkClick?: (cardId: string) => void;
}

const TEXT_COLOR_MAP: Record<string, string> = {
  red: "text-red-600 dark:text-red-400",
  orange: "text-orange-600 dark:text-orange-400",
  yellow: "text-amber-600 dark:text-amber-400",
  green: "text-emerald-600 dark:text-emerald-400",
  blue: "text-blue-600 dark:text-blue-400",
  purple: "text-purple-600 dark:text-purple-400",
  grey: "text-zinc-500 dark:text-zinc-400",
  gray: "text-zinc-500 dark:text-zinc-400",
};

const BG_COLOR_MAP: Record<string, string> = {
  red: "bg-red-100/80 dark:bg-red-500/20 text-red-900 dark:text-red-200 px-1 rounded",
  orange:
    "bg-orange-100/80 dark:bg-orange-500/20 text-orange-900 dark:text-orange-200 px-1 rounded",
  yellow:
    "bg-amber-100/90 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 px-1 rounded",
  green:
    "bg-emerald-100/80 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 px-1 rounded",
  blue: "bg-blue-100/80 dark:bg-blue-500/20 text-blue-900 dark:text-blue-200 px-1 rounded",
  purple:
    "bg-purple-100/80 dark:bg-purple-500/20 text-purple-900 dark:text-purple-200 px-1 rounded",
  grey: "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-1 rounded",
  gray: "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-1 rounded",
};

function CardMentionLink({
  cardId,
  label,
  preview,
  onCardLinkClick,
}: {
  cardId: string;
  label: string;
  preview?: CardPreviewMeta;
  onCardLinkClick?: (cardId: string) => void;
}) {
  const [hovered, setHovered] = useState(false);

  if (!preview) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-zinc-200/80 bg-zinc-100/70 px-1.5 py-0.5 text-[0.9em] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
        title="该卡片未在当前公开白板中分享"
      >
        <Lock className="h-3 w-3 opacity-70" />
        <span>{label || "未公开卡片"}</span>
      </span>
    );
  }

  const handleClick = (e: React.MouseEvent) => {
    if (onCardLinkClick && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      onCardLinkClick(cardId);
    }
  };

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link
        href={`/notes/${cardId}`}
        onClick={handleClick}
        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[0.92em] font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
      >
        <FileText className="h-3.5 w-3.5 text-zinc-400" />
        <span>{label || preview.title}</span>
      </Link>

      {hovered && (
        <span className="pointer-events-none absolute bottom-full left-0 z-50 mb-2 block w-72 rounded-xl border border-zinc-200 bg-white/95 p-3 text-left shadow-xl backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95">
          <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {preview.title}
          </span>
          {preview.excerpt && (
            <span className="mt-1 line-clamp-3 block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {preview.excerpt}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const highlighted = useMemo(() => {
    try {
      if (language && hljs.getLanguage(language)) {
        return hljs.highlight(code, { language }).value;
      }
      return hljs.highlightAuto(code).value;
    } catch {
      return code
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="group relative my-4 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/70">
      <div className="flex items-center justify-between border-b border-zinc-200/80 px-3.5 py-1.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span className="font-mono uppercase tracking-wider">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-zinc-500 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span>已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed font-mono">
        <code
          className="hljs"
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      </pre>
    </div>
  );
}

function ImageBlock({
  src,
  alt,
  width,
  alignment,
}: {
  src: string | null;
  alt?: string | null;
  width?: string | number | null;
  alignment?: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  if (!src || failed) {
    return (
      <div className="my-4 flex items-center gap-2.5 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-4 py-3 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
        <ImageOff className="h-4 w-4 shrink-0 opacity-70" />
        <span>
          {src
            ? "图片加载失败（可能受防盗链或权限限制）"
            : "该图片托管于 Heptabase 私有附件，公开白板暂不支持直链展示"}
        </span>
      </div>
    );
  }

  const alignClass =
    alignment === "left"
      ? "mr-auto"
      : alignment === "right"
        ? "ml-auto"
        : "mx-auto";

  const style: React.CSSProperties = {};
  if (width) {
    style.width = typeof width === "number" ? `${width}px` : width;
    style.maxWidth = "100%";
  }

  return (
    <>
      <figure className="my-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt || ""}
          style={style}
          onClick={() => setZoomed(true)}
          onError={() => setFailed(true)}
          className={`${alignClass} block max-h-[560px] cursor-zoom-in rounded-xl border border-zinc-200/80 object-contain transition-opacity hover:opacity-95 dark:border-zinc-800`}
        />
        {alt && (
          <figcaption className="mt-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
            {alt}
          </figcaption>
        )}
      </figure>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt || ""}
            className="max-h-[90vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
}

function ToggleBlock({
  defaultOpen,
  summary,
  children,
}: {
  defaultOpen: boolean;
  summary: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="my-2 rounded-lg border border-zinc-200/70 bg-zinc-50/40 dark:border-zinc-800/70 dark:bg-zinc-900/30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100/60 dark:text-zinc-200 dark:hover:bg-zinc-800/40"
      >
        <ChevronRight
          className={`mt-0.5 h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
            open ? "rotate-90" : ""
          }`}
        />
        <span className="flex-1">{summary}</span>
      </button>
      {open && (
        <div className="border-t border-zinc-200/60 px-4 py-2.5 pl-9 dark:border-zinc-800/60">
          {children}
        </div>
      )}
    </div>
  );
}

function renderMath(latex: string, displayMode: boolean) {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
    });
  } catch {
    return latex;
  }
}

export function HeptabaseRenderer({
  doc,
  cardId,
  headings = [],
  cardsPreviewMap,
  mentionMap,
  skipFirstH1 = true,
  onCardLinkClick,
}: HeptabaseRendererProps) {
  let headingIdx = 0;
  let skippedFirstH1 = false;

  const renderMarks = (
    text: string,
    marks: PMMark[] | undefined,
    key: string
  ): React.ReactNode => {
    if (!marks || marks.length === 0) return text;

    return marks.reduce<React.ReactNode>((acc, mark, idx) => {
      const mKey = `${key}-m-${idx}`;
      switch (mark.type) {
        case "strong":
          return (
            <strong
              key={mKey}
              className="font-semibold text-zinc-950 dark:text-zinc-50"
            >
              {acc}
            </strong>
          );
        case "em":
          return (
            <em key={mKey} className="italic">
              {acc}
            </em>
          );
        case "strike":
          return (
            <del key={mKey} className="text-zinc-400 line-through">
              {acc}
            </del>
          );
        case "underline":
          return (
            <u key={mKey} className="underline underline-offset-4">
              {acc}
            </u>
          );
        case "code":
          return (
            <code
              key={mKey}
              className="rounded-md border border-zinc-200/80 bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.86em] text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {acc}
            </code>
          );
        case "color": {
          const color = String(mark.attrs?.color || "").toLowerCase();
          const colorType = String(mark.attrs?.type || "text");
          const cls =
            colorType === "background"
              ? BG_COLOR_MAP[color] || BG_COLOR_MAP.yellow
              : TEXT_COLOR_MAP[color] || "";
          return (
            <span key={mKey} className={cls}>
              {acc}
            </span>
          );
        }
        case "link": {
          const href = (mark.attrs?.href as string) || "";
          const internalHref =
            (mark.attrs?.["data-internal-href"] as string) || null;
          const cardId = extractCardLinkFromHref(href, internalHref);
          if (cardId) {
            return (
              <CardMentionLink
                key={mKey}
                cardId={cardId}
                label={typeof acc === "string" ? acc : text}
                preview={cardsPreviewMap[cardId]}
                onCardLinkClick={onCardLinkClick}
              />
            );
          }
          return (
            <a
              key={mKey}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-baseline gap-0.5 font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 transition-colors hover:decoration-zinc-900 dark:text-zinc-100 dark:decoration-zinc-700 dark:hover:decoration-zinc-200"
            >
              <span>{acc}</span>
              <ExternalLink className="inline h-3 w-3 shrink-0 translate-y-[1px] opacity-50" />
            </a>
          );
        }
        default:
          return acc;
      }
    }, text);
  };

  const renderNodes = (
    nodes: PMNode[] | undefined,
    pathPrefix: string,
    isTopLevel = false
  ): React.ReactNode => {
    if (!nodes || nodes.length === 0) return null;

    let numberedCounter = 0;

    return nodes.map((node, index) => {
      const key = `${pathPrefix}-${index}`;

      if (node.type !== "numbered_list_item") {
        numberedCounter = 0;
      }

      switch (node.type) {
        case "heading": {
          const level = Math.min(6, Math.max(1, Number(node.attrs?.level || 1)));
          if (isTopLevel && skipFirstH1 && level === 1 && !skippedFirstH1) {
            skippedFirstH1 = true;
            return null;
          }

          let anchorId: string | undefined;
          if (level >= 2 && level <= 4) {
            anchorId = headings[headingIdx]?.id;
            headingIdx += 1;
          }

          const children = renderNodes(node.content, key);
          if (level === 1) {
            return (
              <h1
                key={key}
                className="mt-8 mb-4 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                {children}
              </h1>
            );
          }
          if (level === 2) {
            return (
              <h2
                key={key}
                id={anchorId}
                className="mt-8 mb-3 scroll-mt-24 border-b border-zinc-200/70 pb-2 text-xl font-semibold tracking-tight text-zinc-950 dark:border-zinc-800/70 dark:text-zinc-50"
              >
                {children}
              </h2>
            );
          }
          if (level === 3) {
            return (
              <h3
                key={key}
                id={anchorId}
                className="mt-6 mb-2 scroll-mt-24 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
              >
                {children}
              </h3>
            );
          }
          return (
            <h4
              key={key}
              id={anchorId}
              className="mt-5 mb-2 scroll-mt-24 text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {children}
            </h4>
          );
        }

        case "paragraph": {
          if (!node.content || node.content.length === 0) {
            return <div key={key} className="h-3" />;
          }
          return (
            <p
              key={key}
              className="my-3 text-[15.5px] leading-[1.8] text-zinc-700 dark:text-zinc-300"
            >
              {renderNodes(node.content, key)}
            </p>
          );
        }

        case "text": {
          const text = node.text || "";
          if (text.includes("{HTML}")) return null;
          return (
            <React.Fragment key={key}>
              {renderMarks(text, node.marks, key)}
            </React.Fragment>
          );
        }

        case "hard_break":
          return <br key={key} />;

        case "card": {
          const cardId = String(node.attrs?.cardId || "");
          const rawTitle = node.attrs?.cardTitle as string | undefined;
          const label =
            (rawTitle && rawTitle !== "Invalid card" ? rawTitle : "") ||
            cardsPreviewMap[cardId]?.title ||
            mentionMap[cardId] ||
            "未命名卡片";
          return (
            <CardMentionLink
              key={key}
              cardId={cardId}
              label={label}
              preview={cardsPreviewMap[cardId]}
              onCardLinkClick={onCardLinkClick}
            />
          );
        }

        case "whiteboard": {
          const name = String(node.attrs?.whiteboardName || "Whiteboard");
          return (
            <span
              key={key}
              className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {name}
            </span>
          );
        }

        case "bullet_list_item": {
          return (
            <div key={key} className="my-1.5 flex items-start gap-2.5 pl-1">
              <span className="mt-[0.68rem] h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-500" />
              <div className="min-w-0 flex-1 [&>p:first-child]:my-0 [&>p]:my-1.5">
                {renderNodes(node.content, key)}
              </div>
            </div>
          );
        }

        case "numbered_list_item": {
          numberedCounter += 1;
          const num =
            typeof node.attrs?.order === "number"
              ? node.attrs.order
              : numberedCounter;
          return (
            <div key={key} className="my-1.5 flex items-start gap-2.5 pl-1">
              <span className="mt-[0.1rem] min-w-[1.25rem] shrink-0 font-mono text-sm text-zinc-400 dark:text-zinc-500">
                {num}.
              </span>
              <div className="min-w-0 flex-1 [&>p:first-child]:my-0 [&>p]:my-1.5">
                {renderNodes(node.content, key)}
              </div>
            </div>
          );
        }

        case "toggle_list_item": {
          const [firstChild, ...restChildren] = node.content || [];
          const defaultOpen = node.attrs?.folded === false;
          return (
            <ToggleBlock
              key={key}
              defaultOpen={defaultOpen}
              summary={
                firstChild ? (
                  <span className="[&>p]:my-0">
                    {renderNodes([firstChild], `${key}-sum`)}
                  </span>
                ) : (
                  "展开详情"
                )
              }
            >
              {restChildren.length > 0 ? (
                renderNodes(restChildren, `${key}-body`)
              ) : (
                <span className="text-xs text-zinc-400">暂无内容</span>
              )}
            </ToggleBlock>
          );
        }

        case "todo_list_item": {
          const checked = Boolean(node.attrs?.checked);
          return (
            <div key={key} className="my-1.5 flex items-start gap-2.5 pl-1">
              <span
                className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  checked
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-300 dark:border-zinc-700"
                }`}
              >
                {checked && <Check className="h-3 w-3" />}
              </span>
              <div
                className={`min-w-0 flex-1 [&>p:first-child]:my-0 ${
                  checked ? "text-zinc-400 line-through" : ""
                }`}
              >
                {renderNodes(node.content, key)}
              </div>
            </div>
          );
        }

        case "bullet_list":
          return (
            <ul key={key} className="my-3 list-disc space-y-1 pl-6">
              {renderNodes(node.content, key)}
            </ul>
          );

        case "ordered_list":
          return (
            <ol key={key} className="my-3 list-decimal space-y-1 pl-6">
              {renderNodes(node.content, key)}
            </ol>
          );

        case "list_item":
          return (
            <li key={key} className="[&>p]:my-1">
              {renderNodes(node.content, key)}
            </li>
          );

        case "blockquote":
          return (
            <blockquote
              key={key}
              className="my-4 border-l-2 border-zinc-300 pl-4 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400 [&>p]:my-1.5"
            >
              {renderNodes(node.content, key)}
            </blockquote>
          );

        case "horizontal_rule":
          return (
            <hr
              key={key}
              className="my-7 border-t border-zinc-200 dark:border-zinc-800"
            />
          );

        case "code_block": {
          const lang = String(node.attrs?.params || "").trim();
          const codeText = (node.content || [])
            .map((c) => c.text || "")
            .join("");

          if (lang === "html" && codeText.includes("{HTML}")) {
            return (
              <div
                key={key}
                className="my-4 overflow-hidden rounded-xl"
                dangerouslySetInnerHTML={{
                  __html: codeText.replace("{HTML}", ""),
                }}
              />
            );
          }

          return <CodeBlock key={key} code={codeText} language={lang} />;
        }

        case "image": {
          const rawSrc = (node.attrs?.src as string | null) || null;
          const fileId = (node.attrs?.fileId as string | null) || null;
          const query = cardId ? `?cardId=${encodeURIComponent(cardId)}` : "";
          const src =
            rawSrc ||
            (fileId
              ? `/api/heptabase-file/${encodeURIComponent(fileId)}${query}`
              : null);
          const alt = (node.attrs?.alt as string | null) || null;
          const width = (node.attrs?.width as string | number | null) || null;
          const alignment = (node.attrs?.alignment as string | null) || null;
          return (
            <ImageBlock
              key={key}
              src={src}
              alt={alt}
              width={width}
              alignment={alignment}
            />
          );
        }

        case "video": {
          const url = String(node.attrs?.url || "");
          if (!url) return null;
          return (
            <div key={key} className="my-4 overflow-hidden rounded-xl">
              <video src={url} controls className="w-full rounded-xl" />
            </div>
          );
        }

        case "table":
          return (
            <div
              key={key}
              className="my-5 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800"
            >
              <table className="w-full border-collapse text-left text-sm">
                <tbody>{renderNodes(node.content, key)}</tbody>
              </table>
            </div>
          );

        case "table_row":
          return (
            <tr
              key={key}
              className="border-b border-zinc-200 last:border-b-0 dark:border-zinc-800"
            >
              {renderNodes(node.content, key)}
            </tr>
          );

        case "table_header":
          return (
            <th
              key={key}
              className="border-r border-zinc-200 bg-zinc-50 px-3.5 py-2 font-semibold text-zinc-900 last:border-r-0 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-100 [&>p]:my-0"
            >
              {renderNodes(node.content, key)}
            </th>
          );

        case "table_cell":
          return (
            <td
              key={key}
              className="border-r border-zinc-200 px-3.5 py-2 text-zinc-700 last:border-r-0 dark:border-zinc-800 dark:text-zinc-300 [&>p]:my-0"
            >
              {renderNodes(node.content, key)}
            </td>
          );

        case "math_inline": {
          const latex = (node.content || []).map((c) => c.text || "").join("");
          return (
            <span
              key={key}
              dangerouslySetInnerHTML={{ __html: renderMath(latex, false) }}
            />
          );
        }

        case "math_display": {
          const latex = (node.content || []).map((c) => c.text || "").join("");
          return (
            <div
              key={key}
              className="my-4 overflow-x-auto py-2 text-center"
              dangerouslySetInnerHTML={{ __html: renderMath(latex, true) }}
            />
          );
        }

        case "sketch": {
          const h =
            typeof node.attrs?.height === "number" ? node.attrs.height : 240;
          const strokes = Array.isArray(node.attrs?.strokes)
            ? (node.attrs.strokes as RawSketchStroke[])
            : [];
          return <SketchBlock key={key} height={h} strokes={strokes} />;
        }

        default: {
          if (node.content) {
            return (
              <div key={key}>{renderNodes(node.content, key)}</div>
            );
          }
          return null;
        }
      }
    });
  };

  return (
    <div className="heptabase-content">
      {renderNodes(doc.content, "root", true)}
    </div>
  );
}
