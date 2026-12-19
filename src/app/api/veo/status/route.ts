import { NextResponse } from "next/server";
import { GenerateVideosOperation } from "@google/genai";
import { createGeminiClient } from "@/lib/gemini";

export const maxDuration = 60;

interface VeoStatusBody {
  operation: GenerateVideosOperation;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VeoStatusBody;

    if (!body?.operation?.name) {
      return NextResponse.json(
        { error: "Operation tidak valid." },
        { status: 400 }
      );
    }

    const ai = createGeminiClient(request);
    const updatedOp = await ai.operations.getVideosOperation({
      operation: body.operation,
    });

    const videoUri =
      updatedOp.response?.generatedVideos?.[0]?.video?.uri ?? null;
    const opError = updatedOp.error
      ? JSON.stringify(updatedOp.error)
      : null;

    return NextResponse.json({
      done: Boolean(updatedOp.done),
      videoUri,
      error: opError,
      operation: updatedOp,
    });
  } catch (error) {
    console.error("Veo Status Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memeriksa status generasi video Veo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
