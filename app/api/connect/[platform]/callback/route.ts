import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOAuthConfig } from "@/lib/platforms";
import { encrypt } from "@/lib/encryption";
import type { Platform } from "@/app/generated/prisma";

async function getTwitterAccountInfo(
  accessToken: string
): Promise<{ accountId: string; accountName: string }> {
  const res = await fetch(
    "https://api.twitter.com/2/users/me?user.fields=username,name",
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error("Failed to fetch Twitter user info");
  const data = (await res.json()) as {
    data: { id: string; username: string; name: string };
  };
  return {
    accountId: data.data.id,
    accountName: `@${data.data.username}`,
  };
}

async function getInstagramAccountInfo(
  facebookToken: string
): Promise<{ accountId: string; accountName: string; longLivedToken: string; expiresIn: number }> {
  // This is a Facebook User token (Path B: Facebook Login)
  // Get the user's Facebook profile
  const res = await fetch(
    `https://graph.facebook.com/v19.0/me?fields=id,name&access_token=${facebookToken}`
  );
  const data = (await res.json()) as { id?: string; name?: string; error?: { message: string } };
  if (!data.id) throw new Error(data.error?.message ?? "Failed to fetch Facebook user info");

  return {
    accountId: data.id,
    accountName: data.name ?? "Instagram Account",
    longLivedToken: facebookToken,
    expiresIn: 5183944, // ~60 days
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform } = await params;
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  // Always use configured app URL — request.url origin is localhost when behind ngrok
  const appUrl = process.env.NEXTAUTH_URL!;

  if (!code || !state) {
    return NextResponse.redirect(
      `${appUrl}/dashboard/settings/connections?error=missing_params`
    );
  }

  try {
    const stateData = JSON.parse(
      Buffer.from(state, "base64url").toString()
    ) as { userId: string; platform: Platform };

    const platformUpper = platform.toUpperCase() as Platform;
    const config = getOAuthConfig(platformUpper);

    // Build token exchange body — Twitter uses PKCE (code_verifier), others use client_secret
    let tokenBody: URLSearchParams;
    let tokenHeaders: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
    };

    if (platformUpper === "TWITTER") {
      const verifier = request.cookies.get("twitter_pkce_verifier")?.value;
      if (!verifier) {
        return NextResponse.redirect(
          `${appUrl}/dashboard/settings/connections?error=pkce_missing`
        );
      }
      tokenBody = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: config.callbackUrl,
        code_verifier: verifier,
      });
      // Twitter confidential client uses Basic Auth
      const credentials = Buffer.from(
        `${config.clientId}:${config.clientSecret}`
      ).toString("base64");
      tokenHeaders["Authorization"] = `Basic ${credentials}`;
    } else {
      tokenBody = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: config.callbackUrl,
        client_id: config.clientId,
        client_secret: config.clientSecret,
      });
    }

    const tokenResponse = await fetch(config.tokenUrl, {
      method: "POST",
      headers: tokenHeaders,
      body: tokenBody,
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      console.error(`[${platformUpper}] token exchange failed:`, errText);
      return NextResponse.redirect(
        `${appUrl}/dashboard/settings/connections?error=token_exchange_failed`
      );
    }

    const tokenData = (await tokenResponse.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };
    console.log(`[${platformUpper}] token response:`, JSON.stringify({ ...tokenData, access_token: tokenData.access_token?.slice(0, 20) + "..." }));

    // Fetch real account info
    let accountName: string;
    let accountId: string;

    let finalAccessToken = tokenData.access_token;
    let finalExpiresIn = tokenData.expires_in;

    if (platformUpper === "TWITTER") {
      const info = await getTwitterAccountInfo(tokenData.access_token);
      accountName = info.accountName;
      accountId = info.accountId;
    } else if (platformUpper === "INSTAGRAM") {
      const info = await getInstagramAccountInfo(tokenData.access_token);
      accountName = info.accountName;
      accountId = info.accountId;
      finalAccessToken = info.longLivedToken;
      finalExpiresIn = info.expiresIn;
    } else {
      accountName = `${platformUpper.toLowerCase()}_account`;
      accountId = `${platformUpper.toLowerCase()}_${Date.now()}`;
    }

    // Upsert — allow reconnecting the same account
    await prisma.socialAccount.upsert({
      where: {
        userId_platform: {
          userId: stateData.userId,
          platform: platformUpper,
        },
      },
      update: {
        accessToken: encrypt(finalAccessToken),
        refreshToken: tokenData.refresh_token
          ? encrypt(tokenData.refresh_token)
          : null,
        expiresAt: finalExpiresIn
          ? new Date(Date.now() + finalExpiresIn * 1000)
          : null,
        accountName,
        accountId,
      },
      create: {
        userId: stateData.userId,
        platform: platformUpper,
        accessToken: encrypt(finalAccessToken),
        refreshToken: tokenData.refresh_token
          ? encrypt(tokenData.refresh_token)
          : null,
        expiresAt: finalExpiresIn
          ? new Date(Date.now() + finalExpiresIn * 1000)
          : null,
        accountName,
        accountId,
      },
    });

    const successResponse = NextResponse.redirect(
      `${appUrl}/dashboard/settings/connections?connected=${platformUpper.toLowerCase()}`
    );
    // Clear the PKCE cookie
    successResponse.cookies.delete("twitter_pkce_verifier");
    return successResponse;
  } catch (err) {
    console.error("[OAuth callback] error:", err);
    return NextResponse.redirect(
      `${appUrl}/dashboard/settings/connections?error=connection_failed`
    );
  }
}
