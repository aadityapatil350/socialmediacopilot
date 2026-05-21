"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Check } from "lucide-react";
import { toast } from "sonner";
import type { Plan } from "@/app/generated/prisma";

interface PricingCardsProps {
  currentPlan: Plan;
}

const plans = [
  {
    id: "STARTER" as Plan,
    name: "Starter",
    price: "₹499",
    period: "/mo",
    features: [
      "100 scheduled posts/mo",
      "10 auto-reply rules",
      "5 videos/mo",
      "All platforms",
      "ElevenLabs voices",
      "D-ID avatars",
    ],
  },
  {
    id: "PRO" as Plan,
    name: "Pro",
    price: "₹999",
    period: "/mo",
    highlighted: true,
    features: [
      "Unlimited posts",
      "Unlimited auto-replies",
      "30 videos/mo",
      "HeyGen avatars",
      "AI content generation",
      "Priority support",
    ],
  },
  {
    id: "AGENCY" as Plan,
    name: "Agency",
    price: "₹2,499",
    period: "/mo",
    features: [
      "Everything in Pro",
      "Unlimited videos",
      "Voice cloning",
      "Custom AI avatars",
      "Team collaboration",
      "Dedicated support",
    ],
  },
];

export function PricingCards({ currentPlan }: PricingCardsProps) {
  const handleUpgrade = async (planId: Plan) => {
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });

      if (response.ok) {
        const data = await response.json();
        window.location.href = data.url;
      } else {
        toast.error("Failed to start checkout");
      }
    } catch {
      toast.error("Failed to start checkout");
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {plans.map((plan) => {
        const isCurrent = currentPlan === plan.id;
        const isDowngrade =
          ["PRO", "AGENCY"].includes(currentPlan) &&
          plan.id === "STARTER";

        return (
          <Card
            key={plan.id}
            className={`border rounded-md ${
              plan.highlighted
                ? "border-indigo-600 ring-1 ring-indigo-600"
                : "border-[#E4E4E7]"
            }`}
          >
            <CardContent className="p-6 flex flex-col">
              {plan.highlighted && (
                <span className="text-xs font-medium text-indigo-600 mb-2">
                  MOST POPULAR
                </span>
              )}
              <h3 className="font-heading font-medium text-lg">{plan.name}</h3>
              <div className="mt-2 mb-5">
                <span className="text-3xl font-heading font-medium">
                  {plan.price}
                </span>
                <span className="text-muted-foreground text-sm">
                  {plan.period}
                </span>
              </div>
              <ul className="space-y-2.5 flex-1 mb-6">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm"
                  >
                    <Check className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Button
                onClick={() => handleUpgrade(plan.id)}
                disabled={isCurrent}
                className={`w-full rounded-md ${
                  isCurrent
                    ? "bg-muted text-muted-foreground"
                    : plan.highlighted
                    ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                    : ""
                }`}
                variant={
                  isCurrent
                    ? "secondary"
                    : plan.highlighted
                    ? "default"
                    : "outline"
                }
              >
                {isCurrent ? "Current Plan" : isDowngrade ? "Downgrade" : "Upgrade"}
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
