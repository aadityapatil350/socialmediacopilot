import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware/auth";
import { withRateLimit } from "@/lib/middleware/rateLimit";
import { checkPostLimit } from "@/lib/middleware/planGuard";
import { postSchedulerQueue } from "@/lib/bullmq/queues";

const scheduleSchema = z.object({
  postId: z.string().optional(),
  content: z.string().min(1).max(10000),
  mediaUrls: z.array(z.string().url()).default([]),
  platforms: z
    .array(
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
    )
    .min(1),
  scheduledAt: z.string().datetime().optional(),
  postNow: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const rateLimited = await withRateLimit(auth.user.id);
  if (rateLimited) return rateLimited;

  try {
    const body = await request.json();
    const data = scheduleSchema.parse(body);

    // Check plan limits
    const planCheck = await checkPostLimit(auth.user.id);
    if (!planCheck.allowed) {
      return NextResponse.json(
        {
          error: "Post limit reached",
          currentUsage: planCheck.currentUsage,
          limit: planCheck.limit,
          plan: planCheck.plan,
        },
        { status: 402 }
      );
    }

    // Create or update post
    const post = data.postId
      ? await prisma.post.update({
          where: { id: data.postId },
          data: {
            content: data.content,
            mediaUrls: data.mediaUrls,
            platforms: data.platforms,
            scheduledAt: data.postNow
              ? new Date()
              : data.scheduledAt
              ? new Date(data.scheduledAt)
              : null,
            status: "SCHEDULED",
          },
        })
      : await prisma.post.create({
          data: {
            userId: auth.user.id,
            content: data.content,
            mediaUrls: data.mediaUrls,
            platforms: data.platforms,
            scheduledAt: data.postNow
              ? new Date()
              : data.scheduledAt
              ? new Date(data.scheduledAt)
              : null,
            status: "SCHEDULED",
          },
        });

    // Add to BullMQ
    const delay = data.postNow
      ? 0
      : data.scheduledAt
      ? Math.max(0, new Date(data.scheduledAt).getTime() - Date.now())
      : 0;

    // Remove any existing failed/waiting job with the same ID before re-adding
    const existingJob = await postSchedulerQueue.getJob(`post-${post.id}`);
    if (existingJob) await existingJob.remove();

    const job = await postSchedulerQueue.add(
      "publish",
      { postId: post.id },
      {
        delay,
        jobId: `post-${post.id}`,
        removeOnComplete: true,
        removeOnFail: false,
      }
    );

    await prisma.post.update({
      where: { id: post.id },
      data: { jobId: job.id },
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
      { error: "Failed to schedule post" },
      { status: 500 }
    );
  }
}
