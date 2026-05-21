import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware/auth";
import { fetchElevenLabsVoices } from "@/lib/video/voiceover";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const voices = await fetchElevenLabsVoices();

    const categorized = {
      international: voices.filter(
        (v) => !v.labels?.accent?.toLowerCase().includes("indian")
      ),
      local: voices.filter((v) =>
        v.labels?.accent?.toLowerCase().includes("indian")
      ),
    };

    return NextResponse.json(categorized);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch voices" },
      { status: 500 }
    );
  }
}
