"use client";

import { PLATFORM_COLORS } from "@/lib/constants";
import type { Platform, PostStatus } from "@/app/generated/prisma";
import { Badge } from "@/components/ui/badge";

interface PostCardProps {
  content: string;
  platforms: Platform[];
  status: PostStatus;
  onClick: () => void;
}

export function PostCard({ content, platforms, status, onClick }: PostCardProps) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left p-1.5 rounded text-xs hover:bg-muted/50 transition-colors truncate"
    >
      <div className="flex items-center gap-1 mb-0.5">
        {platforms.map((p) => (
          <span
            key={p}
            className="h-1.5 w-1.5 rounded-full shrink-0"
            style={{ backgroundColor: PLATFORM_COLORS[p] }}
          />
        ))}
        <Badge
          variant="secondary"
          className="text-[10px] px-1 py-0 h-4 capitalize"
        >
          {status.toLowerCase()}
        </Badge>
      </div>
      <span className="truncate block">{content}</span>
    </button>
  );
}
