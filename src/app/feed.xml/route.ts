import { siteConfig } from "@/config/site";
import { getGardenData } from "@/lib/heptabase/fetch";

export const revalidate = 600;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const garden = await getGardenData();
  const baseUrl = siteConfig.siteUrl.replace(/\/$/, "");

  const items = garden.cards
    .slice(0, 30)
    .map((card) => {
      const link = `${baseUrl}/notes/${card.id}`;
      return `    <item>
      <title>${escapeXml(card.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(card.lastEditedTime).toUTCString()}</pubDate>
      <description>${escapeXml(card.excerpt || card.title)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteConfig.title)}</title>
    <link>${baseUrl}</link>
    <description>${escapeXml(siteConfig.description)}</description>
    <language>zh-CN</language>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "s-maxage=600, stale-while-revalidate",
    },
  });
}
