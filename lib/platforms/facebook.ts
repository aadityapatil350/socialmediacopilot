import type { OAuthConfig, PlatformClient } from "./types";

export function getFacebookOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://www.facebook.com/v19.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v19.0/oauth/access_token",
    clientId: process.env.FACEBOOK_APP_ID!,
    clientSecret: process.env.FACEBOOK_APP_SECRET!,
    scopes: ["pages_show_list", "pages_manage_posts", "pages_read_engagement"],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/facebook/callback`,
  };
}

export const facebookClient: PlatformClient = {
  async publishPost({ content, mediaUrls, accessToken }) {
    // Get page access token
    const pagesResponse = await fetch(
      `https://graph.facebook.com/v19.0/me/accounts?access_token=${accessToken}`
    );
    const pages = (await pagesResponse.json()) as {
      data: Array<{ id: string; access_token: string }>;
    };
    const page = pages.data[0];
    if (!page) throw new Error("No Facebook pages found");

    const body: Record<string, string> = {
      message: content,
      access_token: page.access_token,
    };

    if (mediaUrls && mediaUrls.length > 0) {
      body.url = mediaUrls[0];
    }

    const endpoint = mediaUrls?.length
      ? `https://graph.facebook.com/v19.0/${page.id}/photos`
      : `https://graph.facebook.com/v19.0/${page.id}/feed`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Facebook API error: ${error}`);
    }

    const data = (await response.json()) as { id: string };
    return { platformPostId: data.id };
  },
};
