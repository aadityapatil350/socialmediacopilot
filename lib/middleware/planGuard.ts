import { prisma } from "@/lib/prisma";
import { PLAN_LIMITS } from "@/lib/constants";
import type { Plan } from "@/app/generated/prisma";

interface PlanCheckResult {
  allowed: boolean;
  currentUsage: number;
  limit: number;
  plan: Plan;
}

export async function checkPostLimit(userId: string): Promise<PlanCheckResult> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const limits = PLAN_LIMITS[user.plan];

  if (limits.posts === -1) {
    return { allowed: true, currentUsage: 0, limit: -1, plan: user.plan };
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const count = await prisma.post.count({
    where: {
      userId,
      createdAt: { gte: startOfMonth },
      status: { in: ["SCHEDULED", "PUBLISHED"] },
    },
  });

  return {
    allowed: count < limits.posts,
    currentUsage: count,
    limit: limits.posts,
    plan: user.plan,
  };
}

export async function checkAutoReplyLimit(userId: string): Promise<PlanCheckResult> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const limits = PLAN_LIMITS[user.plan];

  if (limits.autoReplies === -1) {
    return { allowed: true, currentUsage: 0, limit: -1, plan: user.plan };
  }

  const count = await prisma.autoReply.count({
    where: { userId, isActive: true },
  });

  return {
    allowed: count < limits.autoReplies,
    currentUsage: count,
    limit: limits.autoReplies,
    plan: user.plan,
  };
}

export async function checkVideoLimit(userId: string): Promise<PlanCheckResult> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const limits = PLAN_LIMITS[user.plan];

  if (limits.videos === -1) {
    return { allowed: true, currentUsage: 0, limit: -1, plan: user.plan };
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const count = await prisma.videoEpisode.count({
    where: {
      series: { userId },
      createdAt: { gte: startOfMonth },
    },
  });

  return {
    allowed: count < limits.videos,
    currentUsage: count,
    limit: limits.videos,
    plan: user.plan,
  };
}
