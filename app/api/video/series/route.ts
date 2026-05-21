import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware/auth";
import { withRateLimit } from "@/lib/middleware/rateLimit";

const seriesSchema = z.object({
  name: z.string().min(1).max(200),
  niche: z.string().min(1).max(100),
  voiceId: z.string().min(1),
  voiceLocale: z.string().default("en-US"),
  videoStyle: z.enum(["TALKING_HEAD", "SLIDESHOW", "BROLL_VOICEOVER", "AVATAR"]),
  captionStyle: z.string().default("bold_white"),
  avatarId: z.string().optional().nullable(),
  publishPlatforms: z.array(
    z.enum(["YOUTUBE", "TIKTOK", "INSTAGRAM"])
  ),
  videoDuration: z.number().int().min(30).max(180),
  autoPublish: z.boolean().default(false),
});

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const series = await prisma.videoSeries.findMany({
      where: { userId: auth.user.id },
      include: { episodes: { orderBy: { episodeNumber: "asc" } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(series);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch series" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const rateLimited = await withRateLimit(auth.user.id);
  if (rateLimited) return rateLimited;

  try {
    const body = await request.json();
    const data = seriesSchema.parse(body);

    const series = await prisma.videoSeries.create({
      data: {
        userId: auth.user.id,
        ...data,
      },
    });

    return NextResponse.json(series, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create series" },
      { status: 500 }
    );
  }
}
