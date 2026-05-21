import type { OAuthConfig, PlatformClient } from "./types";

export function getTikTokOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://www.tiktok.com/v2/auth/authorize/",
    tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
    clientId: process.env.TIKTOK_CLIENT_KEY!,
    clientSecret: process.env.TIKTOK_CLIENT_SECRET!,
    scopes: ["user.info.basic", "video.publish", "video.upload"],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/tiktok/callback`,
  };
}

export const tiktokClient: PlatformClient = {
  async publishPost({ content, mediaUrls, accessToken }) {
    if (!mediaUrls || mediaUrls.length === 0) {
      throw new Error("TikTok requires a video to publish");
    }

    // Initialize upload
    const initResponse = await fetch(
      "https://open.tiktokapis.com/v2/post/publish/video/init/",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          post_info: { title: content.slice(0, 150), privacy_level: "PUBLIC_TO_EVERYONE" },
          source_info: { source: "PULL_FROM_URL", video_url: mediaUrls[0] },
        }),
      }
    );

    if (!initResponse.ok) {
      const error = await initResponse.text();
      throw new Error(`TikTok API error: ${error}`);
    }

    const data = (await initResponse.json()) as { data: { publish_id: string } };
    return { platformPostId: data.data.publish_id };
  },

  async refreshToken({ refreshToken }) {
    const response = await fetch(
      "https://open.tiktokapis.com/v2/oauth/token/",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
          client_key: process.env.TIKTOK_CLIENT_KEY!,
          client_secret: process.env.TIKTOK_CLIENT_SECRET!,
        }),
      }
    );

    const data = (await response.json()) as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    };
  },
};
