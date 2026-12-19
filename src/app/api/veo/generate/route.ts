import { NextResponse } from "next/server";
import { createGeminiClient } from "@/lib/gemini";
import { AspectRatioOption } from "@/lib/types";

export const maxDuration = 60;

interface VeoGenerateBody {
  prompt: string;
  aspectRatio?: AspectRatioOption;
  veoModel?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VeoGenerateBody;

    if (!body?.prompt?.trim()) {
      return NextResponse.json(
        { error: "Master Prompt wajib diisi untuk generate video Veo." },
        { status: 400 }
      );
    }

    const ai = createGeminiClient(request);
    const model = body.veoModel || "veo-2.0-generate-001";
    const aspectRatio = body.aspectRatio || "9:16";

    const operation = await ai.models.generateVideos({
      model,
      prompt: body.prompt,
      ...(body.imageBase64 && body.imageMimeType
        ? {
            image: {
              imageBytes: body.imageBase64,
              mimeType: body.imageMimeType,
            },
          }
        : {}),
      config: {
        aspectRatio,
        numberOfVideos: 1,
      },
    });

    return NextResponse.json({ operation });
  } catch (error) {
    console.error("Veo Generate Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memulai generasi video Veo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
