import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { commentBotQueue } from "@/lib/bullmq/queues";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform } = await params;

  try {
    const body = await request.json();

    // Queue comment for processing
    await commentBotQueue.add(
      "process-comment",
      {
        platform: platform.toUpperCase(),
        payload: body,
      },
      {
        removeOnComplete: true,
        removeOnFail: false,
      }
    );

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
