import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/middleware/auth";
import { withRateLimit } from "@/lib/middleware/rateLimit";

const aiWriteSchema = z.object({
  platform: z.enum([
    "INSTAGRAM",
    "YOUTUBE",
    "TIKTOK",
    "FACEBOOK",
    "LINKEDIN",
    "TWITTER",
    "PINTEREST",
    "DISCORD",
    "SLACK",
  ]),
  topic: z.string().min(1).max(500),
  tone: z.string().default("professional"),
});

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const rateLimited = await withRateLimit(auth.user.id);
  if (rateLimited) return rateLimited;

  try {
    const body = await request.json();
    const data = aiWriteSchema.parse(body);

    const platformInstructions: Record<string, string> = {
      TWITTER: "Write a tweet under 280 characters. Be punchy and engaging. You may use 1-2 relevant hashtags at the end.",
      LINKEDIN: "Write a professional LinkedIn post. Use line breaks for readability. Can be 150-300 words. End with a question or call to action.",
      INSTAGRAM: "Write an Instagram caption with emojis. Include 5-10 relevant hashtags at the end.",
      FACEBOOK: "Write a friendly Facebook post. Conversational tone, 1-3 short paragraphs.",
      TIKTOK: "Write a short TikTok video caption with trending hashtags and emojis.",
      YOUTUBE: "Write a YouTube video description. Include a hook, main points, and call to subscribe.",
      PINTEREST: "Write a Pinterest pin description. Keyword-rich, under 500 characters.",
      DISCORD: "Write a Discord announcement message. Casual and engaging.",
      SLACK: "Write a Slack channel message. Professional but friendly.",
    };

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXTAUTH_URL ?? "http://localhost:3003",
        "X-Title": "Social Copilot",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b:free",
        messages: [
          {
            role: "system",
            content: `You are a social media expert. ${platformInstructions[data.platform]} Tone: ${data.tone}. Return only the post text, no preamble, no explanation, no quotes around it.`,
          },
          {
            role: "user",
            content: `Write a ${data.platform.toLowerCase()} post about: ${data.topic}`,
          },
        ],
        max_tokens: 600,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("OpenRouter error:", err);
      return NextResponse.json({ error: "Failed to generate content" }, { status: 500 });
    }

    const result = await response.json() as {
      choices: { message: { content: string } }[];
    };

    const content = result.choices?.[0]?.message?.content?.trim() ?? "";
    return NextResponse.json({ content });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to generate content" }, { status: 500 });
  }
}
