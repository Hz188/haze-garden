import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  Calendar,
  Clock,
  Layers,
  Link2,
  User,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { getGardenData } from "@/lib/heptabase/fetch";
import { formatDate } from "@/lib/date";
import {
  CardPreviewMeta,
  HeptabaseRenderer,
} from "@/components/HeptabaseRenderer";
import { ShareButton } from "@/components/ShareButton";
import { NoteWorkspace, SidebarNoteItem } from "@/components/NoteWorkspace";
import { GraphNeighbor } from "@/components/LocalGraph";

export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const garden = await getGardenData();
    return garden.cards.map((c) => ({ id: c.id }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const garden = await getGardenData();
  const card = garden.cardsById[id];
  if (!card) return { title: "未找到卡片" };
  return {
    title: card.title,
    description: card.excerpt || card.title,
  };
}

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const garden = await getGardenData();
  const card = garden.cardsById[id];

  if (!card) {
    notFound();
  }

  const cardsPreviewMap: Record<string, CardPreviewMeta> = {};
  const allNotes: SidebarNoteItem[] = [];
  for (const c of garden.cards) {
    cardsPreviewMap[c.id] = {
      id: c.id,
      title: c.title,
      excerpt: c.excerpt,
      lastEditedTime: c.lastEditedTime,
    };
    allNotes.push({
      id: c.id,
      title: c.title,
      cluster: c.cluster,
      seriesId: c.seriesId,
      seriesOrder: c.seriesOrder,
      tags: c.tags,
      lastEditedTime: c.lastEditedTime,
      backlinkCount: c.backlinks.length,
    });
  }

  // Series context (Prev / Next chapter navigation)
  const currentSeries = card.seriesId ? garden.seriesById[card.seriesId] : null;
  const seriesIndex = currentSeries
    ? currentSeries.cardIds.indexOf(card.id)
    : -1;
  const prevCard =
    currentSeries && seriesIndex > 0
      ? garden.cardsById[currentSeries.cardIds[seriesIndex - 1]]
      : null;
  const nextCard =
    currentSeries &&
    seriesIndex >= 0 &&
    seriesIndex < currentSeries.cardIds.length - 1
      ? garden.cardsById[currentSeries.cardIds[seriesIndex + 1]]
      : null;

  // Build Local Graph neighbors
  const neighborMap = new Map<string, GraphNeighbor>();
  for (const outId of card.outboundLinks) {
    const target = garden.cardsById[outId];
    if (target && outId !== card.id) {
      neighborMap.set(outId, {
        id: outId,
        title: target.title,
        relation: "outbound",
      });
    }
  }
  for (const bl of card.backlinks) {
    const existing = neighborMap.get(bl.id);
    if (existing) {
      existing.relation = "both";
    } else if (bl.id !== card.id) {
      neighborMap.set(bl.id, {
        id: bl.id,
        title: bl.title,
        relation: "backlink",
      });
    }
  }
  const neighbors = Array.from(neighborMap.values());

  return (
    <NoteWorkspace
      currentId={card.id}
      currentTitle={card.title}
      allNotes={allNotes}
      allSeries={garden.series}
      allTags={garden.tags}
      headings={card.headings}
      neighbors={neighbors}
    >
      {/* Top action bar */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        {currentSeries ? (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Link
              href="/series"
              className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              专栏
            </Link>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <Link
              href={`/series/${currentSeries.id}`}
              className="font-medium text-zinc-800 transition-colors hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-zinc-50"
            >
              {currentSeries.title}
            </Link>
            {card.seriesModuleTitle && (
              <>
                <span className="text-zinc-300 dark:text-zinc-700">/</span>
                <span>{card.seriesModuleTitle}</span>
              </>
            )}
            <span className="ml-1 rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10.5px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
              {seriesIndex + 1} / {currentSeries.cardIds.length}
            </span>
          </div>
        ) : (
          <Link
            href="/notes"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>返回文章列表</span>
          </Link>
        )}

        <div className="flex items-center gap-2">
          <Link
            href={`/garden?stack=${card.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-50"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>在堆叠模式中漫游</span>
          </Link>
          <ShareButton path={`/notes/${card.id}`} />
        </div>
      </div>

      {/* Main Article */}
      <article>
        <header className="mb-8 border-b border-zinc-200/80 pb-6 dark:border-zinc-800/80">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {currentSeries ? (
              <Link
                href={`/series/${currentSeries.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                <BookMarked className="h-3 w-3" />
                <span>{currentSeries.title}</span>
              </Link>
            ) : (
              <span className="inline-block rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                {card.cluster}
              </span>
            )}
            {card.tags.map((tag) => (
              <span
                key={tag}
                className="inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
              >
                #{tag}
              </span>
            ))}
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {card.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              创建于 {formatDate(card.createdTime)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              更新于 {formatDate(card.lastEditedTime)}
            </span>
            <span>
              {card.wordCount} 字 · 约 {card.readingMinutes} 分钟阅读
            </span>
          </div>
        </header>

        <HeptabaseRenderer
          doc={card.doc}
          cardId={card.id}
          headings={card.headings}
          cardsPreviewMap={cardsPreviewMap}
          mentionMap={garden.mentionMap}
        />

        {/* Series Prev / Next Navigation */}
        {currentSeries && (prevCard || nextCard) && (
          <nav
            aria-label="专栏上下篇导航"
            className="mt-12 grid gap-3 border-t border-zinc-200/80 pt-8 dark:border-zinc-800/80 sm:grid-cols-2"
          >
            {prevCard ? (
              <Link
                href={`/notes/${prevCard.id}`}
                className="group rounded-xl border border-zinc-200/80 bg-white p-4 transition-colors hover:border-zinc-400 dark:border-zinc-800/80 dark:bg-zinc-950 dark:hover:border-zinc-600"
              >
                <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                  <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
                  <span>上一篇</span>
                </div>
                <div className="mt-1 truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {prevCard.title}
                </div>
              </Link>
            ) : (
              <div />
            )}

            {nextCard ? (
              <Link
                href={`/notes/${nextCard.id}`}
                className="group rounded-xl border border-zinc-200/80 bg-white p-4 text-right transition-colors hover:border-zinc-400 dark:border-zinc-800/80 dark:bg-zinc-950 dark:hover:border-zinc-600"
              >
                <div className="flex items-center justify-end gap-1 text-[11px] text-zinc-400">
                  <span>下一篇</span>
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="mt-1 truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {nextCard.title}
                </div>
              </Link>
            ) : (
              <div />
            )}
          </nav>
        )}

        {/* Author Card at bottom of article */}
        <section className="mt-10 rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-5 dark:border-zinc-800/80 dark:bg-zinc-900/30">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                <User className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {siteConfig.author.name}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {siteConfig.author.bio}
                </p>
              </div>
            </div>
            <Link
              href="/about"
              className="inline-flex shrink-0 items-center gap-1 self-start rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600 sm:self-center"
            >
              <span>关于作者</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Backlinks Section */}
        <section className="mt-12 border-t border-zinc-200/80 pt-8 dark:border-zinc-800/80">
          <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Link2 className="h-3.5 w-3.5" />
            <span>反向链接 · Links to this page ({card.backlinks.length})</span>
          </h2>

          {card.backlinks.length === 0 ? (
            <p className="text-sm text-zinc-400">
              暂无其他公开卡片链接到当前页面。
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {card.backlinks.map((bl) => (
                <Link
                  key={bl.id}
                  href={`/notes/${bl.id}`}
                  className="group rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-4 transition-colors hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-800/80 dark:bg-zinc-900/30 dark:hover:border-zinc-600"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {bl.title}
                    </h3>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  {bl.excerpt && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {bl.excerpt}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      </article>
    </NoteWorkspace>
  );
}
