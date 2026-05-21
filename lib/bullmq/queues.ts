import { Queue } from "bullmq";
import IORedis from "ioredis";

const connection = new IORedis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});

export const postSchedulerQueue = new Queue("post-scheduler", { connection });
export const commentBotQueue = new Queue("comment-bot", { connection });
export const videoPipelineQueue = new Queue("video-pipeline", { connection });
