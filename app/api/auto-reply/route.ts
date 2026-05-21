import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware/auth";
import { withRateLimit } from "@/lib/middleware/rateLimit";
import { checkAutoReplyLimit } from "@/lib/middleware/planGuard";

const autoReplySchema = z.object({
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
  triggerType: z.enum(["KEYWORD", "COMMENT_ON_POST", "ALL_COMMENTS"]),
  keywords: z.array(z.string()).default([]),
  replyTemplate: z.string().min(1).max(2000),
  useAI: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const rules = await prisma.autoReply.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(rules);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch rules" },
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
    const data = autoReplySchema.parse(body);

    const planCheck = await checkAutoReplyLimit(auth.user.id);
    if (!planCheck.allowed) {
      return NextResponse.json(
        {
          error: "Auto-reply limit reached",
          currentUsage: planCheck.currentUsage,
          limit: planCheck.limit,
          plan: planCheck.plan,
        },
        { status: 402 }
      );
    }

    const rule = await prisma.autoReply.create({
      data: {
        userId: auth.user.id,
        ...data,
      },
    });

    return NextResponse.json(rule, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create rule" },
      { status: 500 }
    );
  }
}
