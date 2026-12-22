import { NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import {
  getHeptabaseSchemaVersion,
  isLiveWhiteboardId,
} from "@/lib/heptabase/fetch";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  const cardId = request.nextUrl.searchParams.get("cardId");
  const mimeType = request.nextUrl.searchParams.get("type") || "image/png";

  if (!fileId || !UUID_REGEX.test(fileId)) {
    return NextResponse.json({ error: "Invalid fileId" }, { status: 400 });
  }

  try {
    let res: Response;

    if (isLiveWhiteboardId(siteConfig.whiteboardId) && cardId && UUID_REGEX.test(cardId)) {
      const schemaVersion = await getHeptabaseSchemaVersion(
        siteConfig.whiteboardId
      );
      res = await fetch("https://api.heptabase.com/v1/file", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Heptabase-Db-Schema-Version": schemaVersion,
        },
        body: JSON.stringify({
          token: "",
          fileId,
          type: mimeType,
          reference: {
            objectId: cardId,
            objectType: "card",
          },
          permissionCheckMode: "public",
        }),
        next: {
          revalidate: 3600,
        },
      });
    } else {
      res = await fetch(
        "https://api.heptabase.com/v1/getDownloadUrlFromWhiteboard",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fileId,
            secret: siteConfig.whiteboardId,
          }),
          next: {
            revalidate: 3600,
          },
        }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to resolve Heptabase file" },
        { status: res.status }
      );
    }

    const data = (await res.json()) as { signedUrl?: string };
    if (!data.signedUrl) {
      return NextResponse.json(
        { error: "Missing signedUrl in response" },
        { status: 404 }
      );
    }

    return NextResponse.redirect(data.signedUrl, {
      status: 302,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Error resolving Heptabase file" },
      { status: 500 }
    );
  }
}
