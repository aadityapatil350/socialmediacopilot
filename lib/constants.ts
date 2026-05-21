import type { Plan } from "@/app/generated/prisma";

export const PLAN_LIMITS: Record<
  Plan,
  { posts: number; autoReplies: number; videos: number; priceId?: string }
> = {
  FREE: { posts: 10, autoReplies: 2, videos: 0 },
  STARTER: { posts: 100, autoReplies: 10, videos: 5, priceId: "price_starter" },
  PRO: { posts: -1, autoReplies: -1, videos: 30, priceId: "price_pro" },
  AGENCY: { posts: -1, autoReplies: -1, videos: -1, priceId: "price_agency" },
};

export const PLAN_PRICES: Record<string, { name: string; price: string; priceValue: number }> = {
  FREE: { name: "Free", price: "₹0/mo", priceValue: 0 },
  STARTER: { name: "Starter", price: "₹499/mo", priceValue: 499 },
  PRO: { name: "Pro", price: "₹999/mo", priceValue: 999 },
  AGENCY: { name: "Agency", price: "₹2,499/mo", priceValue: 2499 },
};

export const PLATFORM_COLORS: Record<string, string> = {
  INSTAGRAM: "#E1306C",
  YOUTUBE: "#FF0000",
  TIKTOK: "#000000",
  FACEBOOK: "#1877F2",
  LINKEDIN: "#0A66C2",
  TWITTER: "#1DA1F2",
  PINTEREST: "#E60023",
  DISCORD: "#5865F2",
  SLACK: "#4A154B",
};

export const PLATFORM_CHAR_LIMITS: Record<string, number> = {
  TWITTER: 280,
  LINKEDIN: 3000,
  INSTAGRAM: 2200,
  FACEBOOK: 63206,
  TIKTOK: 2200,
  YOUTUBE: 5000,
  PINTEREST: 500,
  DISCORD: 2000,
  SLACK: 40000,
};

export const NICHE_OPTIONS = [
  "Technology",
  "Finance",
  "Health",
  "Education",
  "Solar Energy",
  "Real Estate",
  "Custom",
] as const;

export const CAPTION_STYLES = [
  { value: "bold_white", label: "Bold White" },
  { value: "outlined", label: "Outlined" },
  { value: "minimal", label: "Minimal" },
  { value: "none", label: "None" },
] as const;

export const VIDEO_DURATIONS = [
  { value: 30, label: "30 seconds" },
  { value: 60, label: "60 seconds" },
  { value: 90, label: "90 seconds" },
  { value: 180, label: "3 minutes" },
] as const;
