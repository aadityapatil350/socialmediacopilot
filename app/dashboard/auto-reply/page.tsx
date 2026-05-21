"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Power, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AutoReplyForm } from "@/components/auto-reply/AutoReplyForm";
import { PLATFORM_COLORS } from "@/lib/constants";
import { toast } from "sonner";
import type { Platform, AutoReplyTrigger } from "@/app/generated/prisma";

interface AutoReplyRule {
  id: string;
  platform: Platform;
  triggerType: AutoReplyTrigger;
  keywords: string[];
  replyTemplate: string;
  useAI: boolean;
  isActive: boolean;
}

export default function AutoReplyPage() {
  const [rules, setRules] = useState<AutoReplyRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const fetchRules = useCallback(async () => {
    try {
      const response = await fetch("/api/auto-reply");
      if (response.ok) {
        const data = await response.json();
        setRules(data);
      }
    } catch {
      toast.error("Failed to load rules");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const toggleRule = async (id: string, isActive: boolean) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isActive } : r))
    );
    // In production: PATCH /api/auto-reply/:id
  };

  const deleteRule = async (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
    toast.success("Rule deleted");
    // In production: DELETE /api/auto-reply/:id
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-medium">Auto-Reply Rules</h1>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger className="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer">
            <Plus className="h-4 w-4" />
            New Rule
          </SheetTrigger>
          <SheetContent className="w-[420px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="font-heading text-base">
                New Auto-Reply Rule
              </SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <AutoReplyForm
                connectedPlatforms={[
                  "INSTAGRAM",
                  "YOUTUBE",
                  "TIKTOK",
                  "FACEBOOK",
                  "LINKEDIN",
                  "TWITTER",
                ]}
                onSaved={() => {
                  setSheetOpen(false);
                  fetchRules();
                }}
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : rules.length === 0 ? (
        <Card className="border-[#E4E4E7] rounded-md">
          <CardContent className="py-12 text-center">
            <Power className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              No auto-reply rules yet. Create one to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => (
            <Card key={rule.id} className="border-[#E4E4E7] rounded-md">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 mr-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="text-xs px-2 py-0.5 rounded"
                        style={{
                          backgroundColor: `${PLATFORM_COLORS[rule.platform]}15`,
                          color: PLATFORM_COLORS[rule.platform],
                        }}
                      >
                        {rule.platform.toLowerCase()}
                      </span>
                      <Badge variant="secondary" className="text-xs capitalize">
                        {rule.triggerType.toLowerCase().replace(/_/g, " ")}
                      </Badge>
                      {rule.useAI && (
                        <Badge className="text-xs bg-indigo-100 text-indigo-600 hover:bg-indigo-100">
                          AI
                        </Badge>
                      )}
                    </div>
                    {rule.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-2">
                        {rule.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="text-xs bg-muted px-1.5 py-0.5 rounded"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground truncate">
                      {rule.replyTemplate}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={rule.isActive}
                      onCheckedChange={(checked) =>
                        toggleRule(rule.id, checked)
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-red-500"
                      onClick={() => deleteRule(rule.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
