"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Link2,
  X,
} from "lucide-react";
import { GardenCard } from "@/lib/heptabase/types";
import { formatDate } from "@/lib/date";
import { CardPreviewMeta, HeptabaseRenderer } from "./HeptabaseRenderer";

interface StackedGardenProps {
  cardsById: Record<string, GardenCard>;
  mentionMap: Record<string, string>;
  defaultCardId: string;
}

export function StackedGarden({
  cardsById,
  mentionMap,
  defaultCardId,
}: StackedGardenProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const initialStack = useMemo(() => {
    const raw = searchParams.get("stack");
    if (!raw) return defaultCardId ? [defaultCardId] : [];
    const ids = raw
      .split(",")
      .map((s) => s.trim())
      .filter((id) => Boolean(cardsById[id]));
    return ids.length > 0 ? ids : defaultCardId ? [defaultCardId] : [];
  }, [searchParams, cardsById, defaultCardId]);

  const [stack, setStack] = useState<string[]>(initialStack);

  useEffect(() => {
    setStack(initialStack);
  }, [initialStack]);

  const cardsPreviewMap = useMemo(() => {
    const map: Record<string, CardPreviewMeta> = {};
    for (const [id, card] of Object.entries(cardsById)) {
      map[id] = {
        id: card.id,
        title: card.title,
        excerpt: card.excerpt,
        lastEditedTime: card.lastEditedTime,
      };
    }
    return map;
  }, [cardsById]);

  const syncUrl = (nextStack: string[]) => {
    const params = new URLSearchParams();
    if (nextStack.length > 0) {
      params.set("stack", nextStack.join(","));
    }
    router.replace(`/garden?${params.toString()}`, { scroll: false });
  };

  const openCardFromPane = (sourceIndex: number, targetId: string) => {
    if (!cardsById[targetId]) return;
    const existingIdx = stack.indexOf(targetId);
    if (existingIdx !== -1) {
      // Scroll smoothly to existing pane
      const container = scrollContainerRef.current;
      const paneEl = container?.children[existingIdx] as HTMLElement | undefined;
      paneEl?.scrollIntoView({ behavior: "smooth", inline: "center" });
      return;
    }

    // Andy Matuschak style: slice everything after source pane and push target
    const nextStack = [...stack.slice(0, sourceIndex + 1), targetId];
    setStack(nextStack);
    syncUrl(nextStack);

    requestAnimationFrame(() => {
      const container = scrollContainerRef.current;
      if (container) {
        container.scrollTo({
          left: container.scrollWidth,
          behavior: "smooth",
        });
      }
    });
  };

  const closePane = (index: number) => {
    if (stack.length <= 1) return;
    const nextStack = stack.filter((_, i) => i !== index);
    setStack(nextStack);
    syncUrl(nextStack);
  };

  return (
    <div className="flex h-[calc(100svh-6.25rem)] flex-col bg-zinc-50/70 dark:bg-zinc-950 md:h-[calc(100svh-3.5625rem)]">
      {/* Compact stack breadcrumb bar */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 bg-white/90 px-4 py-2 text-xs dark:border-zinc-800/80 dark:bg-zinc-950/90">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="shrink-0 font-medium text-zinc-400">漫游路径:</span>
          {stack.map((id, idx) => {
            const card = cardsById[id];
            if (!card) return null;
            return (
              <React.Fragment key={id}>
                {idx > 0 && <span className="text-zinc-300 dark:text-zinc-700">/</span>}
                <button
                  type="button"
                  onClick={() => {
                    const paneEl = scrollContainerRef.current?.children[
                      idx
                    ] as HTMLElement | undefined;
                    paneEl?.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                    });
                  }}
                  className="shrink-0 rounded-md px-2 py-0.5 font-medium text-zinc-700 transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-zinc-100 active:scale-[0.97] dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                  {card.title}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <span className="hidden shrink-0 text-[11px] text-zinc-400 sm:inline">
          点击任意双链或反链将在右侧展开新卡片
        </span>
      </div>

      {/* Horizontal stacked panes */}
      <div
        ref={scrollContainerRef}
        className="flex flex-1 overflow-x-auto overflow-y-hidden"
      >
        {stack.map((cardId, idx) => {
          const card = cardsById[cardId];
          if (!card) return null;

          return (
            <section
              key={card.id}
              style={{
                left: `${idx * 40}px`,
              }}
              className="relative flex h-full w-full shrink-0 flex-col border-r border-zinc-200/90 bg-white shadow-[-8px_0_24px_-12px_rgba(0,0,0,0.08)] dark:border-zinc-800/90 dark:bg-zinc-950 dark:shadow-[-8px_0_24px_-12px_rgba(0,0,0,0.5)] md:sticky md:w-[620px]"
            >
              {/* Pane header */}
              <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-6 py-3 dark:border-zinc-900">
                <div className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
                  <span className="font-mono tabular-nums">#{idx + 1}</span>
                  <span>·</span>
                  <span className="truncate font-mono tabular-nums">
                    更新于 {formatDate(card.lastEditedTime)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/notes/${card.id}`}
                    title="切换到专注博客阅读模式"
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-500 transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-zinc-100 hover:text-zinc-900 active:scale-[0.97] dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>专注阅读</span>
                  </Link>
                  {stack.length > 1 && (
                    <button
                      type="button"
                      onClick={() => closePane(idx)}
                      className="rounded-md p-1 text-zinc-400 transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-zinc-100 hover:text-zinc-900 active:scale-[0.94] dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                      aria-label="关闭此卡片"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Pane scrollable body */}
              <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
                <h1 className="mb-4 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {card.title}
                </h1>

                <HeptabaseRenderer
                  doc={card.doc}
                  cardId={card.id}
                  headings={card.headings}
                  cardsPreviewMap={cardsPreviewMap}
                  mentionMap={mentionMap}
                  onCardLinkClick={(targetId) =>
                    openCardFromPane(idx, targetId)
                  }
                />

                {/* Backlinks inside pane */}
                <div className="mt-10 border-t border-zinc-200/80 pt-6 dark:border-zinc-800/80">
                  <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    <Link2 className="h-3.5 w-3.5" />
                    <span>反向链接 ({card.backlinks.length})</span>
                  </div>
                  {card.backlinks.length === 0 ? (
                    <p className="text-xs text-zinc-400">
                      暂无其他公开卡片链接到这里。
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {card.backlinks.map((bl) => (
                        <button
                          key={bl.id}
                          type="button"
                          onClick={() => openCardFromPane(idx, bl.id)}
                          className="group flex w-full items-start justify-between gap-2 rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-3 text-left transition-[border-color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.99] dark:border-zinc-800/70 dark:bg-zinc-900/30 dark:hover:border-zinc-600"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {bl.title}
                            </div>
                            {bl.excerpt && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                                {bl.excerpt}
                              </p>
                            )}
                          </div>
                          <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
