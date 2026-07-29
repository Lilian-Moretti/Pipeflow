"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createCheckoutSession } from "@/lib/supabase/billing";
import type { UserRole, WorkspacePlan } from "@/types/workspace";

const planLabels: Record<WorkspacePlan, string> = { free: "Free", pro: "Pro" };

export function PlanSettings({
  workspaceId,
  plan,
  currentUserRole,
}: {
  workspaceId: string;
  plan: WorkspacePlan;
  currentUserRole: UserRole;
}) {
  const isAdmin = currentUserRole === "admin";
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubscribe() {
    setError(undefined);
    setIsLoading(true);
    const result = await createCheckoutSession(workspaceId);
    // Em caso de sucesso, createCheckoutSession() já redireciona para o
    // Stripe Checkout — só chegamos aqui se algo deu errado.
    if (result?.error) {
      setError(result.error);
      setIsLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>Plano</CardTitle>
          <CardDescription>
            {plan === "pro"
              ? "Este workspace está no plano Pro, com colaboradores e leads ilimitados."
              : "Este workspace está no plano Free (até 2 colaboradores, 50 leads)."}
          </CardDescription>
        </div>
        <Badge variant={plan === "pro" ? "default" : "secondary"}>
          {planLabels[plan]}
        </Badge>
      </CardHeader>
      {plan === "free" && isAdmin && (
        <CardContent className="flex flex-col gap-3">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button
            onClick={handleSubscribe}
            disabled={isLoading}
            className="w-fit"
          >
            {isLoading && <Loader2 className="animate-spin" />}
            Assinar Pro
          </Button>
        </CardContent>
      )}
    </Card>
  );
}
