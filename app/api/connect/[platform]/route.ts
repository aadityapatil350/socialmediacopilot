import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getOAuthConfig } from "@/lib/platforms";
import { requireAuth } from "@/lib/middleware/auth";
import type { Platform } from "@/app/generated/prisma";
import { randomBytes, createHash } from "crypto";

const VALID_PLATFORMS: Platform[] = [
  "INSTAGRAM",
  "YOUTUBE",
  "TIKTOK",
  "FACEBOOK",
  "LINKEDIN",
  "TWITTER",
  "PINTEREST",
  "DISCORD",
  "SLACK",
];

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const { platform } = await params;
  const platformUpper = platform.toUpperCase() as Platform;

  if (!VALID_PLATFORMS.includes(platformUpper)) {
    return NextResponse.json(
      { error: "Invalid platform" },
      { status: 400 }
    );
  }

  try {
    const config = getOAuthConfig(platformUpper);

    const state = Buffer.from(
      JSON.stringify({ userId: auth.user.id, platform: platformUpper })
    ).toString("base64url");

    const authUrl = new URL(config.authUrl);
    authUrl.searchParams.set("client_id", config.clientId);
    authUrl.searchParams.set("redirect_uri", config.callbackUrl);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", config.scopes.join(" "));
    authUrl.searchParams.set("state", state);

    // Force Facebook to re-ask for permissions
    if (platformUpper === "INSTAGRAM" || platformUpper === "FACEBOOK") {
      authUrl.searchParams.set("auth_type", "rerequest");
    }

    console.log(`[${platformUpper}] auth URL:`, authUrl.toString());

    const response = NextResponse.redirect(authUrl.toString());

    // Twitter requires real PKCE (S256)
    if (platformUpper === "TWITTER") {
      const verifier = randomBytes(32).toString("base64url");
      const challenge = createHash("sha256")
        .update(verifier)
        .digest("base64url");

      authUrl.searchParams.set("code_challenge", challenge);
      authUrl.searchParams.set("code_challenge_method", "S256");

      // Store verifier in a short-lived cookie for the callback
      const redirectResponse = NextResponse.redirect(authUrl.toString());
      redirectResponse.cookies.set("twitter_pkce_verifier", verifier, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 600, // 10 minutes
        path: "/",
      });
      return redirectResponse;
    }

    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to initiate OAuth" },
      { status: 500 }
    );
  }
}
