import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { createGeminiClient } from "@/lib/gemini";
import { AgentResult, BriefInput } from "@/lib/types";

export const maxDuration = 60;

interface AgentRequestBody {
  imageBase64: string;
  imageMimeType: string;
  brief: BriefInput;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AgentRequestBody;

    if (!body?.imageBase64 || !body?.imageMimeType) {
      return NextResponse.json(
        { error: "Foto produk wajib diunggah sebelum menjalankan agent." },
        { status: 400 }
      );
    }

    const ai = createGeminiClient(request);
    const { brief } = body;
    const model = brief.geminiModel || "gemini-2.5-flash";

    const systemInstruction = `You are a world-class AI Creative Director, Prompt Architect for Google Veo, and TikTok Affiliate Strategist specializing in hyper-realistic Indonesian UGC (User-Generated Content) product videos.

Your job is to run a 3-stage internal agent workflow on the uploaded product photo + user brief:
1. [Vision Analyzer]: Inspect the uploaded product photo in extreme detail—exact product category, packaging geometry, material finish (matte, glossy, glass, plastic), colors, typography/label text, and realistic scale relative to a human hand.
2. [Veo Master Prompt Architect]: Write ONE cohesive, ultra-realistic English Master Prompt optimized for Google Veo (image-to-video / text-to-video).
   - MUST preserve the exact appearance, colors, shape, and label details of the uploaded product.
   - MUST faithfully translate and elevate every user detail: visual style, exact background/location (e.g. Indonesian residential neighborhood outside a black-interior Toyota Innova front-left passenger seat), exact hand/model appearance (e.g. Indonesian woman's hand with manicured nail art, white lace shirt sleeve, thin gold bracelet), camera physics (handheld smartphone 9:16 vertical, subtle natural micro-shake, authentic iPhone HDR daylight, realistic skin pores, fabric weave, natural reflections on car glass/product), and smooth realistic motion.
   - Avoid buzzwords like "8k octane render" or "3d cgi"; instead use real-world cinematography and smartphone UGC realism cues so the output looks indistinguishable from real footage shot on an iPhone in Indonesia.
3. [TikTok Affiliate Strategist]: Write 3 high-converting TikTok Affiliate video script variations in natural, conversational Indonesian (Bahasa Indonesia sehari-hari ala kreator TikTok lokal yang jujur dan persuasif, bukan bahasa kaku iklan TV), complete with 3-second scroll-stopping Hooks, Problem/Demo Body, CTA Keranjang Kuning, and On-Screen Text cues.`;

    const userPrompt = `Analisis foto produk ini dan buat output lengkap sesuai brief berikut:

- Nama Produk (opsional dari user): ${brief.productName || "(deteksi otomatis dari foto)"}
- Catatan Produk / Keunggulan: ${brief.productNotes || "(deteksi otomatis dari foto)"}
- Style Visual: ${brief.visualStyle}
- Tempat / Background: ${brief.backgroundSetting}
- Tampilan Tangan / Model: ${brief.handAndModel}
- Aksi / Gerakan Produk: ${brief.motionAction}
- Rasio Video: ${brief.aspectRatio}
- Mode Output: ${brief.outputMode === "MASTER_PROMPT_ONLY" ? "HANYA TEKS MASTER PROMPT (siap copy ke Veo/Flow/Whisk, JANGAN generate gambar)" : "Master Prompt + Render Video Google Veo"}

Pastikan Master Prompt sangat detail, realistis, sinematik namun tetap autentik seperti rekaman smartphone kreator TikTok Indonesia, dan mempertahankan bentuk serta label produk asli dari foto.`;

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: body.imageBase64,
                mimeType: body.imageMimeType,
              },
            },
            { text: userPrompt },
          ],
        },
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            productAnalysis: {
              type: Type.OBJECT,
              properties: {
                productType: { type: Type.STRING },
                brandAndLabel: { type: Type.STRING },
                colorsAndMaterial: { type: Type.STRING },
                sizeAndGrip: { type: Type.STRING },
                keySellingPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                "productType",
                "brandAndLabel",
                "colorsAndMaterial",
                "sizeAndGrip",
                "keySellingPoints",
              ],
            },
            masterPrompt: { type: Type.STRING },
            masterPromptIndonesianSummary: { type: Type.STRING },
            negativePrompt: { type: Type.STRING },
            cameraAndLightingNotes: { type: Type.STRING },
            tiktokScripts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  angle: { type: Type.STRING },
                  hook: { type: Type.STRING },
                  body: { type: Type.STRING },
                  cta: { type: Type.STRING },
                  onScreenText: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  estimatedDuration: { type: Type.STRING },
                },
                required: [
                  "angle",
                  "hook",
                  "body",
                  "cta",
                  "onScreenText",
                  "estimatedDuration",
                ],
              },
            },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            caption: { type: Type.STRING },
          },
          required: [
            "productAnalysis",
            "masterPrompt",
            "masterPromptIndonesianSummary",
            "negativePrompt",
            "cameraAndLightingNotes",
            "tiktokScripts",
            "hashtags",
            "caption",
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Gemini tidak mengembalikan respons teks.");
    }

    const parsed = JSON.parse(text) as AgentResult;
    return NextResponse.json({ result: parsed });
  } catch (error) {
    console.error("Agent API Error:", error);
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan pada agent.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
