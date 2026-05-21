import type { OAuthConfig, PlatformClient } from "./types";

export function getSlackOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://slack.com/oauth/v2/authorize",
    tokenUrl: "https://slack.com/api/oauth.v2.access",
    clientId: process.env.SLACK_CLIENT_ID!,
    clientSecret: process.env.SLACK_CLIENT_SECRET!,
    scopes: ["chat:write", "channels:read"],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/slack/callback`,
  };
}

export const slackClient: PlatformClient = {
  async publishPost({ content, accessToken }) {
    // Default to first channel — in production, let user pick channel
    const channelsResponse = await fetch(
      "https://slack.com/api/conversations.list?types=public_channel&limit=1",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    const channels = (await channelsResponse.json()) as {
      channels: Array<{ id: string }>;
    };
    const channel = channels.channels[0];
    if (!channel) throw new Error("No Slack channels found");

    const response = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        channel: channel.id,
        text: content,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Slack API error: ${error}`);
    }

    const data = (await response.json()) as { ts: string };
    return { platformPostId: data.ts };
  },
};
