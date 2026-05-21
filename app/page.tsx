import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  CalendarDays,
  MessageSquareReply,
  Sparkles,
  Video,
  BarChart3,
  Clock,
  Check,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Clock,
    title: "Schedule Posts",
    description:
      "Plan and schedule across all platforms from one calendar. Post at the perfect time, every time.",
  },
  {
    icon: MessageSquareReply,
    title: "Auto-Reply",
    description:
      "Set up keyword-based auto-replies powered by AI. Never miss a comment or DM again.",
  },
  {
    icon: Sparkles,
    title: "AI Content",
    description:
      "Generate platform-optimized posts with Claude AI. One click for professional, engaging content.",
  },
  {
    icon: Video,
    title: "Video Studio",
    description:
      "Create short-form videos with AI scripts, voiceovers, and avatars. Publish directly to platforms.",
  },
  {
    icon: CalendarDays,
    title: "Calendar View",
    description:
      "See your entire content calendar at a glance. Drag and drop to reschedule posts.",
  },
  {
    icon: BarChart3,
    title: "Analytics",
    description:
      "Track engagement, reach, and growth across every connected platform in one dashboard.",
  },
];

const plans = [
  {
    name: "Free",
    price: "₹0",
    period: "/mo",
    features: [
      "10 scheduled posts/mo",
      "2 auto-reply rules",
      "3 connected accounts",
      "Basic analytics",
    ],
    cta: "Start Free",
    highlighted: false,
  },
  {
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
    cta: "Start Trial",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "₹999",
    period: "/mo",
    features: [
      "Unlimited posts",
      "Unlimited auto-replies",
      "30 videos/mo",
      "HeyGen avatars",
      "AI content generation",
      "Priority support",
    ],
    cta: "Start Trial",
    highlighted: true,
  },
  {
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
    cta: "Contact Sales",
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-full">
      {/* Nav */}
      <nav className="bg-[#0E0F11] border-b border-[#27272A]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-6 w-6 text-indigo-400" />
            <span className="font-heading font-medium text-white text-lg">
              Social Copilot
            </span>
          </div>
          <div className="flex items-center gap-6">
            <a
              href="#features"
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#pricing"
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              Pricing
            </a>
            <Link href="/login">
              <Button
                variant="ghost"
                className="text-sm text-zinc-300 hover:text-white"
              >
                Login
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-[#0E0F11] py-24">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h1 className="text-5xl font-heading font-medium text-white leading-tight">
            One dashboard.
            <br />
            Every platform. Every post.
          </h1>
          <p className="mt-6 text-lg text-zinc-400 max-w-2xl mx-auto">
            Schedule posts, auto-reply to comments, generate AI content, and
            create short videos — all from a single, beautiful dashboard.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link href="/login">
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-6 text-base rounded-md">
                Start free
              </Button>
            </Link>
            <a href="#features">
              <Button
                variant="outline"
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 px-8 py-6 text-base rounded-md"
              >
                See features
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-[#F7F6F3]">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-heading font-medium text-center mb-4">
            Everything you need to manage social media
          </h2>
          <p className="text-center text-muted-foreground mb-16 max-w-xl mx-auto">
            From scheduling to AI video generation, Social Copilot covers your
            entire social media workflow.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="bg-white border border-[#E4E4E7] rounded-md p-6"
              >
                <div className="h-10 w-10 rounded-md bg-indigo-50 flex items-center justify-center mb-4">
                  <feature.icon className="h-5 w-5 text-indigo-600" />
                </div>
                <h3 className="font-heading font-medium text-lg mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-heading font-medium text-center mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-center text-muted-foreground mb-16">
            Start free. Upgrade when you need more power.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`border rounded-md p-6 flex flex-col ${
                  plan.highlighted
                    ? "border-indigo-600 ring-1 ring-indigo-600"
                    : "border-[#E4E4E7]"
                }`}
              >
                {plan.highlighted && (
                  <span className="text-xs font-medium text-indigo-600 mb-3">
                    MOST POPULAR
                  </span>
                )}
                <h3 className="font-heading font-medium text-lg">
                  {plan.name}
                </h3>
                <div className="mt-3 mb-6">
                  <span className="text-3xl font-heading font-medium">
                    {plan.price}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {plan.period}
                  </span>
                </div>
                <ul className="space-y-3 flex-1 mb-6">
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
                <Link href="/login">
                  <Button
                    className={`w-full rounded-md ${
                      plan.highlighted
                        ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                        : ""
                    }`}
                    variant={plan.highlighted ? "default" : "outline"}
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0E0F11] py-12">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Zap className="h-5 w-5 text-indigo-400" />
            <span className="font-heading text-white">Social Copilot</span>
          </div>
          <p className="text-sm text-zinc-500">
            Built for creators and agencies who mean business.
          </p>
        </div>
      </footer>
    </div>
  );
}
