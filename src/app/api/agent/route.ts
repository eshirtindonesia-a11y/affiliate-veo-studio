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

const promptOptionSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    styleTag: { type: Type.STRING },
    hookTextOverlay: { type: Type.STRING },
    promptText: { type: Type.STRING },
    negativePrompt: { type: Type.STRING },
    indonesianSummary: { type: Type.STRING },
    technicalNotes: { type: Type.STRING },
  },
  required: [
    "title",
    "styleTag",
    "hookTextOverlay",
    "promptText",
    "negativePrompt",
    "indonesianSummary",
    "technicalNotes",
  ],
};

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
    const model = brief.geminiModel || "gemini-3-flash-preview";
    const wantImage =
      brief.promptType === "IMAGE" || brief.promptType === "BOTH";
    const wantVideo =
      brief.promptType === "VIDEO_10S" || brief.promptType === "BOTH";

    const systemInstruction = `You are a world-class AI Creative Director and Prompt Architect specializing in hyper-realistic Indonesian TikTok Affiliate product content.
IMPORTANT: You ONLY generate text prompts. Do NOT generate images or videos.

Your workflow has 3 specialized agents:
1. [Vision Analyzer]: Inspect the uploaded product photo in extreme detail—exact product category, packaging shape, material finish (matte, glossy, glass, plastic), colors, visible label text, and realistic scale relative to a human hand.
2. [Image Prompt Architect] (${wantImage ? "ACTIVE - generate 3 distinct prompt options" : "INACTIVE - return empty array []"}):
   - Write 3 distinct, ultra-realistic English Image Generation Prompts (for Imagen / Nano Banana / Flux / Midjourney) in ${brief.aspectRatio} aspect ratio.
   - Each option must offer a different realistic framing/angle (e.g., Option 1: Natural Handheld POV, Option 2: Close-Up Detail & Texture, Option 3: Aesthetic Lifestyle Composition).
   - Must preserve the exact appearance, colors, shape, and label of the uploaded product.
   - Must include authentic Indonesian setting details, realistic skin texture, natural daylight, smartphone/DSLR photography cues, and zero CGI/plastic look.
   - Leave "hookTextOverlay" as empty string "" for image prompts.
3. [10-Second No-Dialogue Video Prompt Architect] (${wantVideo ? "ACTIVE - generate 3 distinct prompt options" : "INACTIVE - return empty array []"}):
   - Write 3 distinct, ultra-realistic English Video Generation Prompts (for Google Veo / Flow / Kling / Sora) strictly designed for a **10-second duration** and **NO DIALOGUE / NO SPEAKING** (silent visual storytelling with natural ambient sound only; zero talking, zero lip-sync, zero voiceover).
   - MANDATORY OPENING TEXT OVERLAY HOOK: At the beginning of the video (0-3 seconds), each prompt MUST explicitly instruct a clean, bold, scroll-stopping TikTok-style on-screen text overlay in the upper-third safe zone containing a **strong hook in Bahasa Indonesia directly related to the product** (${brief.customHookOverlay ? `use this exact hook: "${brief.customHookOverlay}"` : "auto-create a strong, distinct curiosity/benefit hook in Bahasa Indonesia tailored to the product"}). Put that exact Indonesian hook string in "hookTextOverlay" AND embed it verbatim inside "promptText" (e.g., At 0-3 seconds, a clean modern bold white sans-serif TikTok text overlay with soft black drop-shadow appears cleanly in the upper-third safe zone reading: "<hookTextOverlay>").
   - Each prompt MUST clearly describe smooth, realistic motion across a 10-second timeline (0-3s opening hook text overlay + establishing hold, 3-7s gentle product rotation/showcase, 7-10s close-up hero hold) in ${brief.aspectRatio} vertical/horizontal framing.
   - Each option must offer a different realistic camera & hand motion style (e.g., Option 1: Smooth Handheld Review Motion, Option 2: Slow Cinematic Push-In & Rotation, Option 3: Natural POV Unboxing/Showcase).
   - Explicitly include "10-second video, no dialogue, no talking, no speech, natural ambient sound only" in the promptText and reinforce "talking, speaking, dialogue, mouth movement, voiceover, messy watermark, CGI" in negativePrompt (do NOT put "text" or "subtitles" in negativePrompt since the opening hook text overlay is intentional).
4. [TikTok SEO Captions & Hashtags]:
   - Write 3 distinct, SEO-friendly Indonesian TikTok affiliate caption options in "seoCaptions" (each with "angle" and "text").
   - Each caption must be short (1-2 punchy sentences), conversational, naturally include high-intent Indonesian TikTok search keywords relevant to the product (e.g. product category, key benefit, "rekomendasi", "review jujur"), and end with a subtle Keranjang Kuning CTA.
   - Vary the 3 angles (e.g., "SEO Search & Manfaat", "Problem - Solusi", "Review Jujur / Soft Selling").
   - Provide EXACTLY 5 relevant TikTok hashtags (starting with #, tailored to the specific product and Indonesian TikTok search) in "hashtags".`;

    const userPrompt = `Analisis foto produk ini dan buat pilihan prompt realistis sesuai brief berikut:

- Nama Produk (opsional): ${brief.productName || "(deteksi otomatis dari foto)"}
- Catatan Produk / Keunggulan: ${brief.productNotes || "(deteksi otomatis dari foto)"}
- Style Visual: ${brief.visualStyle}
- Tempat / Background: ${brief.backgroundSetting}
- Tampilan Tangan / Model: ${brief.handAndModel}
- Aksi / Gerakan Produk (untuk video 10 detik): ${brief.motionAction}
- Rasio: ${brief.aspectRatio}
- Jenis Prompt yang Diminta: ${
      brief.promptType === "BOTH"
        ? "Keduanya (3 pilihan Prompt Gambar + 3 pilihan Prompt Video 10 Detik Tanpa Dialog)"
        : brief.promptType === "IMAGE"
          ? "Hanya Prompt Gambar (3 pilihan)"
          : "Hanya Prompt Video 10 Detik Tanpa Dialog (3 pilihan)"
    }

PERINTAH OUTPUT: JANGAN GENERATE FOTO ATAU VIDEO. HANYA BUAT TEKS MASTER PROMPT dengan bahasa Inggris yang sangat detail dan siap copy-paste, serta ringkasan Bahasa Indonesia di setiap pilihan.`;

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
        temperature: 0.75,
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
            seoCaptions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  angle: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ["angle", "text"],
              },
            },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            imagePrompts: {
              type: Type.ARRAY,
              items: promptOptionSchema,
            },
            video10sPrompts: {
              type: Type.ARRAY,
              items: promptOptionSchema,
            },
          },
          required: [
            "productAnalysis",
            "seoCaptions",
            "hashtags",
            "imagePrompts",
            "video10sPrompts",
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
