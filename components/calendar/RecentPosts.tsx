"use client";

import { useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import {
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Trash2,
  ImageIcon,
  ChevronDown,
  ChevronUp,
  PenLine,
  RefreshCw,
  Eye,
  X,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PLATFORM_COLORS } from "@/lib/constants";
import type { Platform, PostStatus } from "@/app/generated/prisma";
import { toast } from "sonner";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface RecentPost {
  id: string;
  content: string;
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  mediaUrls: string[];
  createdAt: string;
}

interface RecentPostsProps {
  posts: RecentPost[];
}

const STATUS_CONFIG: Record<
  PostStatus,
  { label: string; color: string; bg: string; border: string; icon: React.ReactNode }
> = {
  DRAFT: {
    label: "Draft",
    color: "text-gray-600",
    bg: "bg-gray-50",
    border: "border-gray-200",
    icon: <FileText className="h-3.5 w-3.5" />,
  },
  SCHEDULED: {
    label: "Scheduled",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: <Clock className="h-3.5 w-3.5" />,
  },
  PUBLISHED: {
    label: "Published",
    color: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  FAILED: {
    label: "Failed",
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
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

function PostCard({
  post,
  onDelete,
  onRetry,
  onPreview,
  deleting,
  retrying,
}: {
  post: RecentPost;
  onDelete: () => void;
  onRetry: () => void;
  onPreview: () => void;
  deleting: boolean;
  retrying: boolean;
}) {
  const cfg = STATUS_CONFIG[post.status];
  const timeLabel =
    post.status === "PUBLISHED" && post.publishedAt
      ? `Published ${formatDistanceToNow(new Date(post.publishedAt), { addSuffix: true })}`
      : post.status === "SCHEDULED" && post.scheduledAt
      ? `Scheduled for ${format(new Date(post.scheduledAt), "MMM d 'at' h:mm a")}`
      : post.status === "FAILED"
      ? `Failed ${formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}`
      : `Created ${formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}`;

  return (
    <div className={cn("rounded-xl border overflow-hidden bg-card transition-all hover:shadow-sm", cfg.border)}>
      {/* Header with status */}
      <div className={cn("px-4 py-2.5 flex items-center justify-between", cfg.bg)}>
        <span className={cn("flex items-center gap-1.5 text-xs font-medium", cfg.color)}>
          {cfg.icon}
          {cfg.label}
        </span>
        <span className="text-[11px] text-muted-foreground">{timeLabel}</span>
      </div>

      {/* Content preview */}
      <div className="p-4 space-y-3">
        <p className="text-sm leading-relaxed line-clamp-3 text-foreground">
          {post.content || (
            <span className="text-muted-foreground italic">No content</span>
          )}
        </p>

        {/* Media thumbnails */}
        {post.mediaUrls.length > 0 && (
          <div className="flex gap-2">
            {post.mediaUrls.slice(0, 3).map((url, i) => (
              <div key={url} className="relative h-16 w-16 rounded-lg overflow-hidden border border-[#E4E4E7] bg-muted shrink-0">
                <img src={url} alt={`media ${i + 1}`} className="h-full w-full object-cover" />
              </div>
            ))}
            {post.mediaUrls.length > 3 && (
              <div className="h-16 w-16 rounded-lg border border-[#E4E4E7] bg-muted flex items-center justify-center shrink-0">
                <span className="text-xs text-muted-foreground font-medium">+{post.mediaUrls.length - 3}</span>
              </div>
            )}
          </div>
        )}

        {/* Platforms */}
        <div className="flex items-center flex-wrap gap-1.5">
          {post.platforms.map((p) => (
            <span
              key={p}
              className="text-[10px] font-medium px-2 py-0.5 rounded-full"
              style={{ backgroundColor: `${PLATFORM_COLORS[p]}15`, color: PLATFORM_COLORS[p] }}
            >
              {PLATFORM_LABELS[p] ?? p}
            </span>
          ))}
          {post.mediaUrls.length > 0 && (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground ml-1">
              <ImageIcon className="h-3 w-3" />
              {post.mediaUrls.length} media
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 py-2.5 border-t border-[#E4E4E7] bg-muted/30 flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={onPreview}
        >
          <Eye className="h-3 w-3" />
          Preview
        </Button>

        {post.status === "FAILED" && (
          <Button
            size="sm"
            className="h-7 text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={onRetry}
            disabled={retrying}
          >
            <RefreshCw className={cn("h-3 w-3", retrying && "animate-spin")} />
            {retrying ? "Retrying..." : "Retry Now"}
          </Button>
        )}

        {post.status === "SCHEDULED" && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5"
            onClick={onRetry}
            disabled={retrying}
          >
            <Send className={cn("h-3 w-3", retrying && "animate-spin")} />
            {retrying ? "Posting..." : "Post Now"}
          </Button>
        )}

        <div className="flex-1" />

        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs text-muted-foreground hover:text-red-500 hover:bg-red-50 gap-1.5"
          onClick={onDelete}
          disabled={deleting}
        >
          {deleting ? (
            <div className="h-3 w-3 border border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <Trash2 className="h-3 w-3" />
          )}
          Delete
        </Button>
      </div>
    </div>
  );
}

function PreviewModal({
  post,
  onClose,
}: {
  post: RecentPost;
  onClose: () => void;
}) {
  const cfg = STATUS_CONFIG[post.status];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl shadow-xl max-w-lg w-full mx-4 max-h-[85vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E4E7]">
          <div className="flex items-center gap-2">
            <span className={cn("flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full", cfg.bg, cfg.color)}>
              {cfg.icon}
              {cfg.label}
            </span>
          </div>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-muted transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Media */}
          {post.mediaUrls.length > 0 && (
            <div className={cn(
              "grid gap-1 rounded-xl overflow-hidden",
              post.mediaUrls.length === 1 ? "grid-cols-1" : "grid-cols-2"
            )}>
              {post.mediaUrls.map((url, i) => (
                <img
                  key={url}
                  src={url}
                  alt={`media ${i + 1}`}
                  className={cn(
                    "w-full object-cover",
                    post.mediaUrls.length === 1 ? "aspect-video" : "aspect-square"
                  )}
                />
              ))}
            </div>
          )}

          {/* Post text */}
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>

          {/* Platforms */}
          <div className="flex items-center flex-wrap gap-1.5">
            {post.platforms.map((p) => (
              <span
                key={p}
                className="text-xs font-medium px-2.5 py-1 rounded-full"
                style={{ backgroundColor: `${PLATFORM_COLORS[p]}15`, color: PLATFORM_COLORS[p] }}
              >
                {PLATFORM_LABELS[p] ?? p}
              </span>
            ))}
          </div>

          {/* Time info */}
          <div className="text-xs text-muted-foreground space-y-0.5 pt-2 border-t border-[#E4E4E7]">
            <p>Created: {format(new Date(post.createdAt), "MMM d, yyyy 'at' h:mm a")}</p>
            {post.scheduledAt && (
              <p>Scheduled: {format(new Date(post.scheduledAt), "MMM d, yyyy 'at' h:mm a")}</p>
            )}
            {post.publishedAt && (
              <p>Published: {format(new Date(post.publishedAt), "MMM d, yyyy 'at' h:mm a")}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RecentPosts({ posts: initialPosts }: RecentPostsProps) {
  const [posts, setPosts] = useState(initialPosts);
  const [showAll, setShowAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [previewPost, setPreviewPost] = useState<RecentPost | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Post deleted");
    } else {
      toast.error("Failed to delete post");
    }
    setDeletingId(null);
  };

  const handleRetry = async (post: RecentPost) => {
    setRetryingId(post.id);
    try {
      const res = await fetch("/api/posts/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId: post.id,
          content: post.content,
          mediaUrls: post.mediaUrls,
          platforms: post.platforms,
          postNow: true,
        }),
      });
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === post.id ? { ...p, status: "SCHEDULED" as PostStatus } : p
          )
        );
        toast.success("Post re-queued! Check back shortly.");
      } else {
        toast.error("Failed to retry post");
      }
    } catch {
      toast.error("Failed to retry post");
    } finally {
      setRetryingId(null);
    }
  };

  const displayed = showAll ? posts : posts.slice(0, 4);

  if (posts.length === 0) {
    return (
      <div className="rounded-xl border border-[#E4E4E7] p-8 flex flex-col items-center gap-3 text-center">
        <div className="h-12 w-12 rounded-full bg-indigo-50 flex items-center justify-center">
          <PenLine className="h-6 w-6 text-indigo-400" />
        </div>
        <div>
          <p className="text-sm font-medium">No posts yet</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Posts you create will appear here
          </p>
        </div>
        <Link href="/dashboard/compose">
          <Button size="sm" className="rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs mt-1">
            Create your first post
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Recent Posts</h2>
          <p className="text-xs text-muted-foreground">{posts.length} total post{posts.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/dashboard/compose">
          <Button size="sm" variant="outline" className="rounded-md text-xs gap-1.5 h-8">
            <PenLine className="h-3.5 w-3.5" />
            New Post
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayed.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onDelete={() => handleDelete(post.id)}
            onRetry={() => handleRetry(post)}
            onPreview={() => setPreviewPost(post)}
            deleting={deletingId === post.id}
            retrying={retryingId === post.id}
          />
        ))}
      </div>

      {posts.length > 4 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground py-2 transition-colors"
        >
          {showAll ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" /> Show less
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" /> Show {posts.length - 4} more
            </>
          )}
        </button>
      )}

      {/* Preview modal */}
      {previewPost && (
        <PreviewModal post={previewPost} onClose={() => setPreviewPost(null)} />
      )}
    </div>
  );
}
