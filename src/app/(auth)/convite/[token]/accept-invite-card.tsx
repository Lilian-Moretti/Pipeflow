"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signOut } from "@/lib/supabase/actions";
import { acceptInvite } from "@/lib/supabase/invites";
import type { UserRole } from "@/types/workspace";

const roleLabels: Record<UserRole, string> = { admin: "Admin", membro: "Membro" };

export function AcceptInviteCard({
  token,
  workspaceName,
  role,
  inviteEmail,
  currentUserEmail,
}: {
  token: string;
  workspaceName: string;
  role: UserRole;
  inviteEmail: string;
  currentUserEmail: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);

  const emailMatches =
    currentUserEmail?.toLowerCase() === inviteEmail.toLowerCase();

  async function handleAccept() {
    setError(undefined);
    setIsLoading(true);
    const result = await acceptInvite(token);

    if (result.error || !result.workspaceSlug) {
      setError(result.error ?? "Não foi possível aceitar o convite.");
      setIsLoading(false);
      return;
    }

    router.push(`/${result.workspaceSlug}/dashboard`);
    router.refresh();
  }

  async function handleSwitchAccount() {
    setIsLoading(true);
    await signOut();
    router.push(`/login?convite=${token}`);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Convite para {workspaceName}</CardTitle>
        <CardDescription>
          Você foi convidado como <strong>{roleLabels[role]}</strong> para o
          workspace <strong>{workspaceName}</strong>, com o e-mail{" "}
          <strong>{inviteEmail}</strong>.
        </CardDescription>
      </CardHeader>

      {currentUserEmail === null && (
        <CardFooter className="flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link href={`/cadastro?convite=${token}`}>Criar conta e aceitar</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={`/login?convite=${token}`}>Já tenho conta</Link>
          </Button>
        </CardFooter>
      )}

      {currentUserEmail !== null && !emailMatches && (
        <CardFooter className="flex flex-col gap-3">
          <p className="text-sm text-destructive">
            Você está logado como {currentUserEmail}, mas este convite é para{" "}
            {inviteEmail}.
          </p>
          <Button
            className="w-full"
            onClick={handleSwitchAccount}
            disabled={isLoading}
          >
            {isLoading && <Loader2 className="animate-spin" />}
            Sair e entrar com outra conta
          </Button>
        </CardFooter>
      )}

      {currentUserEmail !== null && emailMatches && (
        <CardFooter className="flex flex-col gap-3">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={handleAccept} disabled={isLoading}>
            {isLoading && <Loader2 className="animate-spin" />}
            Aceitar convite
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
