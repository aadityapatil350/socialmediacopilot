import type { OAuthConfig, PlatformClient } from "./types";

export function getDiscordOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://discord.com/oauth2/authorize",
    tokenUrl: "https://discord.com/api/oauth2/token",
    clientId: process.env.DISCORD_CLIENT_ID!,
    clientSecret: process.env.DISCORD_CLIENT_SECRET!,
    scopes: ["bot", "messages.read"],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/discord/callback`,
  };
}

export const discordClient: PlatformClient = {
  async publishPost({ content, accessToken }) {
    // accessToken here is the bot token, channelId is stored in accountId
    const response = await fetch(
      `https://discord.com/api/v10/channels/${accessToken}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bot ${process.env.DISCORD_CLIENT_SECRET}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Discord API error: ${error}`);
    }

    const data = (await response.json()) as { id: string };
    return { platformPostId: data.id };
  },
};
