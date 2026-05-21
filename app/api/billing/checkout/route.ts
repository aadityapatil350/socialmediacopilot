import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { stripe } from "@/lib/stripe";
import { requireAuth } from "@/lib/middleware/auth";
import { PLAN_LIMITS } from "@/lib/constants";
import type { Plan } from "@/app/generated/prisma";

const checkoutSchema = z.object({
  plan: z.enum(["STARTER", "PRO", "AGENCY"]),
});

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const { plan } = checkoutSchema.parse(body);

    const priceId = PLAN_LIMITS[plan as Plan].priceId;
    if (!priceId) {
      return NextResponse.json(
        { error: "Invalid plan" },
        { status: 400 }
      );
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.NEXTAUTH_URL}/dashboard/billing?success=true`,
      cancel_url: `${process.env.NEXTAUTH_URL}/dashboard/billing?canceled=true`,
      customer_email: auth.user.email,
      metadata: { userId: auth.user.id },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
