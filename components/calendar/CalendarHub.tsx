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
  addWeeks,
  subWeeks,
  startOfDay,
  endOfDay,
  isWithinInterval,
  getHours,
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
  CalendarDays,
  LayoutGrid,
  Eye,
  X,
  Trash2,
  ImageIcon,
  Send,
  Filter,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PLATFORM_COLORS } from "@/lib/constants";
import type { Platform, PostStatus } from "@/app/generated/prisma";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────
interface CalendarPost {
  id: string;
  content: string;
  mediaUrls: string[];
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
}

interface CalendarHubProps {
  posts: CalendarPost[];
}

// ─── Constants ───────────────────────────────────────────────────────
const STATUS_CONFIG: Record<
  PostStatus,
  { label: string; color: string; bg: string; border: string; dot: string; icon: React.ReactNode }
> = {
  DRAFT: {
    label: "Draft",
    color: "text-slate-600",
    bg: "bg-slate-50",
    border: "border-slate-200",
    dot: "bg-slate-400",
    icon: <FileText className="h-3.5 w-3.5" />,
  },
  SCHEDULED: {
    label: "Scheduled",
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
    icon: <Clock className="h-3.5 w-3.5" />,
  },
  PUBLISHED: {
    label: "Published",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  FAILED: {
    label: "Failed",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
};

const PLATFORM_LABELS: Record<string, string> = {
  TWITTER: "X",
  INSTAGRAM: "Instagram",
  YOUTUBE: "YouTube",
  TIKTOK: "TikTok",
  FACEBOOK: "Facebook",
  LINKEDIN: "LinkedIn",
  PINTEREST: "Pinterest",
  DISCORD: "Discord",
  SLACK: "Slack",
};

type ViewTab = "posts" | "calendar";
type CalendarView = "month" | "week" | "day";

// ─── Post Card (for All Posts tab) ──────────────────────────────────
function PostCard({
  post,
  onSelect,
}: {
  post: CalendarPost;
  onSelect: () => void;
}) {
  const cfg = STATUS_CONFIG[post.status];
  const date = post.scheduledAt || post.createdAt;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full text-left rounded-xl border p-4 transition-all hover:shadow-md hover:-translate-y-0.5 group",
        cfg.border,
        "bg-card"
      )}
    >
      {/* Top row: status + time */}
      <div className="flex items-center justify-between mb-3">
        <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full", cfg.bg, cfg.color)}>
          <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
          {cfg.label}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {format(new Date(date), "MMM d, h:mm a")}
        </span>
      </div>

      {/* Content */}
      <p className="text-[13px] leading-relaxed line-clamp-2 text-foreground mb-3">
        {post.content || <span className="text-muted-foreground italic">No content</span>}
      </p>

      {/* Media thumbnails */}
      {post.mediaUrls.length > 0 && (
        <div className="flex gap-1.5 mb-3">
          {post.mediaUrls.slice(0, 4).map((url, i) => (
            <div key={url} className="h-12 w-12 rounded-lg overflow-hidden border border-[#E4E4E7] bg-muted shrink-0">
              <img src={url} alt="" className="h-full w-full object-cover" />
            </div>
          ))}
          {post.mediaUrls.length > 4 && (
            <div className="h-12 w-12 rounded-lg border border-dashed border-[#E4E4E7] flex items-center justify-center shrink-0">
              <span className="text-[10px] text-muted-foreground">+{post.mediaUrls.length - 4}</span>
            </div>
          )}
        </div>
      )}

      {/* Platforms */}
      <div className="flex items-center gap-1.5">
        {post.platforms.map((p) => (
          <span
            key={p}
            className="text-[10px] font-medium px-2 py-0.5 rounded-full"
            style={{ backgroundColor: `${PLATFORM_COLORS[p]}12`, color: PLATFORM_COLORS[p] }}
          >
            {PLATFORM_LABELS[p]}
          </span>
        ))}
      </div>
    </button>
  );
}

// ─── Calendar Post Pill ─────────────────────────────────────────────
function CalendarPill({ post, onClick }: { post: CalendarPost; onClick: () => void }) {
  const cfg = STATUS_CONFIG[post.status];
  const firstPlatform = post.platforms[0];
  const color = firstPlatform ? PLATFORM_COLORS[firstPlatform] : "#6366f1";

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left flex items-center gap-1.5 text-[10px] px-1.5 py-1 rounded-md font-medium hover:opacity-80 transition-all group"
      style={{ backgroundColor: `${color}12`, color }}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", cfg.dot)} />
      <span className="truncate">{post.content.slice(0, 25) || "No content"}</span>
    </button>
  );
}

// ─── Week Row (for week view) ───────────────────────────────────────
function WeekTimeSlot({
  hour,
  posts,
  onSelect,
}: {
  hour: number;
  posts: CalendarPost[];
  onSelect: (p: CalendarPost) => void;
}) {
  const label = hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`;
  return (
    <div className="flex border-b border-[#F0F0F3] min-h-[52px] group">
      <div className="w-16 shrink-0 text-[10px] text-muted-foreground pt-1 pr-2 text-right">{label}</div>
      <div className="flex-1 relative px-1 py-0.5">
        {posts.map((p) => (
          <CalendarPill key={p.id} post={p} onClick={() => onSelect(p)} />
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────
export function CalendarHub({ posts: initialPosts }: CalendarHubProps) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [activeTab, setActiveTab] = useState<ViewTab>("posts");
  const [calendarView, setCalendarView] = useState<CalendarView>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedPost, setSelectedPost] = useState<CalendarPost | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // ── Data refresh ──
  const refresh = useCallback(async () => {
    setRefreshing(true);
    router.refresh();
    try {
      const res = await fetch("/api/posts");
      if (res.ok) {
        const data = await res.json();
        setPosts(data.map((p: CalendarPost) => ({ ...p, scheduledAt: p.scheduledAt ?? null, publishedAt: p.publishedAt ?? null })));
      }
    } finally {
      setRefreshing(false);
    }
  }, [router]);

  // ── Actions ──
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
        setPosts((prev) => prev.map((p) => (p.id === selectedPost.id ? { ...p, status: "SCHEDULED" as PostStatus } : p)));
        setSelectedPost((prev) => (prev ? { ...prev, status: "SCHEDULED" as PostStatus } : null));
        toast.success("Post re-queued!");
      } else {
        toast.error("Failed to retry");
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
    toast.success("Post deleted");
  };

  // ── Filtered posts ──
  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (platformFilter !== "all" && !p.platforms.includes(platformFilter as Platform)) return false;
      if (searchQuery && !p.content.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [posts, statusFilter, platformFilter, searchQuery]);

  // ── Posts by date (for calendar) ──
  const postsByDate = useMemo(() => {
    const map = new Map<string, CalendarPost[]>();
    filteredPosts.forEach((post) => {
      const date = post.scheduledAt || post.createdAt;
      const key = format(new Date(date), "yyyy-MM-dd");
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(post);
    });
    return map;
  }, [filteredPosts]);

  // ── Stats ──
  const stats = useMemo(() => ({
    total: posts.length,
    scheduled: posts.filter((p) => p.status === "SCHEDULED").length,
    published: posts.filter((p) => p.status === "PUBLISHED").length,
    failed: posts.filter((p) => p.status === "FAILED").length,
  }), [posts]);

  // ── All unique platforms ──
  const allPlatforms = useMemo(() => {
    const set = new Set<Platform>();
    posts.forEach((p) => p.platforms.forEach((pl) => set.add(pl)));
    return Array.from(set);
  }, [posts]);

  // ── Calendar navigation ──
  const navigate = (dir: 1 | -1) => {
    if (calendarView === "month") setCurrentDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
    else if (calendarView === "week") setCurrentDate((d) => (dir === 1 ? addWeeks(d, 1) : subWeeks(d, 1)));
    else setCurrentDate((d) => addDays(d, dir));
  };

  const calendarTitle = calendarView === "month"
    ? format(currentDate, "MMMM yyyy")
    : calendarView === "week"
    ? `${format(startOfWeek(currentDate), "MMM d")} - ${format(endOfWeek(currentDate), "MMM d, yyyy")}`
    : format(currentDate, "EEEE, MMMM d, yyyy");

  // ── Month grid ──
  const monthDays = useMemo(() => {
    const mStart = startOfMonth(currentDate);
    const mEnd = endOfMonth(currentDate);
    const cStart = startOfWeek(mStart);
    const cEnd = endOfWeek(mEnd);
    const days: Date[] = [];
    let d = cStart;
    while (d <= cEnd) { days.push(d); d = addDays(d, 1); }
    return days;
  }, [currentDate]);

  // ── Week days ──
  const weekDays = useMemo(() => {
    const wStart = startOfWeek(currentDate);
    return Array.from({ length: 7 }, (_, i) => addDays(wStart, i));
  }, [currentDate]);

  // ── Day hours ──
  const dayHours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="space-y-0">
      {/* ── Top Bar: Stats + Actions ── */}
      <div className="flex items-center gap-3 mb-6">
        {/* Stats chips */}
        <div className="flex items-center gap-2 flex-1">
          {[
            { label: "Total", value: stats.total, dotClass: "bg-slate-400" },
            { label: "Scheduled", value: stats.scheduled, dotClass: "bg-blue-500" },
            { label: "Published", value: stats.published, dotClass: "bg-emerald-500" },
            { label: "Failed", value: stats.failed, dotClass: "bg-red-500" },
          ].map((s) => (
            <div
              key={s.label}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E4E4E7] bg-card"
            >
              <span className={cn("h-2 w-2 rounded-full", s.dotClass)} />
              <span className="text-sm font-semibold tabular-nums">{s.value}</span>
              <span className="text-xs text-muted-foreground">{s.label}</span>
            </div>
          ))}
        </div>

        <Button
          variant="outline"
          size="sm"
          className="rounded-lg text-xs gap-1.5 h-9"
          onClick={refresh}
          disabled={refreshing}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          Refresh
        </Button>
        <Link href="/dashboard/compose">
          <Button size="sm" className="rounded-lg text-xs gap-1.5 h-9 bg-indigo-600 hover:bg-indigo-700 text-white">
            <Plus className="h-3.5 w-3.5" />
            New Post
          </Button>
        </Link>
      </div>

      {/* ── Tab Bar ── */}
      <div className="flex items-center justify-between border-b border-[#E4E4E7] mb-0">
        <div className="flex">
          {([
            { key: "posts" as const, label: "All Posts", icon: LayoutGrid },
            { key: "calendar" as const, label: "Calendar", icon: CalendarDays },
          ]).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors",
                activeTab === tab.key
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-[#E4E4E7]"
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filters — shown on both tabs */}
        <div className="flex items-center gap-2 pb-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 w-44 pl-8 text-xs rounded-lg border-[#E4E4E7]"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-[120px] text-xs rounded-lg border-[#E4E4E7]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="SCHEDULED">Scheduled</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
            </SelectContent>
          </Select>
          <Select value={platformFilter} onValueChange={setPlatformFilter}>
            <SelectTrigger className="h-8 w-[120px] text-xs rounded-lg border-[#E4E4E7]">
              <SelectValue placeholder="Platform" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Platforms</SelectItem>
              {allPlatforms.map((p) => (
                <SelectItem key={p} value={p}>{PLATFORM_LABELS[p]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ── All Posts Tab ── */}
      {activeTab === "posts" && (
        <div className="pt-6">
          {filteredPosts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="h-14 w-14 rounded-2xl bg-indigo-50 flex items-center justify-center">
                <FileText className="h-7 w-7 text-indigo-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium">No posts found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {searchQuery || statusFilter !== "all" || platformFilter !== "all"
                    ? "Try adjusting your filters"
                    : "Create your first post to get started"}
                </p>
              </div>
              {!searchQuery && statusFilter === "all" && platformFilter === "all" && (
                <Link href="/dashboard/compose">
                  <Button size="sm" className="rounded-lg text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
                    Create Post
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredPosts.map((post) => (
                <PostCard key={post.id} post={post} onSelect={() => setSelectedPost(post)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Calendar Tab ── */}
      {activeTab === "calendar" && (
        <div className="pt-5 space-y-4">
          {/* Calendar header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold">{calendarTitle}</h2>
            </div>
            <div className="flex items-center gap-2">
              {/* View toggles */}
              <div className="flex items-center rounded-lg border border-[#E4E4E7] overflow-hidden">
                {(["month", "week", "day"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCalendarView(v)}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium transition-colors capitalize",
                      calendarView === v
                        ? "bg-indigo-600 text-white"
                        : "bg-card text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 ml-2">
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => navigate(-1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" className="rounded-lg text-xs h-8 px-3" onClick={() => setCurrentDate(new Date())}>
                  Today
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => navigate(1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Month View */}
          {calendarView === "month" && (
            <div className="rounded-xl border border-[#E4E4E7] overflow-hidden shadow-sm">
              <div className="grid grid-cols-7 bg-muted/60 border-b border-[#E4E4E7]">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="px-2 py-2.5 text-[11px] font-semibold text-muted-foreground text-center uppercase tracking-wider">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-[#F0F0F3]">
                {monthDays.map((d) => {
                  const key = format(d, "yyyy-MM-dd");
                  const dayPosts = postsByDate.get(key) ?? [];
                  const isCurrentMonth = isSameMonth(d, currentDate);
                  const isToday = isSameDay(d, new Date());

                  return (
                    <div
                      key={key}
                      className={cn(
                        "min-h-[100px] p-1.5 bg-card group transition-colors hover:bg-muted/20",
                        !isCurrentMonth && "opacity-30 bg-muted/10"
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={cn(
                          "text-[11px] font-medium h-6 w-6 flex items-center justify-center rounded-full",
                          isToday ? "bg-indigo-600 text-white font-semibold" : "text-muted-foreground"
                        )}>
                          {format(d, "d")}
                        </span>
                        {isCurrentMonth && dayPosts.length > 0 && (
                          <span className="text-[9px] text-muted-foreground font-medium px-1.5 py-0.5 rounded bg-muted">
                            {dayPosts.length}
                          </span>
                        )}
                      </div>
                      <div className="space-y-0.5">
                        {dayPosts.slice(0, 3).map((post) => (
                          <CalendarPill key={post.id} post={post} onClick={() => setSelectedPost(post)} />
                        ))}
                        {dayPosts.length > 3 && (
                          <button
                            type="button"
                            className="text-[10px] text-muted-foreground hover:text-indigo-600 pl-1 font-medium"
                            onClick={() => { setCurrentDate(d); setCalendarView("day"); }}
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
          )}

          {/* Week View */}
          {calendarView === "week" && (
            <div className="rounded-xl border border-[#E4E4E7] overflow-hidden shadow-sm">
              {/* Day headers */}
              <div className="grid grid-cols-[64px_repeat(7,1fr)] bg-muted/60 border-b border-[#E4E4E7]">
                <div />
                {weekDays.map((d) => {
                  const isToday = isSameDay(d, new Date());
                  return (
                    <div key={d.toISOString()} className="text-center py-3 border-l border-[#F0F0F3]">
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">{format(d, "EEE")}</p>
                      <p className={cn(
                        "text-lg font-semibold mt-0.5 h-8 w-8 mx-auto flex items-center justify-center rounded-full",
                        isToday ? "bg-indigo-600 text-white" : "text-foreground"
                      )}>
                        {format(d, "d")}
                      </p>
                    </div>
                  );
                })}
              </div>
              {/* Time slots */}
              <div className="max-h-[520px] overflow-auto">
                {[6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].map((hour) => {
                  const label = hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`;
                  return (
                    <div key={hour} className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-[#F0F0F3] min-h-[48px]">
                      <div className="text-[10px] text-muted-foreground pt-1 pr-2 text-right">{label}</div>
                      {weekDays.map((d) => {
                        const key = format(d, "yyyy-MM-dd");
                        const dayPosts = (postsByDate.get(key) ?? []).filter((p) => {
                          const pDate = new Date(p.scheduledAt || p.createdAt);
                          return getHours(pDate) === hour;
                        });
                        return (
                          <div key={d.toISOString()} className="border-l border-[#F0F0F3] px-1 py-0.5">
                            {dayPosts.map((p) => (
                              <CalendarPill key={p.id} post={p} onClick={() => setSelectedPost(p)} />
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Day View */}
          {calendarView === "day" && (
            <div className="rounded-xl border border-[#E4E4E7] overflow-hidden shadow-sm">
              <div className="max-h-[600px] overflow-auto">
                {dayHours.map((hour) => {
                  const label = hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`;
                  const key = format(currentDate, "yyyy-MM-dd");
                  const hourPosts = (postsByDate.get(key) ?? []).filter((p) => {
                    const pDate = new Date(p.scheduledAt || p.createdAt);
                    return getHours(pDate) === hour;
                  });

                  return (
                    <div key={hour} className="flex border-b border-[#F0F0F3] min-h-[56px] hover:bg-muted/20 transition-colors">
                      <div className="w-20 shrink-0 text-[11px] text-muted-foreground pt-2 pr-3 text-right font-medium">{label}</div>
                      <div className="flex-1 border-l border-[#F0F0F3] px-3 py-1.5 space-y-1">
                        {hourPosts.map((p) => {
                          const cfg = STATUS_CONFIG[p.status];
                          const color = p.platforms[0] ? PLATFORM_COLORS[p.platforms[0]] : "#6366f1";
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setSelectedPost(p)}
                              className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg transition-all hover:shadow-sm"
                              style={{ backgroundColor: `${color}08`, borderLeft: `3px solid ${color}` }}
                            >
                              <span className={cn("h-2 w-2 rounded-full shrink-0", cfg.dot)} />
                              <span className="text-xs font-medium truncate flex-1">{p.content.slice(0, 60) || "No content"}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                {p.platforms.map((pl) => (
                                  <span key={pl} className="text-[9px] px-1.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: `${PLATFORM_COLORS[pl]}15`, color: PLATFORM_COLORS[pl] }}>
                                    {PLATFORM_LABELS[pl]}
                                  </span>
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Post Detail Sheet ── */}
      <Sheet open={!!selectedPost} onOpenChange={() => setSelectedPost(null)}>
        <SheetContent className="w-[420px] sm:w-[460px] p-0 flex flex-col">
          {selectedPost && (() => {
            const cfg = STATUS_CONFIG[selectedPost.status];
            const date = selectedPost.scheduledAt || selectedPost.createdAt;
            return (
              <>
                {/* Sheet header with colored status bar */}
                <div className={cn("px-6 py-4 border-b", cfg.bg)}>
                  <SheetHeader>
                    <div className="flex items-center justify-between">
                      <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", cfg.color)}>
                        {cfg.icon}
                        {cfg.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(date), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                    </div>
                  </SheetHeader>
                </div>

                <div className="flex-1 overflow-auto px-6 py-5 space-y-5">
                  {/* Media */}
                  {selectedPost.mediaUrls.length > 0 && (
                    <div className={cn(
                      "grid gap-1.5 rounded-xl overflow-hidden",
                      selectedPost.mediaUrls.length === 1 ? "grid-cols-1" : "grid-cols-2"
                    )}>
                      {selectedPost.mediaUrls.map((url, i) => (
                        <img key={url} src={url} alt="" className={cn("w-full object-cover rounded-lg", selectedPost.mediaUrls.length === 1 ? "aspect-video" : "aspect-square")} />
                      ))}
                    </div>
                  )}

                  {/* Content */}
                  <div className="rounded-xl border border-[#E4E4E7] p-4 bg-muted/20">
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">
                      {selectedPost.content || <span className="text-muted-foreground italic">No content</span>}
                    </p>
                  </div>

                  {/* Platforms */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Platforms</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedPost.platforms.map((p) => (
                        <span
                          key={p}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium"
                          style={{ backgroundColor: `${PLATFORM_COLORS[p]}10`, color: PLATFORM_COLORS[p] }}
                        >
                          {PLATFORM_LABELS[p]}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Timestamps */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Timeline</p>
                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <p>Created: {format(new Date(selectedPost.createdAt), "MMM d, yyyy 'at' h:mm a")}</p>
                      {selectedPost.scheduledAt && <p>Scheduled: {format(new Date(selectedPost.scheduledAt), "MMM d, yyyy 'at' h:mm a")}</p>}
                      {selectedPost.publishedAt && <p className="text-emerald-600 font-medium">Published: {format(new Date(selectedPost.publishedAt), "MMM d, yyyy 'at' h:mm a")}</p>}
                    </div>
                  </div>
                </div>

                {/* Actions footer */}
                <div className="px-6 py-4 border-t border-[#E4E4E7] bg-muted/30 flex items-center gap-2">
                  {selectedPost.status === "FAILED" && (
                    <Button
                      size="sm"
                      className="flex-1 rounded-lg text-xs bg-indigo-600 hover:bg-indigo-700 text-white h-9"
                      onClick={handleRetry}
                      disabled={retrying}
                    >
                      <RefreshCw className={cn("h-3.5 w-3.5 mr-1.5", retrying && "animate-spin")} />
                      {retrying ? "Retrying..." : "Retry Now"}
                    </Button>
                  )}
                  {selectedPost.status === "SCHEDULED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-lg text-xs h-9"
                      onClick={handleRetry}
                      disabled={retrying}
                    >
                      <Send className={cn("h-3.5 w-3.5 mr-1.5", retrying && "animate-spin")} />
                      {retrying ? "Posting..." : "Post Now"}
                    </Button>
                  )}
                  <Link href="/dashboard/compose" className={selectedPost.status === "FAILED" || selectedPost.status === "SCHEDULED" ? "" : "flex-1"}>
                    <Button variant="outline" size="sm" className="w-full rounded-lg text-xs h-9">
                      <Plus className="h-3.5 w-3.5 mr-1.5" />
                      New Post
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-lg text-xs h-9 text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    {deleting ? "..." : "Delete"}
                  </Button>
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>
    </div>
  );
}
