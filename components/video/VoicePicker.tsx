"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Play, Mic, Check } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Voice {
  voice_id: string;
  name: string;
  preview_url: string;
  labels: Record<string, string>;
}

interface VoicePickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedVoiceId: string;
  onSelect: (voiceId: string, voiceName: string) => void;
}

export function VoicePicker({
  open,
  onOpenChange,
  selectedVoiceId,
  onSelect,
}: VoicePickerProps) {
  const [voices, setVoices] = useState<{
    international: Voice[];
    local: Voice[];
  }>({ international: [], local: [] });
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLoading(true);
      fetch("/api/video/voices")
        .then((r) => r.json())
        .then((data) => setVoices(data))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [open]);

  const playPreview = (url: string, voiceId: string) => {
    if (playing === voiceId) {
      setPlaying(null);
      return;
    }
    const audio = new Audio(url);
    audio.play();
    setPlaying(voiceId);
    audio.onended = () => setPlaying(null);
  };

  const renderVoiceList = (voiceList: Voice[]) => (
    <ScrollArea className="h-[400px]">
      <div className="space-y-1.5 pr-4">
        {voiceList.map((voice) => {
          const isSelected =
            selectedVoiceId === `elevenlabs_${voice.voice_id}`;
          return (
            <button
              key={voice.voice_id}
              className={`w-full flex items-center justify-between p-3 rounded-md border transition-colors text-left ${
                isSelected
                  ? "border-indigo-600 bg-indigo-50"
                  : "border-[#E4E4E7] hover:border-indigo-300"
              }`}
              onClick={() =>
                onSelect(`elevenlabs_${voice.voice_id}`, voice.name)
              }
            >
              <div className="flex-1 min-w-0 mr-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{voice.name}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-indigo-600" />
                  )}
                </div>
                <div className="flex gap-1.5 mt-1">
                  {Object.entries(voice.labels).map(([key, value]) => (
                    <span
                      key={key}
                      className="text-[10px] bg-muted px-1.5 py-0.5 rounded"
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  playPreview(voice.preview_url, voice.voice_id);
                }}
              >
                <Play
                  className={`h-3.5 w-3.5 ${
                    playing === voice.voice_id ? "text-indigo-600" : ""
                  }`}
                />
              </Button>
            </button>
          );
        })}
      </div>
    </ScrollArea>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-base">
            Select Voice
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Loading voices...
          </div>
        ) : (
          <Tabs defaultValue="international" className="mt-2">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="international" className="text-xs">
                International
              </TabsTrigger>
              <TabsTrigger value="local" className="text-xs">
                Local (Indian)
              </TabsTrigger>
            </TabsList>
            <TabsContent value="international" className="mt-3">
              {renderVoiceList(voices.international)}
            </TabsContent>
            <TabsContent value="local" className="mt-3">
              {voices.local.length > 0 ? (
                renderVoiceList(voices.local)
              ) : (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  No local voices available
                </p>
              )}
            </TabsContent>
          </Tabs>
        )}

        <div className="border-t border-[#E4E4E7] pt-4 mt-4">
          <Button variant="outline" className="w-full rounded-md text-sm">
            <Mic className="h-4 w-4 mr-2" />
            Clone my voice
          </Button>
          <p className="text-[10px] text-muted-foreground text-center mt-1.5">
            Record 60 seconds of audio to create a custom voice clone
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
