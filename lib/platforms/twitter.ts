import type { OAuthConfig, PlatformClient } from "./types";

export function getTwitterOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    clientId: process.env.TWITTER_CLIENT_ID!,
    clientSecret: process.env.TWITTER_CLIENT_SECRET!,
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/twitter/callback`,
  };
}

export const twitterClient: PlatformClient = {
  async publishPost({ content, accessToken }) {
    const response = await fetch("https://api.twitter.com/2/tweets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: content }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Twitter API error: ${error}`);
    }

    const data = (await response.json()) as { data: { id: string } };
    return { platformPostId: data.data.id };
  },

  async refreshToken({ refreshToken }) {
    const response = await fetch("https://api.twitter.com/2/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: process.env.TWITTER_CLIENT_ID!,
      }),
    });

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
