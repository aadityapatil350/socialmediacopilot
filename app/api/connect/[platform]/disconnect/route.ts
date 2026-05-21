import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware/auth";
import type { Platform } from "@/app/generated/prisma";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const { platform } = await params;
  const platformUpper = platform.toUpperCase() as Platform;
  const appUrl = process.env.NEXTAUTH_URL!;

  try {
    await prisma.socialAccount.deleteMany({
      where: {
        userId: auth.user.id,
        platform: platformUpper,
      },
    });

    return NextResponse.redirect(
      `${appUrl}/dashboard/settings/connections?disconnected=${platform.toLowerCase()}`,
      { status: 303 }
    );
  } catch {
    return NextResponse.redirect(
      `${appUrl}/dashboard/settings/connections?error=disconnect_failed`,
      { status: 303 }
    );
  }
}
