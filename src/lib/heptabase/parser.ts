import {
  BacklinkItem,
  CardHeading,
  GardenCard,
  GardenData,
  HeatmapDay,
  PMDoc,
  PMNode,
  RawCardInstance,
  RawFile,
  RawSection,
  RawWhiteboard,
  RawWhiteboardResponse,
  SeriesChapterGroup,
  SeriesItem,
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

function extractLeadingNumber(title: string): number | null {
  const trimmed = title.trim();
  const numMatch =
    trimmed.match(/^(\d+)[\s.\-_、:：)]/) ||
    trimmed.match(/^第\s*(\d+)\s*[章节篇讲课]/) ||
    trimmed.match(/^(?:part|chapter|ep)\s*(\d+)/i);
  if (!numMatch) return null;
  const n = Number(numMatch[1]);
  return Number.isNaN(n) ? null : n;
}

function compareByOrderOrLayout(
  a: { title: string; x?: number; y?: number; createdTime?: string },
  b: { title: string; x?: number; y?: number; createdTime?: string }
): number {
  const na = extractLeadingNumber(a.title);
  const nb = extractLeadingNumber(b.title);
  if (na !== null && nb !== null && na !== nb) return na - nb;
  if (na !== null && nb === null) return -1;
  if (na === null && nb !== null) return 1;

  if (typeof a.y === "number" && typeof b.y === "number") {
    const rowA = Math.round(a.y / 260);
    const rowB = Math.round(b.y / 260);
    if (rowA !== rowB) return rowA - rowB;
    if (typeof a.x === "number" && typeof b.x === "number" && a.x !== b.x) {
      return a.x - b.x;
    }
  }

  if (a.createdTime && b.createdTime) {
    return (
      new Date(a.createdTime).getTime() - new Date(b.createdTime).getTime()
    );
  }
  return a.title.localeCompare(b.title, "zh-CN");
}

function extractNodeText(
  node: PMNode,
  mentionMap: Record<string, string>
): string {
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
    return (node.content || [])
      .map((c) => extractNodeText(c, mentionMap))
      .join("");
  }
  if (!node.content || node.content.length === 0) return "";
  const separator =
    node.type === "paragraph" ||
    node.type === "heading" ||
    node.type === "blockquote" ||
    node.type === "code_block"
      ? ""
      : " ";
  return node.content
    .map((c) => extractNodeText(c, mentionMap))
    .join(separator);
}

function countWords(text: string): number {
  const cjkMatches = text.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjk = text.replace(
    /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g,
    " "
  );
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
    if (/^[0-9a-fA-F]{3,6}$/.test(tag)) continue;
    set.add(tag);
  }
  return Array.from(set);
}

export function parseWhiteboardData(raw: RawWhiteboardResponse): GardenData {
  const rootWhiteboardId =
    raw.rootWhiteboardId || raw.whiteboards?.[0]?.id || "";
  const whiteboardsById = new Map<string, RawWhiteboard>();
  for (const wb of raw.whiteboards || []) {
    if (wb.id) whiteboardsById.set(wb.id, wb);
  }

  const whiteboardName =
    whiteboardsById.get(rootWhiteboardId)?.name ||
    raw.whiteboards?.[0]?.name ||
    "Navigating Through the Haze";

  // Build mention map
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

  // Deduplicate non-trashed cards
  const uniqueRawCards = new Map<
    string,
    NonNullable<RawWhiteboardResponse["cards"]>[number]
  >();
  for (const c of raw.cards || []) {
    if (!c.isTrashed && c.id && !uniqueRawCards.has(c.id)) {
      uniqueRawCards.set(c.id, c);
      if (c.title) mentionMap[c.id] = c.title;
    }
  }

  const filesById: Record<string, RawFile> = {};
  for (const f of raw.files || []) {
    if (f.id) filesById[f.id] = f;
  }

  // Index sections & cardInstances
  const sectionById = new Map<string, RawSection>();
  for (const s of raw.sections || []) {
    if (s.id) sectionById.set(s.id, s);
  }

  const cardInstances = raw.cardInstances || [];
  const instanceById = new Map<string, RawCardInstance>();
  for (const inst of cardInstances) {
    if (inst.id) instanceById.set(inst.id, inst);
  }

  // Map cardInstanceId -> sectionId
  const instanceToSectionId = new Map<string, string>();
  for (const rel of raw.sectionObjectRelations || []) {
    if (rel.objectType === "cardInstance" && rel.sectionId && rel.objectId) {
      instanceToSectionId.set(rel.objectId, rel.sectionId);
    }
  }

  // Primary section per card (prefer child whiteboard sections if card is in multiple)
  const cardToSection = new Map<string, { id: string; title: string }>();
  for (const inst of cardInstances) {
    const secId = instanceToSectionId.get(inst.id);
    if (!secId) continue;
    const sec = sectionById.get(secId);
    if (!sec) continue;
    const isChildWb =
      inst.whiteboardId && inst.whiteboardId !== rootWhiteboardId;
    if (!cardToSection.has(inst.cardId) || isChildWb) {
      cardToSection.set(inst.cardId, {
        id: sec.id,
        title: sec.title?.trim() || "未命名分区",
      });
    }
  }

  // Parse all cards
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
      seriesId: null,
      seriesTitle: null,
      seriesModuleTitle: null,
      seriesOrder: null,
      cluster: cardToSection.get(rc.id)?.title || "未分类",
      tags,
      outboundLinks,
      backlinks: [],
    };

    cards.push(card);
    cardsById[card.id] = card;
  }

  // Build Series (Level 1: Child Whiteboards -> Level 2: Sections inside them;
  // plus Root Whiteboard Sections as lightweight single-level Series)
  const series: SeriesItem[] = [];
  const seriesById: Record<string, SeriesItem> = {};

  // Helper to pick a description from an intro/readme card or first card
  const pickSeriesDescription = (
    title: string,
    cardIds: string[]
  ): string => {
    const lowerTitle = title.toLowerCase();
    const introCard = cardIds
      .map((id) => cardsById[id])
      .find(
        (c) =>
          c &&
          (c.title.toLowerCase() === lowerTitle ||
            c.title.toLowerCase() === "readme" ||
            c.title.includes("导读") ||
            c.title.includes("简介"))
      );
    if (introCard?.excerpt) return introCard.excerpt;
    const first = cardsById[cardIds[0]];
    return first?.excerpt || `共收录 ${cardIds.length} 篇系列笔记`;
  };

  // 1) Child Whiteboards as Two-Level Series
  const childWhiteboardIds = Array.from(whiteboardsById.keys()).filter(
    (id) => id !== rootWhiteboardId
  );

  for (const wbId of childWhiteboardIds) {
    const wb = whiteboardsById.get(wbId);
    const wbTitle = wb?.name?.trim() || "未命名专栏";

    const wbInstances = cardInstances.filter(
      (ci) => ci.whiteboardId === wbId && Boolean(cardsById[ci.cardId])
    );
    if (wbInstances.length === 0) continue;

    // Group instances by Section inside this child whiteboard
    const secBuckets = new Map<string, RawCardInstance[]>();
    const ungrouped: RawCardInstance[] = [];

    for (const inst of wbInstances) {
      const secId = instanceToSectionId.get(inst.id);
      if (secId && sectionById.has(secId)) {
        const arr = secBuckets.get(secId) || [];
        arr.push(inst);
        secBuckets.set(secId, arr);
      } else {
        ungrouped.push(inst);
      }
    }

    const groups: SeriesChapterGroup[] = [];

    // Sort sections by leading number or spatial coordinates
    const sortedSections = Array.from(secBuckets.keys())
      .map((secId) => sectionById.get(secId)!)
      .sort((a, b) =>
        compareByOrderOrLayout(
          { title: a.title || "", x: a.x, y: a.y },
          { title: b.title || "", x: b.x, y: b.y }
        )
      );

    const seenInSeries = new Set<string>();
    const pushInstances = (
      instances: RawCardInstance[],
      groupId: string,
      groupTitle: string
    ) => {
      const sorted = [...instances].sort((a, b) =>
        compareByOrderOrLayout(
          {
            title: cardsById[a.cardId].title,
            x: a.x,
            y: a.y,
            createdTime: cardsById[a.cardId].createdTime,
          },
          {
            title: cardsById[b.cardId].title,
            x: b.x,
            y: b.y,
            createdTime: cardsById[b.cardId].createdTime,
          }
        )
      );
      const ids: string[] = [];
      for (const inst of sorted) {
        if (!seenInSeries.has(inst.cardId)) {
          seenInSeries.add(inst.cardId);
          ids.push(inst.cardId);
        }
      }
      if (ids.length > 0) {
        groups.push({ id: groupId, title: groupTitle, cardIds: ids });
      }
    };

    for (const sec of sortedSections) {
      pushInstances(
        secBuckets.get(sec.id) || [],
        sec.id,
        sec.title?.trim() || "未命名模块"
      );
    }

    if (ungrouped.length > 0) {
      pushInstances(
        ungrouped,
        `${wbId}-ungrouped`,
        groups.length > 0 ? "其他章节" : ""
      );
    }

    const allCardIds = groups.flatMap((g) => g.cardIds);
    if (allCardIds.length === 0) continue;

    let totalWords = 0;
    let latestTime = "";
    allCardIds.forEach((cardId, idx) => {
      const c = cardsById[cardId];
      if (!c) return;
      totalWords += c.wordCount;
      if (!latestTime || c.lastEditedTime > latestTime) {
        latestTime = c.lastEditedTime;
      }
      const grp = groups.find((g) => g.cardIds.includes(cardId));
      c.seriesId = wbId;
      c.seriesTitle = wbTitle;
      c.seriesModuleTitle = grp?.title || null;
      c.seriesOrder = idx + 1;
      c.cluster = wbTitle;
    });

    const item: SeriesItem = {
      id: wbId,
      title: wbTitle,
      description: pickSeriesDescription(wbTitle, allCardIds),
      sourceType: "whiteboard",
      groups,
      cardIds: allCardIds,
      totalWords,
      lastEditedTime: latestTime || new Date().toISOString(),
    };
    series.push(item);
    seriesById[item.id] = item;
  }

  // 2) Root Whiteboard Sections as lightweight single-level Series
  const rootSections = Array.from(sectionById.values())
    .filter((s) => !s.whiteboardId || s.whiteboardId === rootWhiteboardId)
    .sort((a, b) =>
      compareByOrderOrLayout(
        { title: a.title || "", x: a.x, y: a.y },
        { title: b.title || "", x: b.x, y: b.y }
      )
    );

  for (const sec of rootSections) {
    const secTitle = sec.title?.trim() || "未命名专题";
    const secInstances = cardInstances.filter(
      (ci) =>
        instanceToSectionId.get(ci.id) === sec.id &&
        Boolean(cardsById[ci.cardId]) &&
        !cardsById[ci.cardId].seriesId
    );
    if (secInstances.length === 0) continue;

    const sorted = [...secInstances].sort((a, b) =>
      compareByOrderOrLayout(
        {
          title: cardsById[a.cardId].title,
          x: a.x,
          y: a.y,
          createdTime: cardsById[a.cardId].createdTime,
        },
        {
          title: cardsById[b.cardId].title,
          x: b.x,
          y: b.y,
          createdTime: cardsById[b.cardId].createdTime,
        }
      )
    );

    const cardIds = Array.from(new Set(sorted.map((i) => i.cardId)));
    let totalWords = 0;
    let latestTime = "";
    cardIds.forEach((cardId, idx) => {
      const c = cardsById[cardId];
      if (!c) return;
      totalWords += c.wordCount;
      if (!latestTime || c.lastEditedTime > latestTime) {
        latestTime = c.lastEditedTime;
      }
      c.seriesId = sec.id;
      c.seriesTitle = secTitle;
      c.seriesModuleTitle = null;
      c.seriesOrder = idx + 1;
      c.cluster = secTitle;
    });

    const item: SeriesItem = {
      id: sec.id,
      title: secTitle,
      description: pickSeriesDescription(secTitle, cardIds),
      sourceType: "section",
      groups: [{ id: sec.id, title: "", cardIds }],
      cardIds,
      totalWords,
      lastEditedTime: latestTime || new Date().toISOString(),
    };
    series.push(item);
    seriesById[item.id] = item;
  }

  // Sort series by lastEditedTime descending
  series.sort(
    (a, b) =>
      new Date(b.lastEditedTime).getTime() -
      new Date(a.lastEditedTime).getTime()
  );

  // Compute backlinks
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
  const sectionCounts = new Map<
    string,
    { id: string; title: string; count: number }
  >();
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

  // Assign smart fallback clusters for cards not belonging to any Series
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
    if (card.seriesTitle) {
      card.cluster = card.seriesTitle;
      continue;
    }
    if (card.section) {
      card.cluster = card.section.title;
      continue;
    }
    const lowerTitle = card.title.toLowerCase();
    const publicOutbound = card.outboundLinks.filter((id) =>
      Boolean(cardsById[id])
    );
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
      section: card.seriesTitle || card.section?.title || null,
    });
    pushHeatmap(createdKey, card, "created", card.createdTime);

    if (editedKey !== createdKey) {
      timeline.push({
        id: `${card.id}-updated`,
        cardId: card.id,
        cardTitle: card.title,
        type: "updated",
        timestamp: card.lastEditedTime,
        dateKey: editedKey,
        excerpt: card.excerpt,
        section: card.seriesTitle || card.section?.title || null,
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
    series,
    seriesById,
    sections,
    tags,
    mentionMap,
    filesById,
    timeline,
    heatmap,
    stats: {
      totalCards: cards.length,
      totalSeries: series.length,
      totalWords,
      totalLinks,
      activeDays: Object.keys(heatmap).length,
      lastUpdated: cards[0]?.lastEditedTime || null,
    },
  };
}
