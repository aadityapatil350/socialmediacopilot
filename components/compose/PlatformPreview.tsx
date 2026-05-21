"use client";

import type { Platform } from "@/app/generated/prisma";
import { PLATFORM_CHAR_LIMITS, PLATFORM_COLORS } from "@/lib/constants";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Heart, MessageCircle, Repeat2, Share, Bookmark, MoreHorizontal, ThumbsUp, Bookmark as BookmarkIcon, Send } from "lucide-react";

interface PlatformPreviewProps {
  content: string;
  platforms: Platform[];
  mediaUrls: string[];
}

function TwitterPreview({ content, mediaUrls }: { content: string; mediaUrls: string[] }) {
  return (
    <div className="bg-white rounded-xl border border-[#E4E4E7] p-4 space-y-3">
      <div className="flex gap-3">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarFallback className="bg-[#1DA1F2]/10 text-[#1DA1F2] text-sm font-bold">U</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="text-sm font-bold">Your Account</span>
              <span className="text-sm text-muted-foreground">@yourhandle · now</span>
            </div>
            <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-sm mt-1 whitespace-pre-wrap break-words leading-relaxed">
            {content || <span className="text-muted-foreground italic">Your tweet will appear here...</span>}
          </p>
          {mediaUrls.length > 0 && (
            <div className={`mt-3 grid gap-0.5 rounded-2xl overflow-hidden ${mediaUrls.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
              {mediaUrls.slice(0, 4).map((url, i) => (
                <img key={url} src={url} alt={`media ${i}`} className={`w-full object-cover ${mediaUrls.length === 1 ? "aspect-video" : "aspect-square"}`} />
              ))}
            </div>
          )}
          <div className="flex items-center justify-between mt-3 text-muted-foreground">
            <button className="flex items-center gap-1.5 hover:text-[#1DA1F2] transition-colors group">
              <div className="h-8 w-8 rounded-full group-hover:bg-[#1DA1F2]/10 flex items-center justify-center transition-colors">
                <MessageCircle className="h-4 w-4" />
              </div>
              <span className="text-xs">0</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-green-500 transition-colors group">
              <div className="h-8 w-8 rounded-full group-hover:bg-green-50 flex items-center justify-center transition-colors">
                <Repeat2 className="h-4 w-4" />
              </div>
              <span className="text-xs">0</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-pink-500 transition-colors group">
              <div className="h-8 w-8 rounded-full group-hover:bg-pink-50 flex items-center justify-center transition-colors">
                <Heart className="h-4 w-4" />
              </div>
              <span className="text-xs">0</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-[#1DA1F2] transition-colors group">
              <div className="h-8 w-8 rounded-full group-hover:bg-[#1DA1F2]/10 flex items-center justify-center transition-colors">
                <Bookmark className="h-4 w-4" />
              </div>
            </button>
            <button className="flex items-center gap-1.5 hover:text-[#1DA1F2] transition-colors group">
              <div className="h-8 w-8 rounded-full group-hover:bg-[#1DA1F2]/10 flex items-center justify-center transition-colors">
                <Share className="h-4 w-4" />
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InstagramPreview({ content, mediaUrls }: { content: string; mediaUrls: string[] }) {
  const hashtags = content.match(/#\w+/g) || [];
  const textWithoutHashtags = content.replace(/#\w+/g, "").trim();

  return (
    <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 p-0.5">
            <div className="h-full w-full rounded-full bg-white flex items-center justify-center">
              <span className="text-xs font-bold text-pink-500">U</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold leading-tight">yourusername</p>
            <p className="text-[10px] text-muted-foreground leading-tight">Just now</p>
          </div>
        </div>
        <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
      </div>

      {/* Media */}
      {mediaUrls.length > 0 ? (
        <div className="relative aspect-square bg-black overflow-hidden">
          <img src={mediaUrls[0]} alt="post" className="w-full h-full object-cover" />
          {mediaUrls.length > 1 && (
            <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
              {mediaUrls.slice(0, 4).map((_, i) => (
                <div key={i} className={`h-1.5 w-1.5 rounded-full ${i === 0 ? "bg-white" : "bg-white/50"}`} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="aspect-square bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
          <p className="text-xs text-muted-foreground">No image selected</p>
        </div>
      )}

      {/* Actions */}
      <div className="px-3 py-2">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <Heart className="h-5 w-5 text-muted-foreground hover:text-red-500 cursor-pointer transition-colors" />
            <MessageCircle className="h-5 w-5 text-muted-foreground cursor-pointer" />
            <Send className="h-5 w-5 text-muted-foreground cursor-pointer" />
          </div>
          <BookmarkIcon className="h-5 w-5 text-muted-foreground cursor-pointer" />
        </div>
        <p className="text-xs font-semibold mb-1">0 likes</p>

        {/* Caption */}
        <p className="text-xs leading-relaxed">
          <span className="font-semibold mr-1">yourusername</span>
          {textWithoutHashtags || <span className="text-muted-foreground italic">Your caption will appear here...</span>}
          {hashtags.length > 0 && (
            <span className="text-[#00376B] ml-1">{hashtags.join(" ")}</span>
          )}
        </p>
      </div>
    </div>
  );
}

function FacebookPreview({ content, mediaUrls }: { content: string; mediaUrls: string[] }) {
  return (
    <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden">
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2.5">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarFallback className="bg-[#1877F2]/10 text-[#1877F2] font-bold text-sm">U</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-xs font-semibold">Your Page</p>
            <p className="text-[10px] text-muted-foreground">Just now · 🌐</p>
          </div>
        </div>
        <p className="text-xs whitespace-pre-wrap break-words leading-relaxed">
          {content || <span className="text-muted-foreground italic">Your Facebook post will appear here...</span>}
        </p>
        {mediaUrls.length > 0 && (
          <img src={mediaUrls[0]} alt="media" className="w-full rounded-md object-cover aspect-video" />
        )}
      </div>
      <div className="border-t border-[#E4E4E7] px-3 py-1.5 flex items-center gap-4">
        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-[#1877F2]">
          <ThumbsUp className="h-3.5 w-3.5" /> Like
        </button>
        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-[#1877F2]">
          <MessageCircle className="h-3.5 w-3.5" /> Comment
        </button>
        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-[#1877F2]">
          <Share className="h-3.5 w-3.5" /> Share
        </button>
      </div>
    </div>
  );
}

function LinkedInPreview({ content, mediaUrls }: { content: string; mediaUrls: string[] }) {
  return (
    <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden">
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Avatar className="h-12 w-12 shrink-0">
            <AvatarFallback className="bg-[#0A66C2]/10 text-[#0A66C2] font-bold">U</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold">Your Name</p>
            <p className="text-xs text-muted-foreground">Your Title • 1st</p>
            <p className="text-xs text-muted-foreground">Just now · 🌐</p>
          </div>
        </div>
        <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
          {content || <span className="text-muted-foreground italic">Your LinkedIn post will appear here...</span>}
        </p>
        {mediaUrls.length > 0 && (
          <img src={mediaUrls[0]} alt="media" className="w-full rounded-md object-cover aspect-video" />
        )}
      </div>
      <div className="border-t border-[#E4E4E7] px-4 py-2 flex items-center gap-4">
        <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-[#0A66C2]">
          <ThumbsUp className="h-4 w-4" /> Like
        </button>
        <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-[#0A66C2]">
          <MessageCircle className="h-4 w-4" /> Comment
        </button>
        <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-[#0A66C2]">
          <Repeat2 className="h-4 w-4" /> Repost
        </button>
        <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-[#0A66C2]">
          <Share className="h-4 w-4" /> Send
        </button>
      </div>
    </div>
  );
}

function GenericPreview({ platform, content, mediaUrls }: { platform: Platform; content: string; mediaUrls: string[] }) {
  const color = PLATFORM_COLORS[platform];
  return (
    <div className="bg-white rounded-xl border border-[#E4E4E7] p-4 space-y-3">
      <div className="flex items-center gap-3">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarFallback style={{ backgroundColor: `${color}15`, color }} className="text-sm font-bold">U</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-semibold">Your Account</p>
          <p className="text-xs text-muted-foreground">Just now</p>
        </div>
      </div>
      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
        {content || <span className="text-muted-foreground italic">Your post will appear here...</span>}
      </p>
      {mediaUrls.length > 0 && (
        <div className={`grid gap-1 rounded-md overflow-hidden ${mediaUrls.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
          {mediaUrls.slice(0, 4).map((url, i) => (
            <img key={url} src={url} alt={`media ${i}`} className="w-full aspect-square object-cover" />
          ))}
        </div>
      )}
      <div className="flex items-center gap-4 pt-1">
        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <Heart className="h-3.5 w-3.5" /> Like
        </button>
        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <MessageCircle className="h-3.5 w-3.5" /> Comment
        </button>
        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <Share className="h-3.5 w-3.5" /> Share
        </button>
      </div>
    </div>
  );
}

const PLATFORM_LABELS: Record<Platform, string> = {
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

export function PlatformPreview({ content, platforms, mediaUrls }: PlatformPreviewProps) {
  if (platforms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 rounded-xl border-2 border-dashed border-[#E4E4E7]">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
          <MessageCircle className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground text-center">
          Select a platform to<br />see a live preview
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Tabs defaultValue={platforms[0]} className="w-full">
        <TabsList className="w-full justify-start bg-muted/60 rounded-lg h-9 p-1">
          {platforms.map((p) => (
            <TabsTrigger key={p} value={p} className="text-xs rounded-md h-7">
              {PLATFORM_LABELS[p]}
            </TabsTrigger>
          ))}
        </TabsList>

        {platforms.map((platform) => {
          const limit = PLATFORM_CHAR_LIMITS[platform];
          const isOverLimit = content.length > limit;

          return (
            <TabsContent key={platform} value={platform} className="mt-3 space-y-2">
              {platform === "TWITTER" && <TwitterPreview content={content} mediaUrls={mediaUrls} />}
              {platform === "INSTAGRAM" && <InstagramPreview content={content} mediaUrls={mediaUrls} />}
              {platform === "FACEBOOK" && <FacebookPreview content={content} mediaUrls={mediaUrls} />}
              {platform === "LINKEDIN" && <LinkedInPreview content={content} mediaUrls={mediaUrls} />}
              {!["TWITTER", "INSTAGRAM", "FACEBOOK", "LINKEDIN"].includes(platform) && (
                <GenericPreview platform={platform} content={content} mediaUrls={mediaUrls} />
              )}
              <div className="flex items-center justify-between px-1">
                <span className="text-xs text-muted-foreground">
                  {PLATFORM_LABELS[platform]} preview
                </span>
                <span className={`text-xs tabular-nums font-medium ${isOverLimit ? "text-red-500" : "text-muted-foreground"}`}>
                  {content.length} / {limit}
                </span>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
