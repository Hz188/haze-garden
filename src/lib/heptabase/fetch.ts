import { siteConfig } from "@/config/site";
import { parseWhiteboardData } from "./parser";
import {
  GardenData,
  RawCard,
  RawCardInstance,
  RawConnection,
  RawFile,
  RawSection,
  RawSectionObjectRelation,
  RawWhiteboardResponse,
} from "./types";

const HEPTABASE_LEGACY_ENDPOINT =
  "https://api.heptabase.com/v1/whiteboard-sharing/";
const HEPTABASE_LIVE_ENDPOINT =
  "https://api.heptabase.com/v1/collaboration/getAllDataForWhiteboard";
const HEPTABASE_OBJECTS_MAP_ENDPOINT =
  "https://api.heptabase.com/v1/getObjectsMapV2";
const HEPTABASE_SCHEMA_VERSION = "145";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isLiveWhiteboardId(id: string): boolean {
  return UUID_REGEX.test(id.trim());
}

interface LiveWhiteboardApiResponse {
  accessibleObjectMap?: {
    whiteboard?: Record<string, { id: string; name?: string }>;
    card?: Record<string, RawCard>;
    cardInstance?: Record<string, RawCardInstance>;
    section?: Record<string, RawSection>;
    sectionObjectRelation?: Record<string, RawSectionObjectRelation>;
    connection?: Record<string, RawConnection>;
    file?: Record<string, RawFile>;
  };
}

async function fetchLiveWhiteboard(
  whiteboardId: string
): Promise<RawWhiteboardResponse> {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "Heptabase-Db-Schema-Version": HEPTABASE_SCHEMA_VERSION,
  };

  const fetchOpts = {
    next: {
      revalidate: siteConfig.revalidateSeconds,
      tags: ["heptabase"],
    },
  };

  const [dataRes, metaRes] = await Promise.all([
    fetch(HEPTABASE_LIVE_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({
        whiteboardId,
        doFetchDataForWhiteboardQuickRender: false,
        permissionCheckMode: "public",
      }),
      ...fetchOpts,
    }),
    fetch(HEPTABASE_OBJECTS_MAP_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({
        objects: [{ objectType: "whiteboard", objectId: whiteboardId }],
        permissionCheckMode: "public",
      }),
      ...fetchOpts,
    }).catch(() => null),
  ]);

  if (!dataRes.ok) {
    throw new Error(
      `Failed to fetch live Heptabase whiteboard (${dataRes.status} ${dataRes.statusText})`
    );
  }

  const live = (await dataRes.json()) as LiveWhiteboardApiResponse;
  const map = live.accessibleObjectMap || {};

  let whiteboardName: string | undefined;
  if (metaRes && metaRes.ok) {
    try {
      const meta = (await metaRes.json()) as {
        objectsMap?: {
          whiteboard?: Record<string, { id: string; name?: string }>;
        };
      };
      whiteboardName = meta.objectsMap?.whiteboard?.[whiteboardId]?.name;
    } catch {
      // ignore optional metadata error
    }
  }

  const whiteboards = Object.values(map.whiteboard || {});
  if (whiteboards.length === 0 && whiteboardName) {
    whiteboards.push({ id: whiteboardId, name: whiteboardName });
  }

  return {
    whiteboards,
    cards: Object.values(map.card || {}),
    cardInstances: Object.values(map.cardInstance || {}),
    sections: Object.values(map.section || {}),
    sectionObjectRelations: Object.values(map.sectionObjectRelation || {}),
    connections: Object.values(map.connection || {}),
    files: Object.values(map.file || {}),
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
    ? await fetchLiveWhiteboard(id)
    : await fetchLegacyWhiteboard(id);
  return parseWhiteboardData(raw);
}
