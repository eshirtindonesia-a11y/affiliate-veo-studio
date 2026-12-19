import { NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/gemini";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uri = searchParams.get("uri");

    if (!uri) {
      return NextResponse.json(
        { error: "Parameter uri wajib ada." },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(uri);
    } catch {
      return NextResponse.json(
        { error: "URI video tidak valid." },
        { status: 400 }
      );
    }

    if (
      parsedUrl.protocol !== "https:" ||
      (!parsedUrl.hostname.endsWith("googleapis.com") &&
        !parsedUrl.hostname.endsWith("google.com"))
    ) {
      return NextResponse.json(
        { error: "Host URI video tidak diizinkan." },
        { status: 403 }
      );
    }

    const apiKey = resolveApiKey(request);

    const upstream = await fetch(parsedUrl.toString(), {
      headers: {
        "x-goog-api-key": apiKey,
      },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Gagal mengunduh video dari Google (${upstream.status}).` },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get("content-type") || "video/mp4";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": 'inline; filename="tiktok-affiliate-veo.mp4"',
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Veo Download Error:", error);
    const message =
      error instanceof Error ? error.message : "Gagal memuat video.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
