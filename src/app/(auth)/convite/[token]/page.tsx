import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getInviteByToken } from "@/lib/supabase/invites";

import { AcceptInviteCard } from "./accept-invite-card";

function InviteMessage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  );
}

export default async function AcceptInvitePage({
  params,
}: {
  params: { token: string };
}) {
  const invite = await getInviteByToken(params.token);

  if (!invite) {
    return (
      <InviteMessage
        title="Convite não encontrado"
        description="Este link de convite não é válido."
      />
    );
  }

  if (invite.status === "accepted") {
    return (
      <InviteMessage
        title="Convite já utilizado"
        description="Este convite já foi aceito anteriormente. Faça login para acessar o workspace."
      />
    );
  }

  if (invite.status === "revoked") {
    return (
      <InviteMessage
        title="Convite revogado"
        description="Este convite não é mais válido. Peça ao administrador para enviar um novo."
      />
    );
  }

  if (invite.expired) {
    return (
      <InviteMessage
        title="Convite expirado"
        description="Este convite expirou. Peça ao administrador para enviar um novo."
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <AcceptInviteCard
      token={params.token}
      workspaceName={invite.workspaceName}
      role={invite.role}
      inviteEmail={invite.email}
      currentUserEmail={user?.email ?? null}
    />
  );
}
