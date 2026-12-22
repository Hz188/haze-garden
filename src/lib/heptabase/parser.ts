import {
  BacklinkItem,
  CardHeading,
  GardenCard,
  GardenData,
  HeatmapDay,
  MindMapTreeNode,
  PMDoc,
  PMNode,
  RawCardInstance,
  RawFile,
  RawMindMapCardNode,
  RawMindMapNode,
  RawMindMapTextNode,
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

function findFirstCardIdInDoc(doc: PMDoc | null | undefined): string | null {
  if (!doc) return null;
  let found: string | null = null;
  function walk(node: PMNode) {
    if (found) return;
    if (node.type === "card" && typeof node.attrs?.cardId === "string") {
      found = node.attrs.cardId;
      return;
    }
    if (node.type === "text" && node.marks) {
      for (const m of node.marks) {
        if (m.type === "link" && m.attrs) {
          const cid = extractCardLinkFromHref(
            m.attrs.href as string | null,
            m.attrs["data-internal-href"] as string | null
          );
          if (cid) {
            found = cid;
            return;
          }
        }
      }
    }
    for (const c of node.content || []) {
      walk(c);
    }
  }
  for (const c of doc.content || []) walk(c);
  return found;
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
  const instanceToSectionId = new Map<string, string>();
  for (const rel of raw.sectionObjectRelations || []) {
    if (rel.objectType === "cardInstance" && rel.sectionId && rel.objectId) {
      instanceToSectionId.set(rel.objectId, rel.sectionId);
    }
  }

  // Map card -> section (for category filtering) & card -> sub-whiteboard domain name
  const cardToSection = new Map<string, { id: string; title: string }>();
  const cardToDomain = new Map<string, string>();
  for (const inst of cardInstances) {
    if (inst.whiteboardId && inst.whiteboardId !== rootWhiteboardId) {
      const wb = whiteboardsById.get(inst.whiteboardId);
      if (wb?.name?.trim()) {
        cardToDomain.set(inst.cardId, wb.name.trim());
      }
    }

    const secId = instanceToSectionId.get(inst.id);
    if (!secId) continue;
    const sec = sectionById.get(secId);
    if (!sec) continue;
    if (!cardToSection.has(inst.cardId)) {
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
      whiteboardName: cardToDomain.get(rc.id) || null,
      section: cardToSection.get(rc.id) || null,
      seriesId: null,
      seriesTitle: null,
      seriesModuleTitle: null,
      seriesOrder: null,
      cluster:
        cardToSection.get(rc.id)?.title ||
        cardToDomain.get(rc.id) ||
        "未分类",
      tags,
      outboundLinks,
      backlinks: [],
    };

    cards.push(card);
    cardsById[card.id] = card;
  }

  // =========================================================================
  // Parse MindMaps -> First-Class Series (专栏)
  // =========================================================================
  const textNodeById = new Map<string, RawMindMapTextNode>();
  for (const tn of raw.mindMapTextNodes || []) {
    if (tn.id) textNodeById.set(tn.id, tn);
  }
  const cardNodeById = new Map<string, RawMindMapCardNode>();
  for (const cn of raw.mindMapCardNodes || []) {
    if (cn.id) cardNodeById.set(cn.id, cn);
  }

  const mmInstanceByMapId = new Map<string, { whiteboardId?: string; lastEditedTime?: string }>();
  for (const mmi of raw.mindMapInstances || []) {
    if (mmi.mindMapId) mmInstanceByMapId.set(mmi.mindMapId, mmi);
  }

  const nodesByMapId = new Map<string, RawMindMapNode[]>();
  for (const n of raw.mindMapNodes || []) {
    if (!n.mindMapId) continue;
    const arr = nodesByMapId.get(n.mindMapId) || [];
    arr.push(n);
    nodesByMapId.set(n.mindMapId, arr);
  }

  const series: SeriesItem[] = [];
  const seriesById: Record<string, SeriesItem> = {};

  for (const mm of raw.mindMaps || []) {
    const rawNodes = nodesByMapId.get(mm.id) || [];
    if (rawNodes.length === 0) continue;

    const nodeMap = new Map<string, RawMindMapNode>();
    for (const rn of rawNodes) nodeMap.set(rn.id, rn);

    const rootRaw = rawNodes.find((n) => !n.parentId) || rawNodes[0];
    if (!rootRaw) continue;

    let latestTime = mm.lastEditedTime || mm.createdTime || "";
    const mmInst = mmInstanceByMapId.get(mm.id);
    if (mmInst?.lastEditedTime && mmInst.lastEditedTime > latestTime) {
      latestTime = mmInst.lastEditedTime;
    }

    const mmWbId = mmInst?.whiteboardId;
    const mmWbName =
      mmWbId && mmWbId !== rootWhiteboardId
        ? whiteboardsById.get(mmWbId)?.name?.trim() || null
        : null;

    const visitedNodes = new Set<string>();
    let nodeCount = 0;

    const buildTree = (nodeId: string): MindMapTreeNode | null => {
      if (visitedNodes.has(nodeId)) return null;
      const rn = nodeMap.get(nodeId);
      if (!rn) return null;
      visitedNodes.add(nodeId);
      nodeCount += 1;

      if (rn.lastEditedTime && rn.lastEditedTime > latestTime) {
        latestTime = rn.lastEditedTime;
      }

      let nodeType: "text" | "card" = "text";
      let label = "";
      let cardId: string | null = null;
      let cardExcerpt: string | undefined;

      if (rn.type === "cardNode") {
        nodeType = "card";
        const cn = cardNodeById.get(rn.id);
        if (cn?.cardId) {
          const target = cardsById[cn.cardId];
          if (target) {
            cardId = target.id;
            label = target.title;
            cardExcerpt = target.excerpt;
          } else {
            label = mentionMap[cn.cardId] || "未公开卡片";
          }
        }
      } else {
        const tn = textNodeById.get(rn.id);
        let doc: PMDoc | null = null;
        if (tn?.content) {
          if (typeof tn.content === "string") {
            try {
              doc = JSON.parse(tn.content) as PMDoc;
            } catch {
              doc = null;
            }
          } else {
            doc = tn.content;
          }
        }
        if (doc) {
          label = extractNodeText(doc, mentionMap).trim();
          const linkedId = findFirstCardIdInDoc(doc);
          if (linkedId && cardsById[linkedId]) {
            cardId = linkedId;
            cardExcerpt = cardsById[linkedId].excerpt;
            if (!label) label = cardsById[linkedId].title;
          }
        }
        if (!label) label = "未命名节点";
      }

      // Preserve exact childNodeIds order; also pick up any orphan children pointing via parentId
      const orderedChildIds = [...(rn.childNodeIds || [])];
      for (const candidate of rawNodes) {
        if (
          candidate.parentId === rn.id &&
          !orderedChildIds.includes(candidate.id)
        ) {
          orderedChildIds.push(candidate.id);
        }
      }

      const children: MindMapTreeNode[] = [];
      for (const cid of orderedChildIds) {
        const childTree = buildTree(cid);
        if (childTree) children.push(childTree);
      }

      return {
        id: rn.id,
        nodeType,
        label,
        cardId,
        cardExcerpt,
        edgeColor: rn.edgeColor || null,
        side: rn.side === "left" ? "left" : "right",
        children,
      };
    };

    const mindMapRoot = buildTree(rootRaw.id);
    if (!mindMapRoot) continue;

    // Extract ordered chapters (groups from top-level branches + flat cardIds for Prev/Next)
    const groups: SeriesChapterGroup[] = [];
    const seenCardIds = new Set<string>();
    const ungroupedCards: string[] = [];

    const collectCardsDFS = (node: MindMapTreeNode, bucket: string[]) => {
      if (node.cardId && cardsById[node.cardId] && !seenCardIds.has(node.cardId)) {
        seenCardIds.add(node.cardId);
        bucket.push(node.cardId);
      }
      for (const ch of node.children) {
        collectCardsDFS(ch, bucket);
      }
    };

    if (
      mindMapRoot.cardId &&
      cardsById[mindMapRoot.cardId] &&
      !seenCardIds.has(mindMapRoot.cardId)
    ) {
      seenCardIds.add(mindMapRoot.cardId);
      ungroupedCards.push(mindMapRoot.cardId);
    }

    for (const branch of mindMapRoot.children) {
      if (branch.children.length > 0) {
        const bucket: string[] = [];
        collectCardsDFS(branch, bucket);
        if (bucket.length > 0) {
          groups.push({ id: branch.id, title: branch.label, cardIds: bucket });
        }
      } else if (
        branch.cardId &&
        cardsById[branch.cardId] &&
        !seenCardIds.has(branch.cardId)
      ) {
        seenCardIds.add(branch.cardId);
        ungroupedCards.push(branch.cardId);
      }
    }

    if (ungroupedCards.length > 0) {
      groups.push({
        id: `${mm.id}-main`,
        title: groups.length > 0 ? "其他章节" : "",
        cardIds: ungroupedCards,
      });
    }

    const allCardIds = groups.flatMap((g) => g.cardIds);
    let totalWords = 0;
    allCardIds.forEach((cid, idx) => {
      const c = cardsById[cid];
      if (!c) return;
      totalWords += c.wordCount;
      if (c.lastEditedTime > latestTime) latestTime = c.lastEditedTime;
      if (!c.seriesId) {
        const grp = groups.find((g) => g.cardIds.includes(cid));
        c.seriesId = mm.id;
        c.seriesTitle = mindMapRoot.label;
        c.seriesModuleTitle = grp?.title || null;
        c.seriesOrder = idx + 1;
      }
    });

    // Build concise summary from branch labels
    const branchPreview = mindMapRoot.children
      .map((c) => c.label)
      .filter(Boolean)
      .slice(0, 5)
      .join(" · ");

    const item: SeriesItem = {
      id: mm.id,
      title: mindMapRoot.label,
      description: branchPreview
        ? `涵盖 ${branchPreview}${mindMapRoot.children.length > 5 ? " 等主题" : ""}`
        : `共 ${nodeCount} 个导图节点`,
      sourceType: "mindmap",
      whiteboardName: mmWbName,
      mindMapRoot,
      nodeCount,
      groups,
      cardIds: allCardIds,
      totalWords,
      lastEditedTime: latestTime || new Date().toISOString(),
    };

    series.push(item);
    seriesById[item.id] = item;
  }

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

  // Aggregate Section counts (for article categorization) & Sub-whiteboard domains
  const sectionCounts = new Map<
    string,
    { id: string; title: string; count: number }
  >();
  const domainCounts = new Map<string, number>();

  for (const card of cards) {
    if (card.section) {
      const existing = sectionCounts.get(card.section.id);
      if (existing) existing.count += 1;
      else
        sectionCounts.set(card.section.id, {
          id: card.section.id,
          title: card.section.title,
          count: 1,
        });
    }
    if (card.whiteboardName) {
      domainCounts.set(
        card.whiteboardName,
        (domainCounts.get(card.whiteboardName) || 0) + 1
      );
    }
  }

  const sections = Array.from(sectionCounts.values()).sort(
    (a, b) => b.count - a.count
  );
  const domains = Array.from(domainCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Assign clusters for non-series cards (Section > Sub-whiteboard domain > Smart graph cluster)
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
    if (card.whiteboardName) {
      card.cluster = card.whiteboardName;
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
      section: card.section?.title || card.whiteboardName || null,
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
        section: card.section?.title || card.whiteboardName || null,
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
    domains,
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
