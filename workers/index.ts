import "dotenv/config";
import IORedis from "ioredis";
import { createPostWorker } from "@/lib/bullmq/workers/post.worker";
import { createCommentWorker } from "@/lib/bullmq/workers/comment.worker";
import { createVideoWorker } from "@/lib/bullmq/workers/video.worker";

const connection = new IORedis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});

console.log("Starting workers...");

const postWorker = createPostWorker(connection);
const commentWorker = createCommentWorker(connection);
const videoWorker = createVideoWorker(connection);

console.log("Workers started:");
console.log("  - post-scheduler");
console.log("  - comment-bot");
console.log("  - video-pipeline");

async function shutdown() {
  console.log("Shutting down workers...");
  await Promise.all([
    postWorker.close(),
    commentWorker.close(),
    videoWorker.close(),
  ]);
  await connection.quit();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
