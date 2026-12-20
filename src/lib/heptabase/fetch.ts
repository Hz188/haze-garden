import { siteConfig } from "@/config/site";
import { parseWhiteboardData } from "./parser";
import { GardenData, RawWhiteboardResponse } from "./types";

const HEPTABASE_ENDPOINT =
  "https://api.heptabase.com/v1/whiteboard-sharing/";

export async function getGardenData(): Promise<GardenData> {
  const url = `${HEPTABASE_ENDPOINT}?secret=${encodeURIComponent(
    siteConfig.whiteboardId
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
  const raw = JSON.parse(text) as RawWhiteboardResponse;
  return parseWhiteboardData(raw);
}
