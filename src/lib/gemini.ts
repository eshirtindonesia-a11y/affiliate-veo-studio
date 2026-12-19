import { GoogleGenAI } from "@google/genai";

export function resolveApiKey(request?: Request): string {
  const headerKey = request?.headers.get("x-gemini-api-key")?.trim();
  const envKey = process.env.GEMINI_API_KEY?.trim();
  const apiKey = headerKey || envKey;

  if (!apiKey || apiKey === "your_google_ai_studio_api_key_here") {
    throw new Error(
      "GEMINI_API_KEY belum dikonfigurasi. Masukkan Google AI Studio API Key di Pengaturan (ikon gerigi) atau di file .env.local."
    );
  }
  return apiKey;
}

export function createGeminiClient(request?: Request): GoogleGenAI {
  const apiKey = resolveApiKey(request);
  return new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
}
