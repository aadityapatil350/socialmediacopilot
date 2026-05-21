"use client";

import { Badge } from "@/components/ui/badge";
import { Video } from "lucide-react";
import { cn } from "@/lib/utils";

interface Series {
  id: string;
  name: string;
  niche: string;
  videoStyle: string;
  episodes: Array<{ status: string }>;
}

interface SeriesListProps {
  series: Series[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function SeriesList({ series, selectedId, onSelect }: SeriesListProps) {
  if (series.length === 0) {
    return (
      <div className="text-center py-12">
        <Video className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm text-muted-foreground">
          No video series yet. Create one to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {series.map((s) => {
        const doneCount = s.episodes.filter((e) => e.status === "DONE").length;
        const totalCount = s.episodes.length;

        return (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={cn(
              "w-full text-left p-3 rounded-md border transition-colors",
              selectedId === s.id
                ? "border-indigo-600 bg-indigo-50"
                : "border-[#E4E4E7] hover:border-indigo-300"
            )}
          >
            <p className="text-sm font-medium truncate">{s.name}</p>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-[10px]">
                {s.niche}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                {doneCount}/{totalCount} episodes
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
