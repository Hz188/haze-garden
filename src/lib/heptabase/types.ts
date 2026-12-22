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

export interface RawWhiteboard {
  id: string;
  name?: string;
  createdTime?: string;
  lastEditedTime?: string;
}

export interface RawWhiteboardInstance {
  id: string;
  whiteboardId?: string;
  containerId?: string;
  x?: number;
  y?: number;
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
  x?: number;
  y?: number;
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

export interface RawMindMap {
  id: string;
  layout?: string;
  createdTime?: string;
  lastEditedTime?: string;
}

export interface RawMindMapInstance {
  id: string;
  whiteboardId?: string;
  mindMapId: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  lastEditedTime?: string;
}

export interface RawMindMapNode {
  id: string;
  mindMapId: string;
  parentId?: string | null;
  childNodeIds?: string[];
  type: "textNode" | "cardNode" | string;
  edgeColor?: string | null;
  side?: string | null;
  isCollapsed?: boolean;
  lastEditedTime?: string;
}

export interface RawMindMapTextNode {
  id: string;
  content?: PMDoc | string;
  lastEditedTime?: string;
}

export interface RawMindMapCardNode {
  id: string;
  cardId: string;
  lastEditedTime?: string;
}

export interface RawWhiteboardResponse {
  version?: number;
  rootWhiteboardId?: string;
  whiteboards?: RawWhiteboard[];
  whiteboardInstances?: RawWhiteboardInstance[];
  cards?: RawCard[];
  cardInstances?: RawCardInstance[];
  sections?: RawSection[];
  sectionObjectRelations?: RawSectionObjectRelation[];
  connections?: RawConnection[];
  files?: RawFile[];
  mindMaps?: RawMindMap[];
  mindMapInstances?: RawMindMapInstance[];
  mindMapNodes?: RawMindMapNode[];
  mindMapTextNodes?: RawMindMapTextNode[];
  mindMapCardNodes?: RawMindMapCardNode[];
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
  whiteboardName: string | null; // Sub-whiteboard domain name (null if on root whiteboard)
  section: { id: string; title: string } | null;
  seriesId: string | null;
  seriesTitle: string | null;
  seriesModuleTitle: string | null;
  seriesOrder: number | null;
  cluster: string;
  tags: string[];
  outboundLinks: string[];
  backlinks: BacklinkItem[];
}

export interface MindMapTreeNode {
  id: string;
  nodeType: "text" | "card";
  label: string;
  cardId: string | null;
  cardExcerpt?: string;
  edgeColor: string | null;
  side: "left" | "right";
  children: MindMapTreeNode[];
}

export interface SeriesChapterGroup {
  id: string;
  title: string;
  cardIds: string[];
}

export interface SeriesItem {
  id: string;
  title: string;
  description: string;
  sourceType: "mindmap";
  whiteboardName: string | null;
  mindMapRoot: MindMapTreeNode;
  nodeCount: number;
  groups: SeriesChapterGroup[];
  cardIds: string[];
  totalWords: number;
  lastEditedTime: string;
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
  totalSeries: number;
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
  series: SeriesItem[];
  seriesById: Record<string, SeriesItem>;
  sections: { id: string; title: string; count: number }[];
  domains: { name: string; count: number }[]; // Sub-whiteboard spaces
  tags: { name: string; count: number }[];
  mentionMap: Record<string, string>;
  filesById: Record<string, RawFile>;
  timeline: TimelineEvent[];
  heatmap: Record<string, HeatmapDay>;
  stats: GardenStats;
}
