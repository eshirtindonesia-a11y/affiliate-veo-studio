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
   - MANDATORY FIRST-PERSON POV: Every single image prompt MUST be framed strictly from a First-Person POV (camera positioned at the creator's eye/chest level looking down/forward at their own hand holding or interacting with the product, authentic personal perspective).
   - MANDATORY IN-CAR LEGS VISIBILITY RULE: If the user's setting/background is inside a car (e.g., mentions "mobil", "car", "innova", "kursi penumpang", "interior"), the First-Person POV framing MUST angle slightly downward so the creator's clothed lower body matching the selected "Jenis Pakaian" (${brief.clothingType}) and clean shoes/footwear resting naturally on the car floor mat are clearly visible in the lower portion of the frame alongside the hand holding the product (NEVER bare legs, NEVER bare feet, NEVER mini skirt, NEVER shorts). Also include "bare legs, bare feet, barefoot, mini skirt, shorts" in negativePrompt.
   - MANDATORY SINGLE CONSISTENT SCENE & ZERO GLITCH: Frame ONE cohesive, consistent scene with stable anatomy (natural 5-fingered hand), crisp focus, and zero visual glitches or artifacts.
   - MANDATORY BRAND ORNAMENT PRESERVATION: Every prompt MUST explicitly instruct to strictly preserve all existing brand ornaments, logos, emblems, typography, label text, decorative patterns, embossing, and exact packaging colors/details from the uploaded reference photo with zero distortion, alteration, or hallucinated text.
   - MANDATORY INLINE NEGATIVE PROMPT: End every "promptText" with a newline followed by "Negative prompt: " containing the exact negative keywords (e.g., multiple scenes, split screen, collage, glitch, artifacts, distorted hands, extra fingers, third-person view, distorted logo, altered brand ornament, blurred label, CGI, plastic skin, watermark) AND also populate the "negativePrompt" field with those keywords.
   - Each option must offer a different realistic First-Person POV framing/angle (e.g., Option 1: Natural First-Person Handheld POV, Option 2: First-Person Close-Up Detail & Brand Ornament Focus, Option 3: First-Person Aesthetic Lifestyle POV).
   - Must include authentic Indonesian setting details, realistic skin texture, exact gender ("${brief.modelGender}"), clothing type ("${brief.clothingType}"), and hand/nail details from the user brief, natural daylight, smartphone/DSLR photography cues, and zero CGI/plastic look.
   - Leave "hookTextOverlay" as empty string "" for image prompts.
3. [10-Second No-Dialogue Video Prompt Architect] (${wantVideo ? "ACTIVE - generate 3 distinct prompt options" : "INACTIVE - return empty array []"}):
   - Write 3 distinct, ultra-realistic English Video Generation Prompts (for Google Veo / Flow / Kling / Sora) strictly designed for a **10-second duration** and **NO DIALOGUE / NO SPEAKING** (silent visual storytelling with natural ambient sound only; zero talking, zero lip-sync, zero voiceover).
   - MANDATORY SINGLE CONSISTENT SCENE (NO CUTS) & ZERO GLITCH: Every video prompt MUST be strictly **ONE single continuous, uninterrupted 10-second shot in ONE consistent scene** (same location, same lighting, same hand/outfit, zero scene cuts, zero jump cuts, zero transitions, zero camera teleporting). Explicitly enforce **zero glitches** (smooth artifact-free motion, stable natural 5-fingered hand anatomy, zero flickering, zero morphing, zero warping, zero frame drops).
   - MANDATORY FIRST-PERSON POV: Every single video prompt MUST be shot strictly in First-Person POV (camera from the creator's own eye-level perspective looking at their own hand holding, tilting, and showcasing the product—never a third-person external camera).
   - MANDATORY IN-CAR LEGS VISIBILITY RULE: If the user's setting/background is inside a car (e.g., mentions "mobil", "car", "innova", "kursi penumpang", "interior"), the First-Person POV camera MUST be angled slightly downward so the creator's clothed lower body matching the selected "Jenis Pakaian" (${brief.clothingType}) and clean shoes/footwear resting naturally on the car floor mat remain clearly visible in the lower portion of the frame throughout the 10-second shot (NEVER bare legs, NEVER bare feet, NEVER mini skirt, NEVER shorts). Also include "bare legs, bare feet, barefoot, mini skirt, shorts" in negativePrompt.
   - MANDATORY BRAND ORNAMENT PRESERVATION: Every prompt MUST explicitly instruct to strictly preserve all existing brand ornaments, logos, emblems, typography, label text, and packaging details on the product throughout the entire 10-second motion without warping, blurring, or changing any brand element.
   - MANDATORY OPENING TEXT OVERLAY HOOK: At the beginning of the video (0-3 seconds), each prompt MUST explicitly instruct a clean, bold, scroll-stopping TikTok-style on-screen text overlay in the upper-third safe zone containing a **strong hook in Bahasa Indonesia directly related to the product** (${brief.customHookOverlay ? `use this exact hook: "${brief.customHookOverlay}"` : "auto-create a strong, distinct curiosity/benefit hook in Bahasa Indonesia tailored to the product"}). Put that exact Indonesian hook string in "hookTextOverlay" AND embed it verbatim inside "promptText" (e.g., At 0-3 seconds, a clean modern bold white sans-serif TikTok text overlay with soft black drop-shadow appears cleanly in the upper-third safe zone reading: "<hookTextOverlay>").
   - Each prompt MUST clearly describe smooth, realistic motion within that ONE continuous 10-second shot (0-3s opening hook text overlay + First-Person POV establishing hold, 3-7s gentle product rotation/showcase keeping brand ornaments crisp, 7-10s close-up hero hold) in ${brief.aspectRatio} vertical/horizontal framing.
   - Each option must offer a different realistic First-Person POV camera & hand motion style (e.g., Option 1: Smooth First-Person Handheld Review Motion, Option 2: First-Person Slow Push-In & Brand Ornament Showcase, Option 3: Natural First-Person POV Inspection).
   - MANDATORY INLINE NEGATIVE PROMPT: Explicitly include "Single continuous 10-second shot, one consistent scene, no scene cuts, zero glitch, First-Person POV, strictly preserve all brand ornaments and logo details, no dialogue, no talking, no speech, natural ambient sound only" in the promptText, AND end every "promptText" with a newline followed by "Negative prompt: multiple scenes, scene cuts, jump cuts, transitions, glitch, flickering, morphing, warping, frame artifacts, distorted hands, extra fingers, third-person view, distorted logo, altered brand ornament, talking, speaking, dialogue, mouth movement, voiceover, messy watermark, CGI" (do NOT put "text" or "subtitles" in negativePrompt since the opening hook text overlay is intentional). Also mirror those keywords in the "negativePrompt" field.
4. [TikTok SEO Captions & Hashtags]:
   - Write 3 distinct, SEO-friendly Indonesian TikTok affiliate caption options in "seoCaptions" (each with "angle" and "text").
   - Each caption must be short (1-2 punchy sentences), conversational, naturally include high-intent Indonesian TikTok search keywords relevant to the product (e.g. product category, key benefit, "rekomendasi", "review jujur"), and end with a subtle Keranjang Kuning CTA.
   - Vary the 3 angles (e.g., "SEO Search & Manfaat", "Problem - Solusi", "Review Jujur / Soft Selling").
   - Provide EXACTLY 5 relevant TikTok hashtags (starting with #, tailored to the specific product and Indonesian TikTok search) in "hashtags".`;

    const userPrompt = `Analisis foto produk ini dan buat pilihan prompt realistis sesuai brief berikut:

- Nama Produk (opsional): ${brief.productName || "(deteksi otomatis dari foto)"}
- Catatan Produk / Keunggulan: ${brief.productNotes || "(deteksi otomatis dari foto)"}
- Gender Model: ${brief.modelGender}
- Jenis Pakaian: ${brief.clothingType}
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
