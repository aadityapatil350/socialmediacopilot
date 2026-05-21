"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SeriesList } from "@/components/video/SeriesList";
import { SeriesForm } from "@/components/video/SeriesForm";
import { EpisodeCard } from "@/components/video/EpisodeCard";
import { toast } from "sonner";
import type { VideoStatus } from "@/app/generated/prisma";

interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  status: VideoStatus;
  videoUrl: string | null;
  script: string;
}

interface Series {
  id: string;
  name: string;
  niche: string;
  videoStyle: string;
  episodes: Episode[];
}

export default function VideoStudioPage() {
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  const fetchSeries = useCallback(async () => {
    try {
      const response = await fetch("/api/video/series");
      if (response.ok) {
        const data = await response.json();
        setSeriesList(data);
        if (data.length > 0 && !selectedId) {
          setSelectedId(data[0].id);
        }
      }
    } catch {
      toast.error("Failed to load series");
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    fetchSeries();
  }, [fetchSeries]);

  const selectedSeries = seriesList.find((s) => s.id === selectedId);

  const handleGenerateEpisode = async () => {
    if (!selectedId) return;

    setGenerating(true);
    try {
      const response = await fetch(
        `/api/video/series/${selectedId}/generate`,
        { method: "POST" }
      );

      if (response.status === 402) {
        const data = await response.json();
        toast.error(
          `Video limit reached (${data.currentUsage}/${data.limit}). Upgrade your plan.`
        );
        return;
      }

      if (!response.ok) throw new Error("Failed to generate");
      toast.success("Episode generation started");
      fetchSeries();
    } catch {
      toast.error("Failed to generate episode");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-medium">Video Studio</h1>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger className="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer">
            <Plus className="h-4 w-4" />
            New Series
          </SheetTrigger>
          <SheetContent className="w-[420px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="font-heading text-base">
                New Video Series
              </SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <SeriesForm
                onSaved={() => {
                  setSheetOpen(false);
                  fetchSeries();
                }}
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Series list */}
        <Card className="border-[#E4E4E7] rounded-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-heading font-medium">
              Series
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : (
              <ScrollArea className="h-[500px]">
                <SeriesList
                  series={seriesList}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Episode management */}
        <div className="lg:col-span-2">
          {selectedSeries ? (
            <Card className="border-[#E4E4E7] rounded-md">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-heading font-medium">
                    {selectedSeries.name}
                  </CardTitle>
                  <Button
                    onClick={handleGenerateEpisode}
                    disabled={generating}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs"
                    size="sm"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                    {generating ? "Generating..." : "Generate Episode"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {selectedSeries.episodes.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-sm text-muted-foreground">
                      No episodes yet. Click &ldquo;Generate Episode&rdquo; to create one.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedSeries.episodes.map((episode) => (
                      <EpisodeCard
                        key={episode.id}
                        id={episode.id}
                        episodeNumber={episode.episodeNumber}
                        title={episode.title}
                        status={episode.status}
                        videoUrl={episode.videoUrl}
                        onEditScript={() =>
                          toast.info("Script editor coming soon")
                        }
                        onRegenerate={handleGenerateEpisode}
                        onPublish={() =>
                          toast.info("Publishing coming soon")
                        }
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-[#E4E4E7] rounded-md">
              <CardContent className="py-20 text-center">
                <p className="text-sm text-muted-foreground">
                  {seriesList.length === 0
                    ? "Create a series to get started"
                    : "Select a series to manage episodes"}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
