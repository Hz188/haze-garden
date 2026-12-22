import { siteConfig } from "@/config/site";
import { parseWhiteboardData } from "./parser";
import {
  GardenData,
  RawCard,
  RawCardInstance,
  RawConnection,
  RawFile,
  RawMindMap,
  RawMindMapCardNode,
  RawMindMapInstance,
  RawMindMapNode,
  RawMindMapTextNode,
  RawSection,
  RawSectionObjectRelation,
  RawWhiteboard,
  RawWhiteboardInstance,
  RawWhiteboardResponse,
} from "./types";

const HEPTABASE_LEGACY_ENDPOINT =
  "https://api.heptabase.com/v1/whiteboard-sharing/";
const HEPTABASE_LIVE_ENDPOINT =
  "https://api.heptabase.com/v1/collaboration/getAllDataForWhiteboard";
const HEPTABASE_OBJECTS_MAP_ENDPOINT =
  "https://api.heptabase.com/v1/getObjectsMapV2";
const HEPTABASE_PUBLIC_SETTINGS_ENDPOINT =
  "https://api.heptabase.com/v1/collaboration/getWhiteboardPublicSettings";
const FALLBACK_SCHEMA_VERSION = "147";

export async function getHeptabaseSchemaVersion(
  whiteboardId: string
): Promise<string> {
  try {
    const res = await fetch(HEPTABASE_PUBLIC_SETTINGS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ whiteboardId }),
      next: {
        revalidate: 300,
        tags: ["heptabase"],
      },
    });
    if (!res.ok) return FALLBACK_SCHEMA_VERSION;
    const data = (await res.json()) as { dbSchemaVersion?: number };
    return data.dbSchemaVersion
      ? String(data.dbSchemaVersion)
      : FALLBACK_SCHEMA_VERSION;
  } catch {
    return FALLBACK_SCHEMA_VERSION;
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isLiveWhiteboardId(id: string): boolean {
  return UUID_REGEX.test(id.trim());
}

interface LiveWhiteboardApiResponse {
  accessibleObjectMap?: {
    whiteboard?: Record<string, RawWhiteboard>;
    whiteboardInstance?: Record<string, RawWhiteboardInstance>;
    card?: Record<string, RawCard>;
    cardInstance?: Record<string, RawCardInstance>;
    section?: Record<string, RawSection>;
    sectionObjectRelation?: Record<string, RawSectionObjectRelation>;
    connection?: Record<string, RawConnection>;
    file?: Record<string, RawFile>;
    mindMap?: Record<string, RawMindMap>;
    mindMapInstance?: Record<string, RawMindMapInstance>;
    mindMapNode?: Record<string, RawMindMapNode>;
    mindMapTextNode?: Record<string, RawMindMapTextNode>;
    mindMapCardNode?: Record<string, RawMindMapCardNode>;
  };
}

async function fetchSingleLiveWhiteboard(
  whiteboardId: string,
  schemaVersion: string
): Promise<LiveWhiteboardApiResponse> {
  const res = await fetch(HEPTABASE_LIVE_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "Heptabase-Db-Schema-Version": schemaVersion,
    },
    body: JSON.stringify({
      whiteboardId,
      doFetchDataForWhiteboardQuickRender: false,
      permissionCheckMode: "public",
    }),
    next: {
      revalidate: siteConfig.revalidateSeconds,
      tags: ["heptabase"],
    },
  });

  if (!res.ok) {
    throw new Error(
      `Failed to fetch live Heptabase whiteboard ${whiteboardId} (${res.status} ${res.statusText})`
    );
  }

  return (await res.json()) as LiveWhiteboardApiResponse;
}

async function fetchWhiteboardMeta(
  whiteboardIds: string[],
  schemaVersion: string
): Promise<Record<string, RawWhiteboard>> {
  if (whiteboardIds.length === 0) return {};
  try {
    const res = await fetch(HEPTABASE_OBJECTS_MAP_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Heptabase-Db-Schema-Version": schemaVersion,
      },
      body: JSON.stringify({
        objects: whiteboardIds.map((id) => ({
          objectType: "whiteboard",
          objectId: id,
        })),
        permissionCheckMode: "public",
      }),
      next: {
        revalidate: siteConfig.revalidateSeconds,
        tags: ["heptabase"],
      },
    });
    if (!res.ok) return {};
    const json = (await res.json()) as {
      objectsMap?: { whiteboard?: Record<string, RawWhiteboard> };
    };
    return json.objectsMap?.whiteboard || {};
  } catch {
    return {};
  }
}

async function fetchLiveWhiteboardTree(
  rootWhiteboardId: string
): Promise<RawWhiteboardResponse> {
  const visited = new Set<string>([rootWhiteboardId]);

  const whiteboardsMap = new Map<string, RawWhiteboard>();
  const whiteboardInstancesMap = new Map<string, RawWhiteboardInstance>();
  const cardsMap = new Map<string, RawCard>();
  const cardInstancesMap = new Map<string, RawCardInstance>();
  const sectionsMap = new Map<string, RawSection>();
  const sectionRelationsMap = new Map<string, RawSectionObjectRelation>();
  const connectionsMap = new Map<string, RawConnection>();
  const filesMap = new Map<string, RawFile>();
  const mindMapsMap = new Map<string, RawMindMap>();
  const mindMapInstancesMap = new Map<string, RawMindMapInstance>();
  const mindMapNodesMap = new Map<string, RawMindMapNode>();
  const mindMapTextNodesMap = new Map<string, RawMindMapTextNode>();
  const mindMapCardNodesMap = new Map<string, RawMindMapCardNode>();

  const mergePayload = (
    payload: LiveWhiteboardApiResponse,
    sourceWhiteboardId: string
  ): string[] => {
    const map = payload.accessibleObjectMap || {};
    const discoveredChildIds: string[] = [];

    for (const wb of Object.values(map.whiteboard || {})) {
      if (wb.id) {
        whiteboardsMap.set(wb.id, wb);
        if (!visited.has(wb.id)) discoveredChildIds.push(wb.id);
      }
    }

    for (const inst of Object.values(map.whiteboardInstance || {})) {
      if (inst.id) {
        whiteboardInstancesMap.set(inst.id, inst);
        const childId = inst.whiteboardId;
        if (childId && childId !== sourceWhiteboardId && !visited.has(childId)) {
          discoveredChildIds.push(childId);
        }
      }
    }

    for (const c of Object.values(map.card || {})) {
      if (c.id) cardsMap.set(c.id, c);
    }
    for (const ci of Object.values(map.cardInstance || {})) {
      if (ci.id) {
        cardInstancesMap.set(ci.id, {
          ...ci,
          whiteboardId: ci.whiteboardId || sourceWhiteboardId,
        });
      }
    }
    for (const s of Object.values(map.section || {})) {
      if (s.id) {
        sectionsMap.set(s.id, {
          ...s,
          whiteboardId: s.whiteboardId || sourceWhiteboardId,
        });
      }
    }
    for (const rel of Object.values(map.sectionObjectRelation || {})) {
      if (rel.sectionId && rel.objectId) {
        sectionRelationsMap.set(`${rel.sectionId}:${rel.objectId}`, rel);
      }
    }
    for (const conn of Object.values(map.connection || {})) {
      if (conn.id) connectionsMap.set(conn.id, conn);
    }
    for (const f of Object.values(map.file || {})) {
      if (f.id) filesMap.set(f.id, f);
    }
    for (const mm of Object.values(map.mindMap || {})) {
      if (mm.id) mindMapsMap.set(mm.id, mm);
    }
    for (const mmi of Object.values(map.mindMapInstance || {})) {
      if (mmi.id) {
        mindMapInstancesMap.set(mmi.id, {
          ...mmi,
          whiteboardId: mmi.whiteboardId || sourceWhiteboardId,
        });
      }
    }
    for (const mmn of Object.values(map.mindMapNode || {})) {
      if (mmn.id) mindMapNodesMap.set(mmn.id, mmn);
    }
    for (const mmtn of Object.values(map.mindMapTextNode || {})) {
      if (mmtn.id) mindMapTextNodesMap.set(mmtn.id, mmtn);
    }
    for (const mmcn of Object.values(map.mindMapCardNode || {})) {
      if (mmcn.id) mindMapCardNodesMap.set(mmcn.id, mmcn);
    }

    return Array.from(new Set(discoveredChildIds));
  };

  const schemaVersion = await getHeptabaseSchemaVersion(rootWhiteboardId);

  // Fetch root whiteboard + root metadata in parallel
  const [rootPayload, rootMeta] = await Promise.all([
    fetchSingleLiveWhiteboard(rootWhiteboardId, schemaVersion),
    fetchWhiteboardMeta([rootWhiteboardId], schemaVersion),
  ]);

  for (const wb of Object.values(rootMeta)) {
    if (wb.id) whiteboardsMap.set(wb.id, wb);
  }

  // Recursively fetch nested child whiteboards (max depth 2, max 16 whiteboards for safety)
  let queue = mergePayload(rootPayload, rootWhiteboardId);
  let depth = 0;

  while (queue.length > 0 && depth < 2 && visited.size < 16) {
    const batch = queue.filter((id) => !visited.has(id)).slice(0, 16 - visited.size);
    if (batch.length === 0) break;

    for (const id of batch) visited.add(id);

    const [childResults, childMetas] = await Promise.all([
      Promise.allSettled(
        batch.map((id) => fetchSingleLiveWhiteboard(id, schemaVersion))
      ),
      fetchWhiteboardMeta(batch, schemaVersion),
    ]);

    for (const wb of Object.values(childMetas)) {
      if (wb.id && !whiteboardsMap.has(wb.id)) {
        whiteboardsMap.set(wb.id, wb);
      }
    }

    const nextQueue: string[] = [];
    childResults.forEach((result, idx) => {
      if (result.status === "fulfilled") {
        const more = mergePayload(result.value, batch[idx]);
        nextQueue.push(...more);
      }
    });

    queue = nextQueue;
    depth += 1;
  }

  return {
    rootWhiteboardId,
    whiteboards: Array.from(whiteboardsMap.values()),
    whiteboardInstances: Array.from(whiteboardInstancesMap.values()),
    cards: Array.from(cardsMap.values()),
    cardInstances: Array.from(cardInstancesMap.values()),
    sections: Array.from(sectionsMap.values()),
    sectionObjectRelations: Array.from(sectionRelationsMap.values()),
    connections: Array.from(connectionsMap.values()),
    files: Array.from(filesMap.values()),
    mindMaps: Array.from(mindMapsMap.values()),
    mindMapInstances: Array.from(mindMapInstancesMap.values()),
    mindMapNodes: Array.from(mindMapNodesMap.values()),
    mindMapTextNodes: Array.from(mindMapTextNodesMap.values()),
    mindMapCardNodes: Array.from(mindMapCardNodesMap.values()),
  };
}

async function fetchLegacyWhiteboard(
  secret: string
): Promise<RawWhiteboardResponse> {
  const url = `${HEPTABASE_LEGACY_ENDPOINT}?secret=${encodeURIComponent(
    secret
  )}`;

  const res = await fetch(url, {
    next: {
      revalidate: siteConfig.revalidateSeconds,
      tags: ["heptabase"],
    },
    headers: {
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(
      `Failed to fetch Heptabase public whiteboard (${res.status} ${res.statusText})`
    );
  }

  const text = await res.text();
  return JSON.parse(text) as RawWhiteboardResponse;
}

export async function getGardenData(): Promise<GardenData> {
  const id = siteConfig.whiteboardId.trim();
  const raw = isLiveWhiteboardId(id)
    ? await fetchLiveWhiteboardTree(id)
    : await fetchLegacyWhiteboard(id);
  return parseWhiteboardData(raw);
}
