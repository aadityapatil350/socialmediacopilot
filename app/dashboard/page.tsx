import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  Link2,
  MessageSquareReply,
  Video,
  Clock,
  MoreHorizontal,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PLATFORM_COLORS } from "@/lib/constants";
import { format } from "date-fns";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email! },
    include: {
      socialAccounts: true,
      posts: {
        where: { status: { in: ["SCHEDULED", "PUBLISHED"] } },
        orderBy: { scheduledAt: "asc" },
        take: 10,
      },
      autoReplies: { where: { isActive: true } },
      videoSeries: { include: { episodes: true } },
    },
  });

  if (!dbUser) redirect("/login");

  const scheduledPosts = dbUser.posts.filter((p) => p.status === "SCHEDULED");
  const connectedAccounts = dbUser.socialAccounts;
  const activeReplies = dbUser.autoReplies;
  const totalVideos = dbUser.videoSeries.reduce(
    (sum, s) => sum + s.episodes.filter((e) => e.status === "DONE").length,
    0
  );

  const stats = [
    {
      label: "Scheduled Posts",
      value: scheduledPosts.length,
      icon: CalendarDays,
    },
    {
      label: "Connected Accounts",
      value: connectedAccounts.length,
      icon: Link2,
    },
    {
      label: "Active Auto-Replies",
      value: activeReplies.length,
      icon: MessageSquareReply,
    },
    { label: "Videos Generated", value: totalVideos, icon: Video },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-medium">Dashboard</h1>
        <Link href="/dashboard/compose">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-md">
            <Plus className="h-4 w-4 mr-2" />
            New Post
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-[#E4E4E7] rounded-md">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-heading font-medium mt-1">
                    {stat.value}
                  </p>
                </div>
                <div className="h-10 w-10 rounded-md bg-indigo-50 flex items-center justify-center">
                  <stat.icon className="h-5 w-5 text-indigo-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Posts */}
        <div className="lg:col-span-2">
          <Card className="border-[#E4E4E7] rounded-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-heading font-medium">
                Upcoming Posts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {scheduledPosts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No scheduled posts yet.{" "}
                  <Link
                    href="/dashboard/compose"
                    className="text-indigo-600 hover:underline"
                  >
                    Create one
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {scheduledPosts.slice(0, 5).map((post) => (
                    <div
                      key={post.id}
                      className="flex items-center justify-between py-2 border-b border-[#E4E4E7] last:border-0"
                    >
                      <div className="flex-1 min-w-0 mr-4">
                        <p className="text-sm truncate">{post.content}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {post.platforms.map((p) => (
                            <span
                              key={p}
                              className="text-xs px-1.5 py-0.5 rounded"
                              style={{
                                backgroundColor: `${PLATFORM_COLORS[p]}15`,
                                color: PLATFORM_COLORS[p],
                              }}
                            >
                              {p.toLowerCase()}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {post.scheduledAt
                            ? format(post.scheduledAt, "MMM d, h:mm a")
                            : "—"}
                        </div>
                        <Badge
                          variant="secondary"
                          className="text-xs capitalize"
                        >
                          {post.status.toLowerCase()}
                        </Badge>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Connected Platforms & Activity */}
        <div className="space-y-6">
          <Card className="border-[#E4E4E7] rounded-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-heading font-medium">
                Connected Platforms
              </CardTitle>
            </CardHeader>
            <CardContent>
              {connectedAccounts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No platforms connected yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {connectedAccounts.map((account) => (
                    <span
                      key={account.id}
                      className="text-xs px-2.5 py-1 rounded-md border border-[#E4E4E7] flex items-center gap-1.5"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            PLATFORM_COLORS[account.platform],
                        }}
                      />
                      {account.accountName}
                    </span>
                  ))}
                </div>
              )}
              <Link href="/dashboard/settings/connections">
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full rounded-md text-xs"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Connect more
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="border-[#E4E4E7] rounded-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-heading font-medium">
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dbUser.posts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recent activity.
                </p>
              ) : (
                <div className="space-y-3">
                  {dbUser.posts.slice(0, 5).map((post) => (
                    <div
                      key={post.id}
                      className="flex items-start gap-2 text-xs"
                    >
                      <span className="text-muted-foreground shrink-0">
                        {format(post.createdAt, "MMM d")}
                      </span>
                      <span className="truncate">
                        {post.status === "PUBLISHED"
                          ? "Published"
                          : post.status === "SCHEDULED"
                          ? "Scheduled"
                          : "Created"}{" "}
                        post to{" "}
                        {post.platforms
                          .map((p) => p.toLowerCase())
                          .join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
