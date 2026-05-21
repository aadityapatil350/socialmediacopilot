import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_COLORS } from "@/lib/constants";
import {
  TrendingUp,
  Send,
  MessageSquare,
  Video,
} from "lucide-react";

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email! },
    include: {
      posts: true,
      autoReplies: true,
      videoSeries: { include: { episodes: true } },
      socialAccounts: true,
    },
  });

  if (!dbUser) redirect("/login");

  const publishedPosts = dbUser.posts.filter((p) => p.status === "PUBLISHED");
  const scheduledPosts = dbUser.posts.filter((p) => p.status === "SCHEDULED");
  const totalVideos = dbUser.videoSeries.reduce(
    (sum, s) => sum + s.episodes.filter((e) => e.status === "DONE").length,
    0
  );

  // Platform breakdown
  const platformCounts: Record<string, number> = {};
  dbUser.posts.forEach((post) => {
    post.platforms.forEach((p) => {
      platformCounts[p] = (platformCounts[p] ?? 0) + 1;
    });
  });

  const stats = [
    {
      label: "Posts Published",
      value: publishedPosts.length,
      icon: Send,
      change: "+12%",
    },
    {
      label: "Scheduled",
      value: scheduledPosts.length,
      icon: TrendingUp,
      change: "",
    },
    {
      label: "Active Rules",
      value: dbUser.autoReplies.filter((r) => r.isActive).length,
      icon: MessageSquare,
      change: "",
    },
    {
      label: "Videos Done",
      value: totalVideos,
      icon: Video,
      change: "",
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-heading font-medium">Analytics</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-[#E4E4E7] rounded-md">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <p className="text-2xl font-heading font-medium">
                      {stat.value}
                    </p>
                    {stat.change && (
                      <span className="text-xs text-green-600">
                        {stat.change}
                      </span>
                    )}
                  </div>
                </div>
                <div className="h-10 w-10 rounded-md bg-indigo-50 flex items-center justify-center">
                  <stat.icon className="h-5 w-5 text-indigo-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Platform Breakdown */}
      <Card className="border-[#E4E4E7] rounded-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading font-medium">
            Posts by Platform
          </CardTitle>
        </CardHeader>
        <CardContent>
          {Object.keys(platformCounts).length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No post data yet. Start publishing to see analytics.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(platformCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([platform, count]) => {
                  const max = Math.max(...Object.values(platformCounts));
                  const percentage = (count / max) * 100;

                  return (
                    <div key={platform} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize">
                          {platform.toLowerCase()}
                        </span>
                        <span className="text-muted-foreground">{count}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: PLATFORM_COLORS[platform],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Connected accounts */}
      <Card className="border-[#E4E4E7] rounded-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading font-medium">
            Connected Accounts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dbUser.socialAccounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No accounts connected yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {dbUser.socialAccounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center gap-3 p-3 border border-[#E4E4E7] rounded-md"
                >
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{
                      backgroundColor: PLATFORM_COLORS[account.platform],
                    }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {account.accountName}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {account.platform.toLowerCase()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
