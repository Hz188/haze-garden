export interface PMMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface PMNode {
  type: string;
  attrs?: Record<string, unknown>;
  text?: string;
  marks?: PMMark[];
  content?: PMNode[];
}

export interface PMDoc {
  type: "doc";
  content?: PMNode[];
}

export interface RawCard {
  id: string;
  title: string;
  content: string;
  createdTime: string;
  lastEditedTime: string;
  lastUsedTime?: string;
  isTrashed?: boolean;
  createdBy?: string;
}

export interface RawCardInstance {
  id: string;
  cardId: string;
  whiteboardId: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  color?: string;
}

export interface RawSection {
  id: string;
  title?: string;
  color?: string;
  whiteboardId?: string;
}

export interface RawSectionObjectRelation {
  sectionId: string;
  objectId: string;
  objectType: string;
}

export interface RawConnection {
  id: string;
  beginId: string;
  endId: string;
  beginObjectType?: string;
  endObjectType?: string;
}

export interface RawFile {
  id: string;
  name: string;
  type: string;
  size?: number;
  createdBy?: string;
  spaceId?: string;
  metadata?: {
    width?: number;
    height?: number;
  };
}

export interface RawMentionInfo {
  type: string;
  data?: {
    id?: string;
    title?: string;
    name?: string;
  };
}

export interface RawWhiteboardResponse {
  version?: number;
  whiteboards?: { id: string; name?: string }[];
  cards?: RawCard[];
  cardInstances?: RawCardInstance[];
  sections?: RawSection[];
  sectionObjectRelations?: RawSectionObjectRelation[];
  connections?: RawConnection[];
  files?: RawFile[];
  mentionInfos?: RawMentionInfo[];
  whiteboardSharingMentionInfoContainers?: RawMentionInfo[];
}

export interface CardHeading {
  id: string;
  text: string;
  level: number;
}

export interface BacklinkItem {
  id: string;
  title: string;
  excerpt: string;
  lastEditedTime: string;
}

export interface GardenCard {
  id: string;
  title: string;
  createdTime: string;
  lastEditedTime: string;
  doc: PMDoc;
  plainText: string;
  excerpt: string;
  wordCount: number;
  readingMinutes: number;
  headings: CardHeading[];
  section: { id: string; title: string } | null;
  cluster: string;
  tags: string[];
  outboundLinks: string[];
  backlinks: BacklinkItem[];
}

export interface TimelineEvent {
  id: string;
  cardId: string;
  cardTitle: string;
  type: "created" | "updated";
  timestamp: string;
  dateKey: string; // YYYY-MM-DD
  excerpt: string;
  section: string | null;
}

export interface HeatmapCardRef {
  id: string;
  title: string;
  type: "created" | "updated";
  timestamp: string;
}

export interface HeatmapDay {
  date: string; // YYYY-MM-DD
  count: number;
  cards: HeatmapCardRef[];
}

export interface GardenStats {
  totalCards: number;
  totalWords: number;
  totalLinks: number;
  activeDays: number;
  lastUpdated: string | null;
}

export interface GardenData {
  whiteboardName: string;
  fetchedAt: string;
  cards: GardenCard[];
  cardsById: Record<string, GardenCard>;
  sections: { id: string; title: string; count: number }[];
  tags: { name: string; count: number }[];
  mentionMap: Record<string, string>;
  filesById: Record<string, RawFile>;
  timeline: TimelineEvent[];
  heatmap: Record<string, HeatmapDay>;
  stats: GardenStats;
}
