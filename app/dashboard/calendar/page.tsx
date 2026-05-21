import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { CalendarHub } from "@/components/calendar/CalendarHub";

export default async function CalendarPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email! },
  });

  if (!dbUser) redirect("/login");

  const posts = await prisma.post.findMany({
    where: { userId: dbUser.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      content: true,
      platforms: true,
      status: true,
      scheduledAt: true,
      publishedAt: true,
      mediaUrls: true,
      createdAt: true,
    },
  });

  const serializedPosts = posts.map((p) => ({
    ...p,
    scheduledAt: p.scheduledAt?.toISOString() ?? null,
    publishedAt: p.publishedAt?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
  }));

  return (
    <div className="max-w-7xl">
      <div className="mb-6">
        <h1 className="text-xl font-heading font-semibold">Content Hub</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage, schedule and track all your posts across platforms
        </p>
      </div>

      <CalendarHub posts={serializedPosts} />
    </div>
  );
}
