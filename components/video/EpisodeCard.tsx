"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit3, RefreshCw, Upload, Play } from "lucide-react";
import type { VideoStatus } from "@/app/generated/prisma";

interface EpisodeCardProps {
  id: string;
  episodeNumber: number;
  title: string;
  status: VideoStatus;
  videoUrl?: string | null;
  onEditScript: () => void;
  onRegenerate: () => void;
  onPublish: () => void;
}

const STATUS_COLORS: Record<VideoStatus, string> = {
  PENDING: "bg-zinc-100 text-zinc-600",
  SCRIPT_READY: "bg-blue-100 text-blue-600",
  RENDERING: "bg-yellow-100 text-yellow-600",
  DONE: "bg-green-100 text-green-600",
  FAILED: "bg-red-100 text-red-600",
};

export function EpisodeCard({
  episodeNumber,
  title,
  status,
  videoUrl,
  onEditScript,
  onRegenerate,
  onPublish,
}: EpisodeCardProps) {
  return (
    <div className="flex items-center justify-between p-3 border border-[#E4E4E7] rounded-md">
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center shrink-0">
          {videoUrl ? (
            <Play className="h-4 w-4 text-muted-foreground" />
          ) : (
            <span className="text-xs font-medium text-muted-foreground">
              {episodeNumber}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{title}</p>
          <Badge
            className={`text-[10px] mt-0.5 ${STATUS_COLORS[status]}`}
            variant="secondary"
          >
            {status.toLowerCase().replace(/_/g, " ")}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {(status === "SCRIPT_READY" || status === "DONE") && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onEditScript}
            title="Edit Script"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </Button>
        )}
        {status !== "RENDERING" && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onRegenerate}
            title="Regenerate"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        )}
        {status === "DONE" && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-indigo-600"
            onClick={onPublish}
            title="Publish"
          >
            <Upload className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
