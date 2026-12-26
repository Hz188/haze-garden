import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { getGardenData } from "@/lib/heptabase/fetch";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SearchableCard } from "@/components/CommandSearch";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.title,
    template: `%s · ${siteConfig.title}`,
  },
  description: siteConfig.description,
  alternates: {
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let searchCards: SearchableCard[] = [];
  let coreIndexCards: { id: string; title: string }[] = [];
  try {
    const garden = await getGardenData();
    searchCards = garden.cards.map((c) => ({
      id: c.id,
      title: c.title,
      excerpt: c.excerpt,
      plainText: c.plainText,
      lastEditedTime: c.lastEditedTime,
    }));
    coreIndexCards = garden.coreIndexCards;
  } catch {
    searchCards = [];
    coreIndexCards = [];
  }

  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("haze_sidebar_open")==="false"){document.documentElement.dataset.sidebar="closed"}}catch(e){}`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-white text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
        <ThemeProvider>
          <Navbar searchCards={searchCards} coreIndexCards={coreIndexCards} />
          <div className="flex-1">{children}</div>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
