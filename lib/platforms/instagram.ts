import type { OAuthConfig, PlatformClient } from "./types";

// Path B: Instagram API with Facebook Login
// Token is a Facebook User token — use graph.facebook.com
export function getInstagramOAuthConfig(): OAuthConfig {
  return {
    authUrl: "https://www.facebook.com/v19.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v19.0/oauth/access_token",
    clientId: process.env.FACEBOOK_APP_ID!,
    clientSecret: process.env.FACEBOOK_APP_SECRET!,
    scopes: [
      "pages_show_list",
      "pages_read_engagement",
      "instagram_basic",
      "instagram_content_publish",
    ],
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/connect/instagram/callback`,
  };
}

export const instagramClient: PlatformClient = {
  async publishPost({ content, mediaUrls, accessToken }) {
    if (!mediaUrls || mediaUrls.length === 0) {
      throw new Error("Instagram requires at least one image");
    }

    // Get Instagram Business Account ID via Facebook Graph API
    const igAccountId = await getInstagramBusinessAccountId(accessToken);

    // Create media container
    const containerRes = await fetch(
      `https://graph.facebook.com/v19.0/${igAccountId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: mediaUrls[0],
          caption: content,
          access_token: accessToken,
        }),
      }
    );
    const container = (await containerRes.json()) as { id?: string; error?: { message: string } };
    if (!container.id) throw new Error(container.error?.message ?? "Failed to create media container");

    // Publish
    const publishRes = await fetch(
      `https://graph.facebook.com/v19.0/${igAccountId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: container.id,
          access_token: accessToken,
        }),
      }
    );
    const result = (await publishRes.json()) as { id?: string; error?: { message: string } };
    if (!result.id) throw new Error(result.error?.message ?? "Failed to publish");
    return { platformPostId: result.id };
  },
};

async function getInstagramBusinessAccountId(facebookToken: string): Promise<string> {
  // Debug: check token info and permissions
  const debugRes = await fetch(`https://graph.facebook.com/v19.0/me?fields=id,name&access_token=${facebookToken}`);
  const debugData = await debugRes.json();
  console.log("[Instagram] token owner (me):", JSON.stringify(debugData));

  // Debug: check what permissions the token actually has
  const permRes = await fetch(`https://graph.facebook.com/v19.0/me/permissions?access_token=${facebookToken}`);
  const permData = await permRes.json();
  console.log("[Instagram] token permissions:", JSON.stringify(permData));

  // Get user's Facebook Pages
  const pagesRes = await fetch(
    `https://graph.facebook.com/v19.0/me/accounts?access_token=${facebookToken}`
  );
  const pages = (await pagesRes.json()) as {
    data?: Array<{ id: string; access_token: string; name: string }>;
    error?: { message: string };
  };
  console.log("[Instagram] me/accounts response:", JSON.stringify(pages));
  if (!pages.data?.length) throw new Error(pages.error?.message ?? "No Facebook Pages found. Link your Instagram to a Facebook Page first.");

  // Find page with linked Instagram Business account
  for (const page of pages.data) {
    const igRes = await fetch(
      `https://graph.facebook.com/v19.0/${page.id}?fields=instagram_business_account&access_token=${page.access_token}`
    );
    const igData = (await igRes.json()) as { instagram_business_account?: { id: string } };
    if (igData.instagram_business_account?.id) {
      return igData.instagram_business_account.id;
    }
  }

  throw new Error("No Instagram Business account linked to your Facebook Page. Go to your Facebook Page settings and link your Instagram account.");
}
