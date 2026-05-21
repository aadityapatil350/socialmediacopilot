import { Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { PrismaClient } from "@/app/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { decrypt } from "@/lib/encryption";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

interface PostJobData {
  postId: string;
}

async function processPost(job: Job<PostJobData>) {
  const { postId } = job.data;

  const post = await prisma.post.findUniqueOrThrow({
    where: { id: postId },
    include: {
      user: {
        include: { socialAccounts: true },
      },
    },
  });

  const platformPostIds: Record<string, string> = {};
  const errors: string[] = [];

  for (const platform of post.platforms) {
    const account = post.user.socialAccounts.find(
      (a) => a.platform === platform
    );

    if (!account) {
      errors.push(`No ${platform} account connected`);
      continue;
    }

    try {
      let accessToken = decrypt(account.accessToken);

      // Check if token expired and refresh
      if (account.expiresAt && account.expiresAt < new Date()) {
        if (account.refreshToken) {
          const { getPlatformClient } = await import("@/lib/platforms");
          const client = getPlatformClient(platform);

          if (client.refreshToken) {
            const refreshed = await client.refreshToken({
              refreshToken: decrypt(account.refreshToken),
            });

            const { encrypt: enc } = await import("@/lib/encryption");
            await prisma.socialAccount.update({
              where: { id: account.id },
              data: {
                accessToken: enc(refreshed.accessToken),
                refreshToken: refreshed.refreshToken
                  ? enc(refreshed.refreshToken)
                  : undefined,
                expiresAt: refreshed.expiresAt ?? undefined,
              },
            });

            // Use the new token
            accessToken = refreshed.accessToken;
          }
        } else {
          errors.push(`${platform} token expired, no refresh token`);
          continue;
        }
      }

      const { getPlatformClient } = await import("@/lib/platforms");
      const client = getPlatformClient(platform);

      const result = await client.publishPost({
        content: post.content,
        mediaUrls: post.mediaUrls.length > 0 ? post.mediaUrls : undefined,
        accessToken,
      });

      platformPostIds[platform] = result.platformPostId;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      errors.push(`${platform}: ${message}`);
    }
  }

  if (Object.keys(platformPostIds).length > 0) {
    await prisma.post.update({
      where: { id: postId },
      data: {
        status: errors.length > 0 ? "FAILED" : "PUBLISHED",
        publishedAt: new Date(),
        platformPostIds,
      },
    });
  } else {
    await prisma.post.update({
      where: { id: postId },
      data: { status: "FAILED" },
    });
    throw new Error(`All platforms failed: ${errors.join("; ")}`);
  }
}

export function createPostWorker(connection: IORedis) {
  const worker = new Worker<PostJobData>("post-scheduler", processPost, {
    connection,
    concurrency: 5,
  });

  worker.on("failed", async (job, error) => {
    console.error(`Post job ${job?.id} failed:`, error.message);
    if (job) {
      await prisma.post.update({
        where: { id: job.data.postId },
        data: { status: "FAILED" },
      });
    }
  });

  worker.on("completed", (job) => {
    console.log(`Post job ${job.id} completed`);
  });

  return worker;
}
