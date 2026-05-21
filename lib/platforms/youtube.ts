import type { OAuthConfig, PlatformClient } from "./types";

export function getYouTubeOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    clientId: process.env.YOUTUBE_CLIENT_ID!,
    clientSecret: process.env.YOUTUBE_CLIENT_SECRET!,
    scopes: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly",
    ],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/youtube/callback`,
  };
}

export const youtubeClient: PlatformClient = {
  async publishPost({ content, mediaUrls, accessToken }) {
    if (mediaUrls && mediaUrls.length > 0) {
      // Video upload via resumable upload
      const initResponse = await fetch(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            snippet: { title: content.slice(0, 100), description: content },
            status: { privacyStatus: "public" },
          }),
        }
      );

      const uploadUrl = initResponse.headers.get("location");
      if (!uploadUrl) throw new Error("Failed to get YouTube upload URL");

      const videoResponse = await fetch(mediaUrls[0]);
      const videoBuffer = await videoResponse.arrayBuffer();

      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "video/*",
        },
        body: videoBuffer,
      });

      const data = (await uploadResponse.json()) as { id: string };
      return { platformPostId: data.id };
    }

    // Text post as community post
    const response = await fetch(
      "https://www.googleapis.com/youtube/v3/activities?part=snippet",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          snippet: { description: content },
        }),
      }
    );

    const data = (await response.json()) as { id: string };
    return { platformPostId: data.id };
  },

  async refreshToken({ refreshToken }) {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: process.env.YOUTUBE_CLIENT_ID!,
        client_secret: process.env.YOUTUBE_CLIENT_SECRET!,
      }),
    });

    const data = (await response.json()) as {
      access_token: string;
      expires_in: number;
    };
    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    };
  },
};
