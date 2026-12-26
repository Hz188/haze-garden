"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, Search, X } from "lucide-react";
import { formatDate } from "@/lib/date";

export interface SearchableCard {
  id: string;
  title: string;
  excerpt: string;
  plainText: string;
  lastEditedTime: string;
}

interface CommandSearchProps {
  cards: SearchableCard[];
}

export function CommandSearch({ cards }: CommandSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards.slice(0, 8);
    return cards
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.plainText.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [cards, query]);

  const handleSelect = (id: string) => {
    setOpen(false);
    setQuery("");
    router.push(`/notes/${id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev + 1) % results.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex].id);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setActiveIndex(0);
        }}
        className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50/80 px-2.5 py-1.5 text-xs text-zinc-500 transition-[color,border-color,transform] duration-150 ease-[var(--ease-out)] hover:border-zinc-300 hover:text-zinc-900 active:scale-[0.97] dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
        aria-label="搜索笔记"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">搜索笔记...</span>
        <kbd className="hidden rounded border border-zinc-200 bg-white px-1 py-0.5 font-mono text-[10px] text-zinc-400 dark:border-zinc-700 dark:bg-zinc-950 sm:inline">
          ⌘K
        </kbd>
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[14vh] backdrop-blur-xs"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
                <Search className="h-4 w-4 shrink-0 text-zinc-400" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="搜索标题、正文或分区..."
                  className="w-full bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="清除搜索"
                    className="rounded p-0.5 text-zinc-400 transition-[color,transform] duration-150 ease-[var(--ease-out)] hover:text-zinc-700 active:scale-[0.92] dark:hover:text-zinc-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="max-h-[55vh] overflow-y-auto p-2">
                {results.length === 0 ? (
                  <div className="py-10 text-center text-sm text-zinc-400">
                    没有找到匹配的卡片
                  </div>
                ) : (
                  <ul className="space-y-0.5">
                    {results.map((item, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => handleSelect(item.id)}
                            className={`flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                              isActive
                                ? "bg-zinc-100 dark:bg-zinc-900"
                                : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <FileText className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                  {item.title}
                                </span>
                              </div>
                              {item.excerpt && (
                                <p className="mt-1 line-clamp-1 pl-5 text-xs text-zinc-500 dark:text-zinc-400">
                                  {item.excerpt}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5 pt-0.5 text-[11px] text-zinc-400">
                              <span className="font-mono tabular-nums">
                                {formatDate(item.lastEditedTime)}
                              </span>
                              <ArrowRight
                                aria-hidden="true"
                                className={`h-3.5 w-3.5 transition-opacity duration-100 ${
                                  isActive ? "opacity-100" : "opacity-0"
                                }`}
                              />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-zinc-200 px-4 py-2 text-[11px] text-zinc-400 dark:border-zinc-800">
                <span>↑↓ 选择 · Enter 打开 · Esc 关闭</span>
                <span className="tabular-nums">共 {results.length} 条结果</span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
