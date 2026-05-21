"use client";

import { useState } from "react";
import type { Platform } from "@/app/generated/prisma";
import {
  Sparkles,
  Clock,
  Send,
  Wand2,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import { PlatformPicker } from "./PlatformPicker";
import { MediaUploader } from "./MediaUploader";
import { PlatformPreview } from "./PlatformPreview";
import { toast } from "sonner";
import { PLATFORM_CHAR_LIMITS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface PostComposerProps {
  connectedPlatforms: Platform[];
}

const TONE_OPTIONS = [
  { value: "professional", label: "Professional" },
  { value: "casual and friendly", label: "Casual & Friendly" },
  { value: "witty and humorous", label: "Witty & Humorous" },
  { value: "inspirational", label: "Inspirational" },
  { value: "educational", label: "Educational" },
  { value: "promotional", label: "Promotional" },
];

export function PostComposer({ connectedPlatforms }: PostComposerProps) {
  const [content, setContent] = useState("");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [scheduledAt, setScheduledAt] = useState("");
  const [postNow, setPostNow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [tone, setTone] = useState("professional");
  const [showAiPanel, setShowAiPanel] = useState(false);

  // Character limit for the most restrictive selected platform
  const charLimit =
    platforms.length > 0
      ? Math.min(...platforms.map((p) => PLATFORM_CHAR_LIMITS[p] ?? 99999))
      : null;
  const isOverLimit = charLimit !== null && content.length > charLimit;

  const handleAIGenerate = async () => {
    if (platforms.length === 0) {
      toast.error("Select at least one platform first");
      return;
    }

    setAiLoading(true);
    try {
      const response = await fetch("/api/posts/ai-write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: platforms[0],
          topic: aiTopic || "engaging social media content",
          tone,
        }),
      });

      if (!response.ok) throw new Error("Failed to generate");

      const data = await response.json();
      setContent(data.content);
      toast.success("Content generated!");
    } catch {
      toast.error("Failed to generate content. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSchedule = async () => {
    if (!content.trim()) {
      toast.error("Content is required");
      return;
    }
    if (platforms.length === 0) {
      toast.error("Select at least one platform");
      return;
    }
    if (isOverLimit) {
      toast.error("Content exceeds character limit");
      return;
    }
    if (platforms.includes("INSTAGRAM") && mediaUrls.length === 0) {
      toast.error("Instagram requires at least one image");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/posts/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          mediaUrls,
          platforms,
          scheduledAt: postNow ? undefined : scheduledAt || undefined,
          postNow,
        }),
      });

      if (response.status === 402) {
        const data = await response.json();
        toast.error(
          `Post limit reached (${data.currentUsage}/${data.limit}). Upgrade your plan.`
        );
        return;
      }

      if (!response.ok) throw new Error("Failed to schedule");

      toast.success(postNow ? "Post queued — check Calendar for status" : "Post scheduled! ✓");
      setContent("");
      setMediaUrls([]);
      setPlatforms([]);
      setScheduledAt("");
      setAiTopic("");
      setShowAiPanel(false);
      if (!postNow) {
        // redirect to calendar to see scheduled post
        setTimeout(() => { window.location.href = "/dashboard/calendar"; }, 1200);
      }
    } catch {
      toast.error("Failed to schedule post");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* ── Left panel ── */}
      <div className="lg:col-span-3 space-y-5">

        {/* Platform picker */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Publish to</Label>
          <PlatformPicker
            selected={platforms}
            onChange={setPlatforms}
            available={connectedPlatforms}
          />
          {connectedPlatforms.length === 0 && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              No platforms connected.{" "}
              <a
                href="/dashboard/settings/connections"
                className="text-indigo-600 hover:underline"
              >
                Connect one →
              </a>
            </p>
          )}
        </div>

        {/* AI panel */}
        <div className="rounded-md border border-indigo-100 bg-indigo-50/50 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAiPanel((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Wand2 className="h-4 w-4" />
              Generate with AI
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                showAiPanel && "rotate-180"
              )}
            />
          </button>

          {showAiPanel && (
            <div className="px-4 pb-4 space-y-3 border-t border-indigo-100">
              <div className="pt-3 space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Topic / Idea
                </Label>
                <Input
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="e.g. launch of our new product, tips for productivity..."
                  className="text-sm rounded-md border-indigo-200 bg-white"
                  onKeyDown={(e) => e.key === "Enter" && handleAIGenerate()}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Tone</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger className="text-sm rounded-md border-indigo-200 bg-white h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TONE_OPTIONS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleAIGenerate}
                disabled={aiLoading || platforms.length === 0}
                size="sm"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-md"
              >
                <Sparkles className="h-3.5 w-3.5 mr-2" />
                {aiLoading ? "Generating..." : "Generate Post"}
              </Button>
              {platforms.length === 0 && (
                <p className="text-xs text-amber-600 text-center">
                  Select a platform above first
                </p>
              )}
            </div>
          )}
        </div>

        {/* Content editor */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Post Content</Label>
            {charLimit !== null && (
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isOverLimit
                    ? "text-red-500 font-medium"
                    : content.length > charLimit * 0.9
                    ? "text-amber-500"
                    : "text-muted-foreground"
                )}
              >
                {content.length} / {charLimit}
              </span>
            )}
          </div>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind? Write your post here or generate with AI above..."
            className={cn(
              "min-h-[180px] resize-none rounded-md text-sm leading-relaxed",
              isOverLimit
                ? "border-red-300 focus-visible:ring-red-300"
                : "border-[#E4E4E7]"
            )}
          />
          {isOverLimit && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {content.length - charLimit!} characters over the limit for{" "}
              {platforms
                .filter((p) => content.length > (PLATFORM_CHAR_LIMITS[p] ?? 99999))
                .map((p) => p.charAt(0) + p.slice(1).toLowerCase())
                .join(", ")}
            </p>
          )}
        </div>

        {/* Instagram tips */}
        {platforms.includes("INSTAGRAM") && (
          <div className="rounded-md bg-pink-50 border border-pink-100 px-3 py-2.5 space-y-1">
            <p className="text-xs font-medium text-pink-700">Instagram requirements</p>
            <ul className="text-xs text-pink-600 space-y-0.5 list-disc list-inside">
              <li>Image is required (Instagram doesn't support text-only posts)</li>
              <li>Add hashtags in caption for better reach (up to 30)</li>
              <li>Caption limit: 2,200 characters</li>
              {mediaUrls.length === 0 && <li className="font-medium">⚠ Add at least one image to post to Instagram</li>}
            </ul>
          </div>
        )}

        {/* Media uploader */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Media {platforms.includes("INSTAGRAM") && <span className="text-pink-500 text-xs font-normal">(required for Instagram)</span>}</Label>
          <MediaUploader mediaUrls={mediaUrls} onChange={setMediaUrls} />
        </div>

        {/* Schedule */}
        <div className="rounded-md border border-[#E4E4E7] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Publishing time</p>
              <p className="text-xs text-muted-foreground">
                {postNow ? "Will post immediately" : "Schedule for later"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Post Now</Label>
              <Switch checked={postNow} onCheckedChange={setPostNow} />
            </div>
          </div>
          {!postNow && (
            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="rounded-md border-[#E4E4E7] text-sm"
            />
          )}
        </div>

        {/* Submit */}
        <Button
          onClick={handleSchedule}
          disabled={loading || isOverLimit}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-md h-11 text-sm font-medium"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {postNow ? "Posting..." : "Scheduling..."}
            </span>
          ) : postNow ? (
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Post Now
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Schedule Post
            </span>
          )}
        </Button>
      </div>

      {/* ── Right panel — Preview ── */}
      <div className="lg:col-span-2">
        <div className="sticky top-6">
          <Label className="text-sm font-medium mb-3 block">Live Preview</Label>
          <PlatformPreview
            content={content}
            platforms={platforms}
            mediaUrls={mediaUrls}
          />
        </div>
      </div>
    </div>
  );
}
