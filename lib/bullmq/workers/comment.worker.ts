import { Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { PrismaClient } from "@/app/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import Anthropic from "@anthropic-ai/sdk";
import { Redis } from "@upstash/redis";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
const anthropic = new Anthropic();

const upstashRedis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

interface CommentJobData {
  platform: string;
  payload: {
    commentId?: string;
    commentText?: string;
    postId?: string;
    userId?: string;
  };
}

async function processComment(job: Job<CommentJobData>) {
  const { platform, payload } = job.data;

  if (!payload.commentId || !payload.commentText) {
    return;
  }

  // Check duplicate
  const dedupeKey = `replied:${payload.commentId}`;
  const alreadyReplied = await upstashRedis.get(dedupeKey);
  if (alreadyReplied) return;

  // Find matching rules
  const rules = await prisma.autoReply.findMany({
    where: {
      platform: platform as never,
      isActive: true,
    },
    include: { user: { include: { socialAccounts: true } } },
  });

  for (const rule of rules) {
    let shouldReply = false;

    switch (rule.triggerType) {
      case "ALL_COMMENTS":
        shouldReply = true;
        break;
      case "KEYWORD":
        shouldReply = rule.keywords.some((kw) =>
          payload.commentText!.toLowerCase().includes(kw.toLowerCase())
        );
        break;
      case "COMMENT_ON_POST":
        shouldReply = !!payload.postId;
        break;
    }

    if (!shouldReply) continue;

    let replyText: string;

    if (rule.useAI) {
      const message = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 200,
        system: `${rule.replyTemplate} Keep replies under 150 characters. Sound human. Match the language of the comment.`,
        messages: [
          { role: "user", content: `Comment: ${payload.commentText}` },
        ],
      });

      replyText =
        message.content[0].type === "text" ? message.content[0].text : "";
    } else {
      replyText = rule.replyTemplate;
    }

    // Post reply (simplified — each platform has different reply endpoints)
    console.log(
      `Replying to ${payload.commentId} on ${platform}: ${replyText}`
    );

    // Mark as replied with 24h TTL
    await upstashRedis.set(dedupeKey, "1", { ex: 86400 });
  }
}

export function createCommentWorker(connection: IORedis) {
  const worker = new Worker<CommentJobData>(
    "comment-bot",
    processComment,
    {
      connection,
      concurrency: 3,
    }
  );

  worker.on("failed", (job, error) => {
    console.error(`Comment job ${job?.id} failed:`, error.message);
  });

  return worker;
}
