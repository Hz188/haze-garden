import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-28 text-center">
      <p className="font-mono text-xs text-zinc-400">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
        找不到这张卡片
      </h1>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        它可能尚未在当前公开白板中分享，或者链接已变更。
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 dark:bg-zinc-100 dark:text-zinc-950"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>返回首页</span>
      </Link>
    </main>
  );
}
