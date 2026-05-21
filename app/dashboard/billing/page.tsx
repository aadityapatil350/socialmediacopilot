import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PricingCards } from "@/components/billing/PricingCards";
import { PLAN_LIMITS, PLAN_PRICES } from "@/lib/constants";
import { ExternalLink } from "lucide-react";

export default async function BillingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email! },
    include: {
      posts: {
        where: {
          createdAt: { gte: new Date(new Date().setDate(1)) },
          status: { in: ["SCHEDULED", "PUBLISHED"] },
        },
      },
      autoReplies: { where: { isActive: true } },
      videoSeries: {
        include: {
          episodes: {
            where: {
              createdAt: { gte: new Date(new Date().setDate(1)) },
            },
          },
        },
      },
    },
  });

  if (!dbUser) redirect("/login");

  const limits = PLAN_LIMITS[dbUser.plan];
  const planInfo = PLAN_PRICES[dbUser.plan];

  const postCount = dbUser.posts.length;
  const autoReplyCount = dbUser.autoReplies.length;
  const videoCount = dbUser.videoSeries.reduce(
    (sum, s) => sum + s.episodes.length,
    0
  );

  const usageMeters = [
    {
      label: "Posts this month",
      current: postCount,
      limit: limits.posts,
    },
    {
      label: "Active auto-replies",
      current: autoReplyCount,
      limit: limits.autoReplies,
    },
    {
      label: "Videos this month",
      current: videoCount,
      limit: limits.videos,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-heading font-medium">Billing</h1>

      {/* Current plan */}
      <Card className="border-[#E4E4E7] rounded-md">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-heading font-medium">
              Current Plan
            </CardTitle>
            {dbUser.stripeCustomerId && (
              <a
                href={`https://billing.stripe.com/p/login/test`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-md text-xs"
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Manage subscription
                </Button>
              </a>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 mb-6">
            <Badge className="text-sm bg-indigo-100 text-indigo-600 hover:bg-indigo-100">
              {planInfo.name}
            </Badge>
            <span className="text-lg font-heading font-medium">
              {planInfo.price}
            </span>
          </div>

          <div className="space-y-4">
            {usageMeters.map((meter) => {
              const percentage =
                meter.limit === -1
                  ? 0
                  : Math.min(100, (meter.current / meter.limit) * 100);
              const isUnlimited = meter.limit === -1;

              return (
                <div key={meter.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span>{meter.label}</span>
                    <span className="text-muted-foreground">
                      {meter.current}
                      {isUnlimited ? " / unlimited" : ` / ${meter.limit}`}
                    </span>
                  </div>
                  {!isUnlimited && (
                    <Progress
                      value={percentage}
                      className="h-2"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upgrade */}
      {dbUser.plan !== "AGENCY" && (
        <>
          <h2 className="text-lg font-heading font-medium">Upgrade Plan</h2>
          <PricingCards currentPlan={dbUser.plan} />
        </>
      )}
    </div>
  );
}
