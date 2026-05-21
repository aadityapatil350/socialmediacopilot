"use client";

import { useState, useMemo, useCallback } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  RefreshCw,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { PLATFORM_COLORS } from "@/lib/constants";
import type { Platform, PostStatus } from "@/app/generated/prisma";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface CalendarPost {
  id: string;
  content: string;
  mediaUrls: string[];
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: string | null;
  createdAt: string;
}

interface PostCalendarProps {
  posts: CalendarPost[];
}

const STATUS_CONFIG: Record<
  PostStatus,
  { label: string; color: string; bg: string; icon: React.ReactNode }
> = {
  DRAFT: {
    label: "Draft",
    color: "text-gray-600",
    bg: "bg-gray-100",
    icon: <FileText className="h-3 w-3" />,
  },
  SCHEDULED: {
    label: "Scheduled",
    color: "text-blue-700",
    bg: "bg-blue-100",
    icon: <Clock className="h-3 w-3" />,
  },
  PUBLISHED: {
    label: "Published",
    color: "text-green-700",
    bg: "bg-green-100",
    icon: <CheckCircle2 className="h-3 w-3" />,
  },
  FAILED: {
    label: "Failed",
    color: "text-red-700",
    bg: "bg-red-100",
    icon: <XCircle className="h-3 w-3" />,
  },
};

function PostPill({
  post,
  onClick,
}: {
  post: CalendarPost;
  onClick: () => void;
}) {
  const cfg = STATUS_CONFIG[post.status];
  const firstPlatform = post.platforms[0];
  const color = firstPlatform ? PLATFORM_COLORS[firstPlatform] : "#6366f1";

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left truncate text-[10px] px-1.5 py-0.5 rounded font-medium hover:opacity-80 transition-opacity"
      style={{ backgroundColor: `${color}20`, color }}
    >
      {post.content.slice(0, 30) || "No content"}
    </button>
  );
}

export function PostCalendar({ posts: initialPosts }: PostCalendarProps) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedPost, setSelectedPost] = useState<CalendarPost | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    router.refresh();
    // Optimistically re-fetch posts via the API
    try {
      const res = await fetch("/api/posts");
      if (res.ok) {
        const data = await res.json();
        setPosts(
          data.map((p: CalendarPost) => ({
            ...p,
            scheduledAt: p.scheduledAt ?? null,
          }))
        );
      }
    } finally {
      setRefreshing(false);
    }
  }, [router]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days: Date[] = [];
  let day = calendarStart;
  while (day <= calendarEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  const postsByDate = useMemo(() => {
    const map = new Map<string, CalendarPost[]>();
    posts.forEach((post) => {
      const date = post.scheduledAt || post.createdAt;
      const key = format(new Date(date), "yyyy-MM-dd");
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(post);
    });
    return map;
  }, [posts]);

  const handleRetry = async () => {
    if (!selectedPost) return;
    setRetrying(true);
    try {
      const res = await fetch("/api/posts/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId: selectedPost.id,
          content: selectedPost.content,
          mediaUrls: selectedPost.mediaUrls,
          platforms: selectedPost.platforms,
          postNow: true,
        }),
      });
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === selectedPost.id ? { ...p, status: "SCHEDULED" } : p
          )
        );
        setSelectedPost((prev) => prev ? { ...prev, status: "SCHEDULED" } : null);
      }
    } finally {
      setRetrying(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedPost) return;
    setDeleting(true);
    await fetch(`/api/posts/${selectedPost.id}`, { method: "DELETE" });
    setPosts((prev) => prev.filter((p) => p.id !== selectedPost.id));
    setSelectedPost(null);
    setDeleting(false);
  };

  // Stats
  const scheduled = posts.filter((p) => p.status === "SCHEDULED").length;
  const published = posts.filter((p) => p.status === "PUBLISHED").length;
  const failed = posts.filter((p) => p.status === "FAILED").length;

  return (
    <>
      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: "Scheduled", value: scheduled, ...STATUS_CONFIG.SCHEDULED },
          { label: "Published", value: published, ...STATUS_CONFIG.PUBLISHED },
          { label: "Failed", value: failed, ...STATUS_CONFIG.FAILED },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-md border border-[#E4E4E7] bg-card px-4 py-3 flex items-center gap-3"
          >
            <div className={`${s.bg} ${s.color} p-2 rounded-md`}>{s.icon}</div>
            <div>
              <p className="text-xl font-semibold tabular-nums">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-medium text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-600" />
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-md text-xs gap-1.5"
              onClick={refresh}
              disabled={refreshing}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-md"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-md text-xs"
              onClick={() => setCurrentMonth(new Date())}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-md"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="rounded-md border border-[#E4E4E7] overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 bg-muted border-b border-[#E4E4E7]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                className="px-2 py-2 text-xs font-medium text-muted-foreground text-center"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#E4E4E7]">
            {days.map((d) => {
              const key = format(d, "yyyy-MM-dd");
              const dayPosts = postsByDate.get(key) ?? [];
              const isCurrentMonth = isSameMonth(d, currentMonth);
              const isToday = isSameDay(d, new Date());

              return (
                <div
                  key={key}
                  className={`min-h-[110px] p-1.5 bg-card group ${
                    !isCurrentMonth ? "opacity-40 bg-muted/30" : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-medium ${
                        isToday
                          ? "bg-indigo-600 text-white rounded-full h-5 w-5 flex items-center justify-center"
                          : "text-muted-foreground"
                      }`}
                    >
                      {format(d, "d")}
                    </span>
                    {isCurrentMonth && (
                      <Link
                        href="/dashboard/compose"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Plus className="h-3.5 w-3.5 text-muted-foreground hover:text-indigo-600" />
                      </Link>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    {dayPosts.slice(0, 3).map((post) => (
                      <PostPill
                        key={post.id}
                        post={post}
                        onClick={() => setSelectedPost(post)}
                      />
                    ))}
                    {dayPosts.length > 3 && (
                      <button
                        type="button"
                        className="text-[10px] text-muted-foreground hover:text-indigo-600 pl-1"
                        onClick={() => setSelectedPost(dayPosts[3])}
                      >
                        +{dayPosts.length - 3} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Post detail sheet */}
      <Sheet open={!!selectedPost} onOpenChange={() => setSelectedPost(null)}>
        <SheetContent className="w-[400px] sm:w-[440px]">
          {selectedPost && (
            <>
              <SheetHeader>
                <SheetTitle className="font-heading text-base">
                  Post Details
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-5">
                {/* Status badge */}
                <div className="flex items-center gap-2">
                  {(() => {
                    const cfg = STATUS_CONFIG[selectedPost.status];
                    return (
                      <span
                        className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.color}`}
                      >
                        {cfg.icon}
                        {cfg.label}
                      </span>
                    );
                  })()}
                </div>

                {/* Content */}
                <div className="rounded-md border border-[#E4E4E7] p-3 bg-muted/30">
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">
                    {selectedPost.content || (
                      <span className="text-muted-foreground italic">
                        No content
                      </span>
                    )}
                  </p>
                </div>

                {/* Platforms */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Platforms
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPost.platforms.map((p) => (
                      <span
                        key={p}
                        className="text-xs px-2.5 py-1 rounded-full font-medium"
                        style={{
                          backgroundColor: `${PLATFORM_COLORS[p]}15`,
                          color: PLATFORM_COLORS[p],
                        }}
                      >
                        {p.charAt(0) + p.slice(1).toLowerCase()}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Time */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    {selectedPost.status === "PUBLISHED"
                      ? "Published"
                      : "Scheduled for"}
                  </p>
                  <p className="text-sm">
                    {selectedPost.scheduledAt
                      ? format(
                          new Date(selectedPost.scheduledAt),
                          "MMM d, yyyy 'at' h:mm a"
                        )
                      : "Not scheduled"}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t border-[#E4E4E7]">
                  {selectedPost.status === "FAILED" && (
                    <Button
                      size="sm"
                      className="flex-1 rounded-md text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
                      onClick={handleRetry}
                      disabled={retrying}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${retrying ? "animate-spin" : ""}`} />
                      {retrying ? "Retrying..." : "Retry Now"}
                    </Button>
                  )}
                  <Link href="/dashboard/compose" className={selectedPost.status === "FAILED" ? "" : "flex-1"}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full rounded-md text-xs"
                    >
                      New Post
                    </Button>
                  </Link>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="rounded-md text-xs"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? "Deleting..." : "Delete"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
