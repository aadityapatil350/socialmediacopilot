import type { Platform } from "@/app/generated/prisma";
import type { OAuthConfig, PlatformClient } from "./types";
import { instagramClient, getInstagramOAuthConfig } from "./instagram";
import { twitterClient, getTwitterOAuthConfig } from "./twitter";
import { youtubeClient, getYouTubeOAuthConfig } from "./youtube";
import { linkedinClient, getLinkedInOAuthConfig } from "./linkedin";
import { tiktokClient, getTikTokOAuthConfig } from "./tiktok";
import { facebookClient, getFacebookOAuthConfig } from "./facebook";
import { pinterestClient, getPinterestOAuthConfig } from "./pinterest";
import { discordClient, getDiscordOAuthConfig } from "./discord";
import { slackClient, getSlackOAuthConfig } from "./slack";

const clients: Record<Platform, PlatformClient> = {
  INSTAGRAM: instagramClient,
  TWITTER: twitterClient,
  YOUTUBE: youtubeClient,
  LINKEDIN: linkedinClient,
  TIKTOK: tiktokClient,
  FACEBOOK: facebookClient,
  PINTEREST: pinterestClient,
  DISCORD: discordClient,
  SLACK: slackClient,
};

const oauthConfigs: Record<Platform, () => OAuthConfig> = {
  INSTAGRAM: getInstagramOAuthConfig,
  TWITTER: getTwitterOAuthConfig,
  YOUTUBE: getYouTubeOAuthConfig,
  LINKEDIN: getLinkedInOAuthConfig,
  TIKTOK: getTikTokOAuthConfig,
  FACEBOOK: getFacebookOAuthConfig,
  PINTEREST: getPinterestOAuthConfig,
  DISCORD: getDiscordOAuthConfig,
  SLACK: getSlackOAuthConfig,
};

export function getPlatformClient(platform: Platform): PlatformClient {
  return clients[platform];
}

export function getOAuthConfig(platform: Platform): OAuthConfig {
  return oauthConfigs[platform]();
}

export { type PlatformClient, type OAuthConfig } from "./types";
