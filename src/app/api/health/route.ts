import { NextResponse } from "next/server";
import { connection } from "next/server";

export async function GET() {
  await connection();
  const envKey = process.env.GEMINI_API_KEY?.trim();
  const hasServerKey = Boolean(
    envKey && envKey !== "your_google_ai_studio_api_key_here"
  );
  return NextResponse.json({ hasServerKey });
}
