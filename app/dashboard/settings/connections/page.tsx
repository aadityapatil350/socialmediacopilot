import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PLATFORM_COLORS } from "@/lib/constants";
import { Link2, ExternalLink, Trash2 } from "lucide-react";
import type { Platform } from "@/app/generated/prisma";

const ALL_PLATFORMS: {
  id: Platform;
  name: string;
  description: string;
}[] = [
  {
    id: "INSTAGRAM",
    name: "Instagram",
    description: "Posts, Reels, and Stories",
  },
  {
    id: "YOUTUBE",
    name: "YouTube",
    description: "Videos and Shorts",
  },
  { id: "TIKTOK", name: "TikTok", description: "Short-form videos" },
  {
    id: "FACEBOOK",
    name: "Facebook",
    description: "Page posts and photos",
  },
  {
    id: "LINKEDIN",
    name: "LinkedIn",
    description: "Professional posts",
  },
  {
    id: "TWITTER",
    name: "Twitter / X",
    description: "Tweets and threads",
  },
  {
    id: "PINTEREST",
    name: "Pinterest",
    description: "Pins and boards",
  },
  {
    id: "DISCORD",
    name: "Discord",
    description: "Channel messages",
  },
  {
    id: "SLACK",
    name: "Slack",
    description: "Workspace messages",
  },
];

export default async function ConnectionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email! },
    include: { socialAccounts: true },
  });

  if (!dbUser) redirect("/login");

  const connectedPlatforms = new Map(
    dbUser.socialAccounts.map((a) => [a.platform, a])
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-heading font-medium">
        Connected Platforms
      </h1>
      <p className="text-sm text-muted-foreground">
        Connect your social media accounts to schedule posts and manage comments.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ALL_PLATFORMS.map((platform) => {
          const connected = connectedPlatforms.get(platform.id);

          return (
            <Card
              key={platform.id}
              className="border-[#E4E4E7] rounded-md"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-8 w-8 rounded-md flex items-center justify-center"
                      style={{
                        backgroundColor: `${PLATFORM_COLORS[platform.id]}15`,
                      }}
                    >
                      <Link2
                        className="h-4 w-4"
                        style={{ color: PLATFORM_COLORS[platform.id] }}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{platform.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {platform.description}
                      </p>
                    </div>
                  </div>
                  {connected && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] bg-green-100 text-green-700"
                    >
                      Connected
                    </Badge>
                  )}
                </div>

                {connected ? (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {connected.accountName}
                    </span>
                    <form
                      action={`/api/connect/${platform.id.toLowerCase()}/disconnect`}
                      method="POST"
                    >
                      <Button
                        type="submit"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-red-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Disconnect
                      </Button>
                    </form>
                  </div>
                ) : (
                  <a href={`/api/connect/${platform.id.toLowerCase()}`}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full rounded-md text-xs"
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Connect {platform.name}
                    </Button>
                  </a>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
