import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware/auth";
import { withRateLimit } from "@/lib/middleware/rateLimit";

const createPostSchema = z.object({
  content: z.string().min(1).max(10000),
  mediaUrls: z.array(z.string().url()).default([]),
  platforms: z.array(
    z.enum([
      "INSTAGRAM",
      "YOUTUBE",
      "TIKTOK",
      "FACEBOOK",
      "LINKEDIN",
      "TWITTER",
      "PINTEREST",
      "DISCORD",
      "SLACK",
    ])
  ),
  scheduledAt: z.string().datetime().optional(),
});

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const posts = await prisma.post.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(posts);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch posts" },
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
    const data = createPostSchema.parse(body);

    const post = await prisma.post.create({
      data: {
        userId: auth.user.id,
        content: data.content,
        mediaUrls: data.mediaUrls,
        platforms: data.platforms,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        status: "DRAFT",
      },
    });

    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create post" },
      { status: 500 }
    );
  }
}
