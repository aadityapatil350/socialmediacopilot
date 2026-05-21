import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { PostComposer } from "@/components/compose/PostComposer";
import type { Platform } from "@/app/generated/prisma";
import { PenLine } from "lucide-react";

export default async function ComposePage() {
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

  const connectedPlatforms: Platform[] = [
    ...new Set(dbUser.socialAccounts.map((a) => a.platform)),
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-indigo-50 flex items-center justify-center">
          <PenLine className="h-5 w-5 text-indigo-600" />
        </div>
        <div>
          <h1 className="text-xl font-heading font-semibold">Compose Post</h1>
          <p className="text-xs text-muted-foreground">
            Write, generate with AI, and publish across all your platforms
          </p>
        </div>
      </div>
      <PostComposer connectedPlatforms={connectedPlatforms} />
    </div>
  );
}
