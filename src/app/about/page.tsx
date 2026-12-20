import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Layers,
  Link2,
  Mail,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { getGardenData } from "@/lib/heptabase/fetch";
import { formatDate } from "@/lib/date";
import {
  CardPreviewMeta,
  HeptabaseRenderer,
} from "@/components/HeptabaseRenderer";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "关于",
  description: `关于 ${siteConfig.author.name} 与 ${siteConfig.title}`,
};

export default async function AboutPage() {
  const garden = await getGardenData();

  const aboutCard =
    garden.cardsById[siteConfig.specialCards.about] ||
    garden.cards.find((c) => c.title.toLowerCase() === "about") ||
    null;

  const linksCard = garden.cardsById[siteConfig.specialCards.links] || null;

  const cardsPreviewMap: Record<string, CardPreviewMeta> = {};
  for (const c of garden.cards) {
    cardsPreviewMap[c.id] = {
      id: c.id,
      title: c.title,
      excerpt: c.excerpt,
      lastEditedTime: c.lastEditedTime,
    };
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      {/* Author Profile Header */}
      <section className="mb-10 rounded-2xl border border-zinc-200/80 bg-zinc-50/40 p-6 dark:border-zinc-800/80 dark:bg-zinc-900/30">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              {siteConfig.author.name}
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              {siteConfig.author.bio}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {siteConfig.author.github && (
              <a
                href={siteConfig.author.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-50"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.95c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.03 11.03 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>GitHub</span>
              </a>
            )}
            {siteConfig.author.twitter && (
              <a
                href={siteConfig.author.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-50"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>X / Twitter</span>
              </a>
            )}
            {siteConfig.author.email && (
              <a
                href={`mailto:${siteConfig.author.email}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-50"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Email</span>
              </a>
            )}
            {linksCard && (
              <Link
                href={`/notes/${linksCard.id}`}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-50"
              >
                <span>Links</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* About Card Content synced from Heptabase */}
      {aboutCard ? (
        <article>
          <div className="mb-6 flex items-center justify-between text-xs text-zinc-400">
            <span className="font-mono">
              同步自 Heptabase · 更新于 {formatDate(aboutCard.lastEditedTime)}
            </span>
            <Link
              href={`/garden?stack=${aboutCard.id}`}
              className="inline-flex items-center gap-1 text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>堆叠模式打开</span>
            </Link>
          </div>

          <HeptabaseRenderer
            doc={aboutCard.doc}
            cardId={aboutCard.id}
            headings={aboutCard.headings}
            cardsPreviewMap={cardsPreviewMap}
            mentionMap={garden.mentionMap}
          />

          {aboutCard.backlinks.length > 0 && (
            <section className="mt-14 border-t border-zinc-200/80 pt-8 dark:border-zinc-800/80">
              <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Link2 className="h-3.5 w-3.5" />
                <span>反向链接 ({aboutCard.backlinks.length})</span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {aboutCard.backlinks.map((bl) => (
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
            </section>
          )}
        </article>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          在 Heptabase 公开白板中创建名为 About 的卡片即可自动在此展示。
        </p>
      )}
    </main>
  );
}
