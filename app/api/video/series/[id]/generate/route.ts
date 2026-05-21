import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware/auth";
import { withRateLimit } from "@/lib/middleware/rateLimit";
import { checkVideoLimit } from "@/lib/middleware/planGuard";
import { videoPipelineQueue } from "@/lib/bullmq/queues";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const rateLimited = await withRateLimit(auth.user.id);
  if (rateLimited) return rateLimited;

  const { id } = await params;

  try {
    // Verify series ownership
    const series = await prisma.videoSeries.findFirst({
      where: { id, userId: auth.user.id },
      include: { episodes: { orderBy: { episodeNumber: "desc" }, take: 1 } },
    });

    if (!series) {
      return NextResponse.json(
        { error: "Series not found" },
        { status: 404 }
      );
    }

    // Check plan limits
    const planCheck = await checkVideoLimit(auth.user.id);
    if (!planCheck.allowed) {
      return NextResponse.json(
        {
          error: "Video limit reached",
          currentUsage: planCheck.currentUsage,
          limit: planCheck.limit,
          plan: planCheck.plan,
        },
        { status: 402 }
      );
    }

    // Create episode
    const nextEpisodeNumber =
      (series.episodes[0]?.episodeNumber ?? 0) + 1;

    const episode = await prisma.videoEpisode.create({
      data: {
        seriesId: series.id,
        episodeNumber: nextEpisodeNumber,
        title: `Episode ${nextEpisodeNumber}`,
        script: "",
        status: "PENDING",
      },
    });

    // Queue the video pipeline
    const job = await videoPipelineQueue.add(
      "generate",
      { episodeId: episode.id },
      {
        jobId: `video-${episode.id}`,
        removeOnComplete: true,
        removeOnFail: false,
      }
    );

    await prisma.videoEpisode.update({
      where: { id: episode.id },
      data: { jobId: job.id },
    });

    return NextResponse.json(episode, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate episode" },
      { status: 500 }
    );
  }
}
