import { Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { PrismaClient } from "@/app/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { generateScript } from "@/lib/video/scriptGen";
import { generateVoiceover } from "@/lib/video/voiceover";
import { generateImage } from "@/lib/video/imageGen";
import { generateAvatarVideo } from "@/lib/video/avatar";
import { composeVideo } from "@/lib/video/composer";
import { createClient } from "@supabase/supabase-js";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface VideoJobData {
  episodeId: string;
}

async function uploadToStorage(
  buffer: Buffer,
  path: string,
  contentType: string
): Promise<string> {
  const { error } = await supabase.storage
    .from("videos")
    .upload(path, buffer, { contentType, upsert: true });

  if (error) throw new Error(`Upload failed: ${error.message}`);

  const {
    data: { publicUrl },
  } = supabase.storage.from("videos").getPublicUrl(path);

  return publicUrl;
}

async function processVideo(job: Job<VideoJobData>) {
  const { episodeId } = job.data;

  const episode = await prisma.videoEpisode.findUniqueOrThrow({
    where: { id: episodeId },
    include: {
      series: {
        include: {
          episodes: {
            where: { status: "DONE" },
            select: { title: true },
          },
        },
      },
    },
  });

  const series = episode.series;

  // STEP 1: Script Generation
  await prisma.videoEpisode.update({
    where: { id: episodeId },
    data: { status: "PENDING" },
  });

  const script = await generateScript({
    niche: series.niche,
    seriesName: series.name,
    duration: series.videoDuration,
    style: series.videoStyle,
    episodeNumber: episode.episodeNumber,
    previousTitles: series.episodes.map((e) => e.title),
  });

  await prisma.videoEpisode.update({
    where: { id: episodeId },
    data: {
      title: script.title,
      script: JSON.stringify(script),
      status: "SCRIPT_READY",
    },
  });

  await job.updateProgress(20);

  // STEP 2: Voiceover
  await prisma.videoEpisode.update({
    where: { id: episodeId },
    data: { status: "RENDERING" },
  });

  const fullScriptText = [
    script.hook,
    ...script.sections.map((s) => s.text),
    script.cta,
  ].join(" ");

  const voiceover = await generateVoiceover({
    text: fullScriptText,
    voiceId: series.voiceId,
  });

  const audioPath = `episodes/${episodeId}/voiceover.mp3`;
  const audioUrl = await uploadToStorage(
    voiceover.audioBuffer,
    audioPath,
    "audio/mpeg"
  );

  await prisma.videoEpisode.update({
    where: { id: episodeId },
    data: { audioUrl },
  });

  await job.updateProgress(40);

  // STEP 3: Visual Generation
  let imageUrls: string[] = [];
  let avatarVideoUrl: string | undefined;

  if (
    series.videoStyle === "TALKING_HEAD" ||
    series.videoStyle === "AVATAR"
  ) {
    // STEP 4: Avatar
    if (series.avatarId) {
      const avatarResult = await generateAvatarVideo({
        avatarId: series.avatarId,
        scriptText: fullScriptText,
        audioUrl,
        voiceId: series.voiceId,
      });

      const avatarPath = `episodes/${episodeId}/avatar.mp4`;
      avatarVideoUrl = await uploadToStorage(
        avatarResult.buffer,
        avatarPath,
        "video/mp4"
      );
    }
  } else {
    // Generate images for each section
    for (let i = 0; i < script.sections.length; i++) {
      const section = script.sections[i];
      const result = await generateImage({
        prompt: section.visualPrompt,
      });

      const imagePath = `episodes/${episodeId}/image-${i}.png`;
      const imageUrl = await uploadToStorage(
        result.buffer,
        imagePath,
        "image/png"
      );
      imageUrls.push(imageUrl);
    }
  }

  await job.updateProgress(70);

  // STEP 5: Compose Final Video
  const composed = await composeVideo({
    audioUrl,
    imageUrls,
    avatarVideoUrl,
    script: fullScriptText,
    captionStyle: series.captionStyle,
    duration: series.videoDuration,
  });

  const videoPath = `episodes/${episodeId}/final.mp4`;
  const videoUrl = await uploadToStorage(
    composed.buffer,
    videoPath,
    "video/mp4"
  );

  await prisma.videoEpisode.update({
    where: { id: episodeId },
    data: { videoUrl, status: "DONE" },
  });

  await job.updateProgress(100);

  // STEP 6: Auto-publish
  if (series.autoPublish && series.publishPlatforms.length > 0) {
    const { Queue } = await import("bullmq");
    const postQueue = new Queue("post-scheduler", {
      connection: new IORedis(process.env.REDIS_URL!, {
        maxRetriesPerRequest: null,
      }),
    });

    const post = await prisma.post.create({
      data: {
        userId: series.userId,
        content: `${script.title}\n\n${script.hook}`,
        mediaUrls: [videoUrl],
        platforms: series.publishPlatforms,
        status: "SCHEDULED",
        scheduledAt: new Date(),
      },
    });

    await postQueue.add(
      "publish",
      { postId: post.id },
      { removeOnComplete: true }
    );
  }
}

export function createVideoWorker(connection: IORedis) {
  const worker = new Worker<VideoJobData>(
    "video-pipeline",
    processVideo,
    {
      connection,
      concurrency: 2,
    }
  );

  worker.on("failed", async (job, error) => {
    console.error(`Video job ${job?.id} failed:`, error.message);
    if (job) {
      await prisma.videoEpisode.update({
        where: { id: job.data.episodeId },
        data: { status: "FAILED" },
      });
    }
  });

  worker.on("completed", (job) => {
    console.log(`Video job ${job.id} completed`);
  });

  return worker;
}
