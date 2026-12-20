import {
  BacklinkItem,
  CardHeading,
  GardenCard,
  GardenData,
  HeatmapDay,
  PMDoc,
  PMNode,
  RawFile,
  RawWhiteboardResponse,
  TimelineEvent,
} from "./types";

function toDateKey(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "1970-01-01";
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function slugifyHeading(text: string, index: number): string {
  const clean = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .slice(0, 48);
  return clean ? `${clean}-${index}` : `heading-${index}`;
}

function extractNodeText(node: PMNode, mentionMap: Record<string, string>): string {
  if (node.type === "text" && typeof node.text === "string") {
    return node.text;
  }
  if (node.type === "card") {
    const attrs = node.attrs || {};
    const title =
      (typeof attrs.cardTitle === "string" &&
        attrs.cardTitle !== "Invalid card" &&
        attrs.cardTitle) ||
      (typeof attrs.cardId === "string" && mentionMap[attrs.cardId]) ||
      "";
    return title;
  }
  if (node.type === "whiteboard") {
    const name = node.attrs?.whiteboardName;
    return typeof name === "string" ? name : "";
  }
  if (node.type === "math_inline" || node.type === "math_display") {
    return (node.content || []).map((c) => extractNodeText(c, mentionMap)).join("");
  }
  if (!node.content || node.content.length === 0) return "";
  const separator =
    node.type === "paragraph" ||
    node.type === "heading" ||
    node.type === "blockquote" ||
    node.type === "code_block"
      ? ""
      : " ";
  return node.content.map((c) => extractNodeText(c, mentionMap)).join(separator);
}

function countWords(text: string): number {
  const cjkMatches = text.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjk = text.replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, " ");
  const wordMatches = nonCjk.match(/[a-zA-Z0-9_]+/g);
  const wordCount = wordMatches ? wordMatches.length : 0;
  return cjkCount + wordCount;
}

export function extractCardLinkFromHref(
  href?: string | null,
  internalHref?: string | null
): string | null {
  if (internalHref && internalHref.startsWith("meta://card/")) {
    return internalHref.replace("meta://card/", "").split("#")[0].trim();
  }
  if (href && href.includes("app.heptabase.com") && href.includes("card/")) {
    const start = href.indexOf("card/") + 5;
    const rest = href.slice(start);
    const id = rest.split(/[?#&/]/)[0];
    if (id) return id;
  }
  return null;
}

function analyzeDoc(
  doc: PMDoc,
  mentionMap: Record<string, string>,
  selfId: string
): {
  plainText: string;
  excerpt: string;
  headings: CardHeading[];
  outboundLinks: string[];
} {
  const paragraphs: string[] = [];
  const headings: CardHeading[] = [];
  const linkSet = new Set<string>();
  let headingCounter = 0;

  function walk(node: PMNode, isTopLevel: boolean) {
    if (node.type === "heading") {
      const level = Number(node.attrs?.level || 1);
      const text = extractNodeText(node, mentionMap).trim();
      if (text) {
        if (level >= 2 && level <= 4) {
          headingCounter += 1;
          headings.push({
            id: slugifyHeading(text, headingCounter),
            text,
            level,
          });
        }
        if (!(isTopLevel && level === 1)) {
          paragraphs.push(text);
        }
      }
    } else if (node.type === "paragraph") {
      const text = extractNodeText(node, mentionMap).trim();
      if (text) paragraphs.push(text);
    } else if (node.type === "card") {
      const cardId = node.attrs?.cardId;
      if (typeof cardId === "string" && cardId && cardId !== selfId) {
        linkSet.add(cardId);
      }
    } else if (node.type === "text" && node.marks) {
      for (const mark of node.marks) {
        if (mark.type === "link" && mark.attrs) {
          const linkedId = extractCardLinkFromHref(
            mark.attrs.href as string | null,
            mark.attrs["data-internal-href"] as string | null
          );
          if (linkedId && linkedId !== selfId) {
            linkSet.add(linkedId);
          }
        }
      }
    }

    if (node.content) {
      for (const child of node.content) {
        walk(child, false);
      }
    }
  }

  for (const child of doc.content || []) {
    walk(child, true);
  }

  const plainText = paragraphs.join("\n");
  const condensed = paragraphs.join(" ").replace(/\s+/g, " ").trim();
  const excerpt =
    condensed.length > 140 ? `${condensed.slice(0, 140).trim()}…` : condensed;

  return {
    plainText,
    excerpt,
    headings,
    outboundLinks: Array.from(linkSet),
  };
}

function extractHashtags(text: string): string[] {
  const matches = text.match(/(?:^|\s)#([\p{L}\p{N}_-]{2,24})/gu);
  if (!matches) return [];
  const set = new Set<string>();
  for (const m of matches) {
    const tag = m.trim().slice(1);
    // Skip hex color codes like #fff or #1a2b3c
    if (/^[0-9a-fA-F]{3,6}$/.test(tag)) continue;
    set.add(tag);
  }
  return Array.from(set);
}

export function parseWhiteboardData(raw: RawWhiteboardResponse): GardenData {
  const whiteboardName =
    raw.whiteboards?.[0]?.name || "Navigating Through the Haze";

  // Build mention map from both cards and mentionInfos
  const mentionMap: Record<string, string> = {};
  const rawMentions = [
    ...(raw.mentionInfos || []),
    ...(raw.whiteboardSharingMentionInfoContainers || []),
  ];
  for (const m of rawMentions) {
    const id = m.data?.id;
    const title = m.data?.title || m.data?.name;
    if (id && title) {
      mentionMap[id] = title;
    }
  }

  // Deduplicate and filter non-trashed cards
  const uniqueRawCards = new Map<string, (typeof raw.cards extends (infer T)[] | undefined ? T : never)>();
  for (const c of raw.cards || []) {
    if (!c.isTrashed && c.id && !uniqueRawCards.has(c.id)) {
      uniqueRawCards.set(c.id, c);
      if (c.title) mentionMap[c.id] = c.title;
    }
  }

  // Map files by ID
  const filesById: Record<string, RawFile> = {};
  for (const f of raw.files || []) {
    if (f.id) filesById[f.id] = f;
  }

  // Map sections -> cardId via cardInstances & sectionObjectRelations
  const sectionMap = new Map<string, { id: string; title: string }>();
  for (const s of raw.sections || []) {
    if (s.id) {
      sectionMap.set(s.id, {
        id: s.id,
        title: s.title?.trim() || "未命名分区",
      });
    }
  }

  const instanceToCardId = new Map<string, string>();
  for (const inst of raw.cardInstances || []) {
    if (inst.id && inst.cardId) {
      instanceToCardId.set(inst.id, inst.cardId);
    }
  }

  const cardToSection = new Map<string, { id: string; title: string }>();
  for (const rel of raw.sectionObjectRelations || []) {
    if (rel.objectType === "cardInstance") {
      const cardId = instanceToCardId.get(rel.objectId);
      const sec = sectionMap.get(rel.sectionId);
      if (cardId && sec) {
        cardToSection.set(cardId, sec);
      }
    }
  }

  // Parse each card
  const cards: GardenCard[] = [];
  const cardsById: Record<string, GardenCard> = {};

  for (const rc of uniqueRawCards.values()) {
    let doc: PMDoc = { type: "doc", content: [] };
    try {
      doc = JSON.parse(rc.content) as PMDoc;
    } catch {
      doc = {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: rc.content || "" }],
          },
        ],
      };
    }

    const { plainText, excerpt, headings, outboundLinks } = analyzeDoc(
      doc,
      mentionMap,
      rc.id
    );
    const wordCount = countWords(plainText);
    const readingMinutes = Math.max(1, Math.ceil(wordCount / 300));
    const tags = extractHashtags(plainText);

    const card: GardenCard = {
      id: rc.id,
      title: rc.title?.trim() || "Untitled",
      createdTime: rc.createdTime,
      lastEditedTime: rc.lastEditedTime || rc.createdTime,
      doc,
      plainText,
      excerpt,
      wordCount,
      readingMinutes,
      headings,
      section: cardToSection.get(rc.id) || null,
      cluster: cardToSection.get(rc.id)?.title || "未分类",
      tags,
      outboundLinks,
      backlinks: [],
    };

    cards.push(card);
    cardsById[card.id] = card;
  }

  // Compute backlinks from outboundLinks + whiteboard connections
  const backlinkSets = new Map<string, Set<string>>();
  for (const card of cards) {
    for (const targetId of card.outboundLinks) {
      if (cardsById[targetId] && targetId !== card.id) {
        if (!backlinkSets.has(targetId)) backlinkSets.set(targetId, new Set());
        backlinkSets.get(targetId)!.add(card.id);
      }
    }
  }

  // Sort cards by lastEditedTime descending
  cards.sort(
    (a, b) =>
      new Date(b.lastEditedTime).getTime() -
      new Date(a.lastEditedTime).getTime()
  );

  let totalLinks = 0;
  for (const card of cards) {
    const sources = backlinkSets.get(card.id);
    if (sources) {
      const items: BacklinkItem[] = [];
      for (const srcId of sources) {
        const src = cardsById[srcId];
        if (src) {
          items.push({
            id: src.id,
            title: src.title,
            excerpt: src.excerpt,
            lastEditedTime: src.lastEditedTime,
          });
        }
      }
      items.sort(
        (a, b) =>
          new Date(b.lastEditedTime).getTime() -
          new Date(a.lastEditedTime).getTime()
      );
      card.backlinks = items;
      totalLinks += items.length;
    }
  }

  // Aggregate section counts
  const sectionCounts = new Map<string, { id: string; title: string; count: number }>();
  for (const card of cards) {
    if (card.section) {
      const existing = sectionCounts.get(card.section.id);
      if (existing) {
        existing.count += 1;
      } else {
        sectionCounts.set(card.section.id, {
          id: card.section.id,
          title: card.section.title,
          count: 1,
        });
      }
    }
  }
  const sections = Array.from(sectionCounts.values()).sort(
    (a, b) => b.count - a.count
  );

  // Assign smart fallback clusters when cards aren't placed in Heptabase Sections
  const indexTitles = new Set([
    "about",
    "about - english",
    "blogs",
    "blog",
    "projects",
    "project",
    "links",
    "notes",
  ]);
  for (const card of cards) {
    if (card.section) {
      card.cluster = card.section.title;
      continue;
    }
    const lowerTitle = card.title.toLowerCase();
    const publicOutbound = card.outboundLinks.filter((id) => Boolean(cardsById[id]));
    if (indexTitles.has(lowerTitle) || publicOutbound.length >= 2) {
      card.cluster = "核心索引";
    } else if (publicOutbound.length > 0 || card.backlinks.length > 0) {
      card.cluster = "关联笔记";
    } else {
      card.cluster = "独立随笔";
    }
  }

  // Aggregate hashtags
  const tagCounts = new Map<string, number>();
  for (const card of cards) {
    for (const tag of card.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }
  const tags = Array.from(tagCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Build Timeline & Heatmap
  const timeline: TimelineEvent[] = [];
  const heatmap: Record<string, HeatmapDay> = {};

  const pushHeatmap = (
    dateKey: string,
    card: GardenCard,
    type: "created" | "updated",
    timestamp: string
  ) => {
    if (!heatmap[dateKey]) {
      heatmap[dateKey] = { date: dateKey, count: 0, cards: [] };
    }
    const alreadyExists = heatmap[dateKey].cards.some(
      (item) => item.id === card.id && item.type === type
    );
    if (!alreadyExists) {
      heatmap[dateKey].count += 1;
      heatmap[dateKey].cards.push({
        id: card.id,
        title: card.title,
        type,
        timestamp,
      });
    }
  };

  for (const card of cards) {
    const createdKey = toDateKey(card.createdTime);
    const editedKey = toDateKey(card.lastEditedTime);

    timeline.push({
      id: `${card.id}-created`,
      cardId: card.id,
      cardTitle: card.title,
      type: "created",
      timestamp: card.createdTime,
      dateKey: createdKey,
      excerpt: card.excerpt,
      section: card.section?.title || null,
    });
    pushHeatmap(createdKey, card, "created", card.createdTime);

    // Only emit a separate "updated" event if edited on a different day from creation
    if (editedKey !== createdKey) {
      timeline.push({
        id: `${card.id}-updated`,
        cardId: card.id,
        cardTitle: card.title,
        type: "updated",
        timestamp: card.lastEditedTime,
        dateKey: editedKey,
        excerpt: card.excerpt,
        section: card.section?.title || null,
      });
      pushHeatmap(editedKey, card, "updated", card.lastEditedTime);
    }
  }

  timeline.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const totalWords = cards.reduce((acc, c) => acc + c.wordCount, 0);

  return {
    whiteboardName,
    fetchedAt: new Date().toISOString(),
    cards,
    cardsById,
    sections,
    tags,
    mentionMap,
    filesById,
    timeline,
    heatmap,
    stats: {
      totalCards: cards.length,
      totalWords,
      totalLinks,
      activeDays: Object.keys(heatmap).length,
      lastUpdated: cards[0]?.lastEditedTime || null,
    },
  };
}
