"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Platform, AutoReplyTrigger } from "@/app/generated/prisma";

interface AutoReplyFormProps {
  connectedPlatforms: Platform[];
  onSaved: () => void;
}

export function AutoReplyForm({
  connectedPlatforms,
  onSaved,
}: AutoReplyFormProps) {
  const [platform, setPlatform] = useState<Platform | "">("");
  const [triggerType, setTriggerType] = useState<AutoReplyTrigger>("KEYWORD");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [replyTemplate, setReplyTemplate] = useState("");
  const [useAI, setUseAI] = useState(false);
  const [saving, setSaving] = useState(false);

  const addKeyword = () => {
    if (keywordInput.trim() && !keywords.includes(keywordInput.trim())) {
      setKeywords([...keywords, keywordInput.trim()]);
      setKeywordInput("");
    }
  };

  const removeKeyword = (kw: string) => {
    setKeywords(keywords.filter((k) => k !== kw));
  };

  const handleSave = async () => {
    if (!platform) {
      toast.error("Select a platform");
      return;
    }
    if (!replyTemplate.trim()) {
      toast.error("Reply template is required");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/auto-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          triggerType,
          keywords,
          replyTemplate,
          useAI,
        }),
      });

      if (response.status === 402) {
        const data = await response.json();
        toast.error(
          `Auto-reply limit reached (${data.currentUsage}/${data.limit}). Upgrade your plan.`
        );
        return;
      }

      if (!response.ok) throw new Error("Failed to save");

      toast.success("Auto-reply rule created");
      onSaved();
      setPlatform("");
      setKeywords([]);
      setReplyTemplate("");
      setUseAI(false);
    } catch {
      toast.error("Failed to create rule");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-sm mb-2 block">Platform</Label>
        <Select
          value={platform}
          onValueChange={(v) => v && setPlatform(v as Platform)}
        >
          <SelectTrigger className="rounded-md border-[#E4E4E7]">
            <SelectValue placeholder="Select platform" />
          </SelectTrigger>
          <SelectContent>
            {connectedPlatforms.map((p) => (
              <SelectItem key={p} value={p}>
                {p.toLowerCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-sm mb-2 block">Trigger Type</Label>
        <Select
          value={triggerType}
          onValueChange={(v) => v && setTriggerType(v as AutoReplyTrigger)}
        >
          <SelectTrigger className="rounded-md border-[#E4E4E7]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="KEYWORD">Keyword match</SelectItem>
            <SelectItem value="COMMENT_ON_POST">
              Reply to specific post
            </SelectItem>
            <SelectItem value="ALL_COMMENTS">All comments</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {triggerType === "KEYWORD" && (
        <div>
          <Label className="text-sm mb-2 block">Keywords</Label>
          <div className="flex gap-2 mb-2">
            <Input
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addKeyword())}
              placeholder="Type keyword and press Enter"
              className="rounded-md border-[#E4E4E7]"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={addKeyword}
              className="rounded-md shrink-0"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {keywords.map((kw) => (
              <Badge
                key={kw}
                variant="secondary"
                className="text-xs gap-1 pr-1"
              >
                {kw}
                <button onClick={() => removeKeyword(kw)}>
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div>
        <Label className="text-sm mb-2 block">
          {useAI ? "AI System Prompt" : "Reply Template"}
        </Label>
        <Textarea
          value={replyTemplate}
          onChange={(e) => setReplyTemplate(e.target.value)}
          placeholder={
            useAI
              ? "You are a helpful customer support agent. Keep replies friendly and under 150 characters..."
              : "Thanks for your comment! Check out our latest..."
          }
          className="min-h-[100px] rounded-md border-[#E4E4E7]"
        />
      </div>

      <div className="flex items-center justify-between">
        <div>
          <Label className="text-sm">Use AI to generate reply</Label>
          <p className="text-xs text-muted-foreground">
            Template becomes a system prompt for Claude AI
          </p>
        </div>
        <Switch checked={useAI} onCheckedChange={setUseAI} />
      </div>

      <Button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-md"
      >
        {saving ? "Saving..." : "Save Rule"}
      </Button>
    </div>
  );
}
