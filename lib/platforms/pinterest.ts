import type { OAuthConfig, PlatformClient } from "./types";

export function getPinterestOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://www.pinterest.com/oauth/",
    tokenUrl: "https://api.pinterest.com/v5/oauth/token",
    clientId: process.env.PINTEREST_APP_ID!,
    clientSecret: process.env.PINTEREST_APP_SECRET!,
    scopes: ["boards:read", "pins:read", "pins:write"],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/pinterest/callback`,
  };
}

export const pinterestClient: PlatformClient = {
  async publishPost({ content, mediaUrls, accessToken }) {
    // Get first board
    const boardsResponse = await fetch("https://api.pinterest.com/v5/boards", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const boards = (await boardsResponse.json()) as {
      items: Array<{ id: string }>;
    };
    const board = boards.items[0];
    if (!board) throw new Error("No Pinterest boards found");

    const body: Record<string, unknown> = {
      board_id: board.id,
      title: content.slice(0, 100),
      description: content,
    };

    if (mediaUrls && mediaUrls.length > 0) {
      body.media_source = { source_type: "image_url", url: mediaUrls[0] };
    }

    const response = await fetch("https://api.pinterest.com/v5/pins", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Pinterest API error: ${error}`);
    }

    const data = (await response.json()) as { id: string };
    return { platformPostId: data.id };
  },

  async refreshToken({ refreshToken }) {
    const response = await fetch("https://api.pinterest.com/v5/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(
          `${process.env.PINTEREST_APP_ID}:${process.env.PINTEREST_APP_SECRET}`
        ).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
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
