import React from "react";
import Link from "next/link";
import { Rss } from "lucide-react";
import { siteConfig } from "@/config/site";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-zinc-200/80 py-8 dark:border-zinc-800/80">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-500 dark:text-zinc-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <span>
            © {year} {siteConfig.author.name}
          </span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span>Powered by Heptabase & Next.js</span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href={`/notes/${siteConfig.specialCards.about}`}
            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            About
          </Link>
          <Link
            href={`/notes/${siteConfig.specialCards.links}`}
            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Links
          </Link>
          <a
            href="/feed.xml"
            className="inline-flex items-center gap-1 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <Rss className="h-3.5 w-3.5" />
            <span>RSS</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
