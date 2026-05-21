"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VoicePicker } from "./VoicePicker";
import { PlatformPicker } from "@/components/compose/PlatformPicker";
import {
  NICHE_OPTIONS,
  CAPTION_STYLES,
  VIDEO_DURATIONS,
} from "@/lib/constants";
import { Volume2 } from "lucide-react";
import { toast } from "sonner";
import type { Platform, VideoStyle } from "@/app/generated/prisma";

interface SeriesFormProps {
  onSaved: () => void;
}

export function SeriesForm({ onSaved }: SeriesFormProps) {
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [customNiche, setCustomNiche] = useState("");
  const [videoDuration, setVideoDuration] = useState(60);
  const [videoStyle, setVideoStyle] = useState<VideoStyle>("TALKING_HEAD");
  const [voiceId, setVoiceId] = useState("");
  const [voiceName, setVoiceName] = useState("");
  const [captionStyle, setCaptionStyle] = useState("bold_white");
  const [avatarId, setAvatarId] = useState("");
  const [publishPlatforms, setPublishPlatforms] = useState<Platform[]>([]);
  const [autoPublish, setAutoPublish] = useState(false);
  const [voicePickerOpen, setVoicePickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const finalNiche = niche === "Custom" ? customNiche : niche;
    if (!name.trim() || !finalNiche.trim() || !voiceId) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/video/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          niche: finalNiche,
          videoDuration,
          videoStyle,
          voiceId,
          captionStyle,
          avatarId: avatarId || null,
          publishPlatforms,
          autoPublish,
        }),
      });

      if (!response.ok) throw new Error("Failed to save");
      toast.success("Series created");
      onSaved();
    } catch {
      toast.error("Failed to create series");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-4">
        <div>
          <Label className="text-sm mb-2 block">Series Name</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Video Series"
            className="rounded-md border-[#E4E4E7]"
          />
        </div>

        <div>
          <Label className="text-sm mb-2 block">Niche</Label>
          <Select value={niche} onValueChange={(v) => v && setNiche(v)}>
            <SelectTrigger className="rounded-md border-[#E4E4E7]">
              <SelectValue placeholder="Select niche" />
            </SelectTrigger>
            <SelectContent>
              {NICHE_OPTIONS.map((n) => (
                <SelectItem key={n} value={n}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {niche === "Custom" && (
            <Input
              value={customNiche}
              onChange={(e) => setCustomNiche(e.target.value)}
              placeholder="Enter custom niche"
              className="mt-2 rounded-md border-[#E4E4E7]"
            />
          )}
        </div>

        <div>
          <Label className="text-sm mb-2 block">Video Duration</Label>
          <Select
            value={videoDuration.toString()}
            onValueChange={(v) => v && setVideoDuration(Number(v))}
          >
            <SelectTrigger className="rounded-md border-[#E4E4E7]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VIDEO_DURATIONS.map((d) => (
                <SelectItem key={d.value} value={d.value.toString()}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-sm mb-2 block">Video Style</Label>
          <Select
            value={videoStyle}
            onValueChange={(v) => v && setVideoStyle(v as VideoStyle)}
          >
            <SelectTrigger className="rounded-md border-[#E4E4E7]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TALKING_HEAD">Talking Head</SelectItem>
              <SelectItem value="SLIDESHOW">Slideshow</SelectItem>
              <SelectItem value="BROLL_VOICEOVER">B-roll + Voiceover</SelectItem>
              <SelectItem value="AVATAR">AI Avatar</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-sm mb-2 block">Voice</Label>
          <Button
            variant="outline"
            className="w-full justify-start rounded-md border-[#E4E4E7] text-sm"
            onClick={() => setVoicePickerOpen(true)}
          >
            <Volume2 className="h-4 w-4 mr-2 text-muted-foreground" />
            {voiceName || "Select voice"}
          </Button>
        </div>

        <div>
          <Label className="text-sm mb-2 block">Caption Style</Label>
          <Select value={captionStyle} onValueChange={(v) => v && setCaptionStyle(v)}>
            <SelectTrigger className="rounded-md border-[#E4E4E7]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CAPTION_STYLES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {(videoStyle === "AVATAR" || videoStyle === "TALKING_HEAD") && (
          <div>
            <Label className="text-sm mb-2 block">Avatar ID</Label>
            <Input
              value={avatarId}
              onChange={(e) => setAvatarId(e.target.value)}
              placeholder="heygen_xxx or did_xxx"
              className="rounded-md border-[#E4E4E7]"
            />
          </div>
        )}

        <div>
          <Label className="text-sm mb-2 block">Publish Platforms</Label>
          <PlatformPicker
            selected={publishPlatforms}
            onChange={setPublishPlatforms}
            available={["YOUTUBE", "TIKTOK", "INSTAGRAM"] as Platform[]}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label className="text-sm">Auto-publish when ready</Label>
          <Switch checked={autoPublish} onCheckedChange={setAutoPublish} />
        </div>

        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-md"
        >
          {saving ? "Creating..." : "Create Series"}
        </Button>
      </div>

      <VoicePicker
        open={voicePickerOpen}
        onOpenChange={setVoicePickerOpen}
        selectedVoiceId={voiceId}
        onSelect={(id, name) => {
          setVoiceId(id);
          setVoiceName(name);
          setVoicePickerOpen(false);
        }}
      />
    </>
  );
}
