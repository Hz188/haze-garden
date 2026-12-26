"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Activity,
  BookMarked,
  BookOpen,
  Clock,
  Layers,
  Moon,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { CommandSearch, SearchableCard } from "./CommandSearch";

interface CoreIndexNavItem {
  id: string;
  title: string;
}

interface NavbarProps {
  searchCards: SearchableCard[];
  coreIndexCards?: CoreIndexNavItem[];
}

const NAV_ITEMS = [
  { href: "/notes", label: "文章", icon: BookOpen },
  { href: "/series", label: "专栏", icon: BookMarked },
  { href: "/garden", label: "漫游", icon: Layers },
  { href: "/timeline", label: "时间线", icon: Clock },
  { href: "/activity", label: "热力图", icon: Activity },
  { href: "/about", label: "关于", icon: User },
];

export function Navbar({ searchCards, coreIndexCards = [] }: NavbarProps) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950 transition-[opacity,transform] duration-150 ease-[var(--ease-out)] hover:opacity-80 active:scale-[0.97] dark:text-zinc-50"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span>{siteConfig.title}</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href + "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                    active
                      ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50"
                      : "text-zinc-500 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900/70 dark:hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {coreIndexCards.length > 0 && (
              <>
                <span
                  className="mx-1 h-3.5 w-px bg-zinc-200 dark:bg-zinc-800"
                  aria-hidden="true"
                />
                {coreIndexCards.map((card) => {
                  const href = `/notes/${card.id}`;
                  const active = pathname === href;
                  return (
                    <Link
                      key={card.id}
                      href={href}
                      className={`inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-medium transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                        active
                          ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50"
                          : "text-zinc-500 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900/70 dark:hover:text-zinc-100"
                      }`}
                    >
                      <span className="max-w-[8rem] truncate">{card.title}</span>
                    </Link>
                  );
                })}
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <CommandSearch cards={searchCards} />

          <button
            type="button"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-[color,border-color,transform] duration-150 ease-[var(--ease-out)] hover:border-zinc-300 hover:text-zinc-950 active:scale-[0.95] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-50"
            aria-label="切换深浅色主题"
          >
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="block h-4 w-4 dark:hidden" />
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav className="flex items-center gap-1 overflow-x-auto border-t border-zinc-100 px-4 py-1.5 dark:border-zinc-900 md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href + "/"));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                active
                  ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        {coreIndexCards.length > 0 && (
          <>
            <span
              className="mx-1 h-3 w-px shrink-0 bg-zinc-200 dark:bg-zinc-800"
              aria-hidden="true"
            />
            {coreIndexCards.map((card) => {
              const href = `/notes/${card.id}`;
              const active = pathname === href;
              return (
                <Link
                  key={card.id}
                  href={href}
                  className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-1 text-xs font-medium transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                    active
                      ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-zinc-50"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  <span>{card.title}</span>
                </Link>
              );
            })}
          </>
        )}
      </nav>
    </header>
  );
}
