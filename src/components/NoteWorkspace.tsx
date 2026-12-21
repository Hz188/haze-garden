"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookMarked,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderTree,
  Hash,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import { CardHeading, SeriesItem } from "@/lib/heptabase/types";
import { GraphNeighbor, LocalGraph } from "./LocalGraph";

export interface SidebarNoteItem {
  id: string;
  title: string;
  cluster: string;
  seriesId: string | null;
  seriesOrder: number | null;
  tags: string[];
  lastEditedTime: string;
  backlinkCount: number;
}

interface NoteWorkspaceProps {
  currentId: string;
  currentTitle: string;
  allNotes: SidebarNoteItem[];
  allSeries: SeriesItem[];
  allTags: { name: string; count: number }[];
  headings: CardHeading[];
  neighbors: GraphNeighbor[];
  children: React.ReactNode;
}

const CLUSTER_ORDER = ["核心索引", "关联笔记", "独立随笔"];

export function NoteWorkspace({
  currentId,
  currentTitle,
  allNotes,
  allSeries,
  allTags,
  headings,
  neighbors,
  children,
}: NoteWorkspaceProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewMode, setViewMode] = useState<"cluster" | "all">("cluster");
  const [filterText, setFilterText] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("haze_sidebar_open");
      if (saved === "false") setSidebarOpen(false);
    } catch {
      // ignore
    }
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("haze_sidebar_open", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const notesById = useMemo(() => {
    const map: Record<string, SidebarNoteItem> = {};
    for (const n of allNotes) map[n.id] = n;
    return map;
  }, [allNotes]);

  const filteredNotes = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return allNotes.filter((n) => {
      if (selectedTag && !n.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.cluster.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allNotes, filterText, selectedTag]);

  const filteredIdSet = useMemo(
    () => new Set(filteredNotes.map((n) => n.id)),
    [filteredNotes]
  );

  // Non-series notes grouped by fallback cluster
  const standaloneClusters = useMemo(() => {
    const map = new Map<string, SidebarNoteItem[]>();
    for (const note of filteredNotes) {
      if (note.seriesId) continue;
      const arr = map.get(note.cluster) || [];
      arr.push(note);
      map.set(note.cluster, arr);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ia = CLUSTER_ORDER.indexOf(a);
      const ib = CLUSTER_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, "zh-CN");
    });
  }, [filteredNotes]);

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="flex items-start gap-6 lg:gap-8">
        {/* Left Knowledge-Base Explorer Sidebar */}
        {sidebarOpen && (
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 flex-col border-r border-zinc-200/80 py-6 pr-4 dark:border-zinc-800/80 lg:flex">
            {/* Sidebar Header */}
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                <FolderTree className="h-3.5 w-3.5 text-zinc-400" />
                <span>知识库目录</span>
                <span className="font-mono text-[11px] font-normal text-zinc-400">
                  ({allNotes.length})
                </span>
              </div>
              <button
                type="button"
                onClick={toggleSidebar}
                title="收起左侧栏，进入专注阅读"
                className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Filter Input */}
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="筛选笔记、专栏或标签..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50/70 py-1.5 pl-8 pr-2.5 text-xs text-zinc-900 outline-none transition-colors focus:border-zinc-400 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-100 dark:focus:border-zinc-600 dark:focus:bg-zinc-950"
              />
            </div>

            {/* Mode Switcher */}
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-0.5 text-[11px] dark:border-zinc-800/80 dark:bg-zinc-900/50">
              <button
                type="button"
                onClick={() => setViewMode("cluster")}
                className={`rounded-md py-1 font-medium transition-colors ${
                  viewMode === "cluster"
                    ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                专栏与分类
              </button>
              <button
                type="button"
                onClick={() => setViewMode("all")}
                className={`rounded-md py-1 font-medium transition-colors ${
                  viewMode === "all"
                    ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                最近更新
              </button>
            </div>

            {/* Optional Hashtag Pills */}
            {allTags.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1">
                {selectedTag && (
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className="inline-flex items-center gap-0.5 rounded-md bg-zinc-900 px-1.5 py-0.5 text-[10.5px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-950"
                  >
                    #{selectedTag} ×
                  </button>
                )}
                {allTags
                  .filter((t) => t.name !== selectedTag)
                  .slice(0, 8)
                  .map((t) => (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setSelectedTag(t.name)}
                      className="inline-flex items-center gap-0.5 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[10.5px] text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
                    >
                      <Hash className="h-2.5 w-2.5" />
                      {t.name}
                    </button>
                  ))}
              </div>
            )}

            {/* Scrollable Two-Level Tree */}
            <div className="flex-1 overflow-y-auto pr-1">
              {filteredNotes.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-400">
                  无匹配笔记
                </p>
              ) : viewMode === "all" ? (
                <ul className="space-y-0.5">
                  {filteredNotes.map((note) => {
                    const active = note.id === currentId;
                    return (
                      <li key={note.id}>
                        <Link
                          href={`/notes/${note.id}`}
                          className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                            active
                              ? "bg-zinc-100 font-semibold text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50"
                              : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900/50 dark:hover:text-zinc-100"
                          }`}
                        >
                          <FileText className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          <span className="truncate">{note.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="space-y-4">
                  {/* Level-1 Series (with optional Level-2 Section modules) */}
                  {allSeries.map((s) => {
                    const visibleIds = s.cardIds.filter((id) =>
                      filteredIdSet.has(id)
                    );
                    if (visibleIds.length === 0) return null;
                    const sKey = `series-${s.id}`;
                    const collapsed = Boolean(collapsedGroups[sKey]);

                    return (
                      <div key={s.id}>
                        <div className="mb-1 flex items-center justify-between gap-1 px-1 py-1">
                          <button
                            type="button"
                            onClick={() => toggleGroup(sKey)}
                            className="flex min-w-0 flex-1 items-center gap-1 text-left text-[11px] font-semibold text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50"
                          >
                            {collapsed ? (
                              <ChevronRight className="h-3 w-3 shrink-0 text-zinc-400" />
                            ) : (
                              <ChevronDown className="h-3 w-3 shrink-0 text-zinc-400" />
                            )}
                            <BookMarked className="h-3 w-3 shrink-0 text-zinc-400" />
                            <span className="truncate">{s.title}</span>
                          </button>
                          <Link
                            href={`/series/${s.id}`}
                            title="查看专栏主页"
                            className="shrink-0 font-mono text-[10.5px] text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                          >
                            {visibleIds.length}
                          </Link>
                        </div>

                        {!collapsed && (
                          <div className="ml-2 space-y-2 border-l border-zinc-200/80 pl-2.5 dark:border-zinc-800/80">
                            {s.groups.map((grp) => {
                              const grpVisible = grp.cardIds.filter((id) =>
                                filteredIdSet.has(id)
                              );
                              if (grpVisible.length === 0) return null;

                              return (
                                <div key={grp.id}>
                                  {grp.title && (
                                    <div className="mb-1 px-2 pt-1 text-[10.5px] font-medium text-zinc-400">
                                      {grp.title}
                                    </div>
                                  )}
                                  <ul className="space-y-0.5">
                                    {grpVisible.map((cardId) => {
                                      const note = notesById[cardId];
                                      if (!note) return null;
                                      const active = note.id === currentId;
                                      return (
                                        <li key={note.id}>
                                          <Link
                                            href={`/notes/${note.id}`}
                                            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                                              active
                                                ? "bg-zinc-100 font-semibold text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50"
                                                : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900/50 dark:hover:text-zinc-100"
                                            }`}
                                          >
                                            <span className="font-mono text-[10px] text-zinc-400">
                                              {String(
                                                note.seriesOrder || 1
                                              ).padStart(2, "0")}
                                            </span>
                                            <span className="truncate">
                                              {note.title}
                                            </span>
                                          </Link>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Standalone Clustered Notes */}
                  {standaloneClusters.map(([clusterName, items]) => {
                    const cKey = `cluster-${clusterName}`;
                    const collapsed = Boolean(collapsedGroups[cKey]);
                    return (
                      <div key={clusterName}>
                        <button
                          type="button"
                          onClick={() => toggleGroup(cKey)}
                          className="mb-1 flex w-full items-center justify-between rounded-md px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 transition-colors hover:text-zinc-700 dark:hover:text-zinc-200"
                        >
                          <span className="flex items-center gap-1">
                            {collapsed ? (
                              <ChevronRight className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                            <span>{clusterName}</span>
                          </span>
                          <span className="font-mono font-normal">
                            {items.length}
                          </span>
                        </button>

                        {!collapsed && (
                          <ul className="space-y-0.5">
                            {items.map((note) => {
                              const active = note.id === currentId;
                              return (
                                <li key={note.id}>
                                  <Link
                                    href={`/notes/${note.id}`}
                                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                                      active
                                        ? "bg-zinc-100 font-semibold text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50"
                                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900/50 dark:hover:text-zinc-100"
                                    }`}
                                  >
                                    <FileText className="h-3.5 w-3.5 shrink-0 opacity-60" />
                                    <span className="truncate">
                                      {note.title}
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Center Reading Column */}
        <div className="min-w-0 flex-1 py-8 sm:py-10">
          <div className="mx-auto max-w-[700px]">
            {!sidebarOpen && (
              <div className="mb-4 hidden lg:block">
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-50"
                >
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                  <span>展开知识库目录</span>
                </button>
              </div>
            )}
            {children}
          </div>
        </div>

        {/* Right Context Sidebar: Local Graph + Minimal Borderless TOC */}
        <aside className="sticky top-20 hidden w-64 shrink-0 space-y-6 py-2 xl:block">
          <LocalGraph currentTitle={currentTitle} neighbors={neighbors} />

          {headings.length >= 2 && (
            <div className="border-l border-zinc-200/90 pl-3.5 dark:border-zinc-800/90">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <List className="h-3.5 w-3.5" />
                <span>目录大纲</span>
              </div>
              <nav className="space-y-1.5 text-xs">
                {headings.map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    style={{ paddingLeft: `${(h.level - 2) * 12}px` }}
                    className="block truncate py-0.5 text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
