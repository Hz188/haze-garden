import { NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/config/site";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;

  if (!fileId || !UUID_REGEX.test(fileId)) {
    return NextResponse.json({ error: "Invalid fileId" }, { status: 400 });
  }

  try {
    const res = await fetch(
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
