"use server";

import { headers } from "next/headers";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendInviteEmail } from "@/lib/resend/invite-email";
import { getMemberLimit } from "@/types/workspace";
import type { UserRole, WorkspaceInvite, WorkspacePlan } from "@/types/workspace";
import type { ActionResult } from "@/lib/supabase/actions";

async function getOrigin() {
  const headerList = await headers();
  const host = headerList.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

async function requireAdmin(workspaceId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, error: "Sessão expirada. Faça login novamente." };
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership?.role !== "admin") {
    return {
      supabase,
      user,
      error: "Apenas administradores podem gerenciar colaboradores.",
    };
  }

  return { supabase, user, error: undefined };
}

async function countActiveMembers(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string
) {
  const { count } = await supabase
    .from("workspace_members")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);
  return count ?? 0;
}

// Colaboradores + convites pendentes contam para o limite do plano Free,
// senão um admin poderia convidar mais gente do que o plano permite antes
// que qualquer convite seja aceito.
async function countSeatsInUse(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string
) {
  const [members, pendingInvites] = await Promise.all([
    countActiveMembers(supabase, workspaceId),
    supabase
      .from("workspace_invites")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "pending"),
  ]);

  return members + (pendingInvites.count ?? 0);
}

export async function getPendingInvites(
  workspaceId: string
): Promise<WorkspaceInvite[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("workspace_invites")
    .select("id, email, role, token, status, created_at, expires_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return (data ?? []).map((invite) => ({
    id: invite.id,
    email: invite.email,
    role: invite.role,
    token: invite.token,
    status: invite.status,
    createdAt: invite.created_at,
    expiresAt: invite.expires_at,
  }));
}

export async function inviteMember(
  workspaceId: string,
  email: string,
  role: UserRole
): Promise<ActionResult> {
  const { supabase, user, error } = await requireAdmin(workspaceId);
  if (error || !user) return { error };

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("name, slug, plan")
    .eq("id", workspaceId)
    .single();

  if (!workspace) return { error: "Workspace não encontrado." };

  const limit = getMemberLimit(workspace.plan);
  if (limit !== null) {
    const seatsInUse = await countSeatsInUse(supabase, workspaceId);
    if (seatsInUse >= limit) {
      return {
        error: `O plano Free permite no máximo ${limit} colaboradores. Faça upgrade para o plano Pro para convidar mais gente.`,
      };
    }
  }

  const { error: insertError } = await supabase
    .from("workspace_invites")
    .insert({
      workspace_id: workspaceId,
      email: email.toLowerCase().trim(),
      role,
      invited_by: user.id,
    });

  if (insertError) {
    if (insertError.code === "23505") {
      return { error: "Já existe um convite pendente para este e-mail." };
    }
    return { error: "Não foi possível criar o convite. Tente novamente." };
  }

  const { data: invite } = await supabase
    .from("workspace_invites")
    .select("token")
    .eq("workspace_id", workspaceId)
    .eq("email", email.toLowerCase().trim())
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (invite) {
    const inviterName =
      (user.user_metadata?.name as string | undefined) ?? user.email ?? "Um colega";
    const acceptUrl = `${await getOrigin()}/convite/${invite.token}`;

    try {
      await sendInviteEmail({
        to: email,
        workspaceName: workspace.name,
        inviterName,
        role,
        acceptUrl,
      });
    } catch {
      return {
        error:
          "Convite criado, mas não foi possível enviar o e-mail. Tente reenviar mais tarde.",
      };
    }
  }

  return {};
}

export async function revokeInvite(
  workspaceId: string,
  inviteId: string
): Promise<ActionResult> {
  const { supabase, error } = await requireAdmin(workspaceId);
  if (error) return { error };

  const { error: updateError } = await supabase
    .from("workspace_invites")
    .update({ status: "revoked" })
    .eq("id", inviteId)
    .eq("workspace_id", workspaceId);

  if (updateError) {
    return { error: "Não foi possível revogar o convite." };
  }

  return {};
}

export interface InvitePreview {
  workspaceName: string;
  workspaceSlug: string;
  email: string;
  role: UserRole;
  status: "pending" | "accepted" | "revoked";
  expired: boolean;
  plan: WorkspacePlan;
}

export async function getInviteByToken(
  token: string
): Promise<InvitePreview | null> {
  const admin = createAdminClient();

  const { data: invite, error } = await admin
    .from("workspace_invites")
    .select("email, role, status, expires_at, workspaces(name, slug, plan)")
    .eq("token", token)
    .maybeSingle();

  if (error) {
    throw new Error(`Falha ao buscar convite: ${error.message}`);
  }

  if (!invite || !invite.workspaces) return null;

  return {
    workspaceName: invite.workspaces.name,
    workspaceSlug: invite.workspaces.slug,
    email: invite.email,
    role: invite.role,
    status: invite.status,
    expired: new Date(invite.expires_at).getTime() < Date.now(),
    plan: invite.workspaces.plan,
  };
}

export interface AcceptInviteResult extends ActionResult {
  workspaceSlug?: string;
}

export async function acceptInvite(token: string): Promise<AcceptInviteResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Faça login para aceitar o convite." };
  }

  const admin = createAdminClient();

  const { data: invite, error: inviteError } = await admin
    .from("workspace_invites")
    .select("id, workspace_id, email, role, status, expires_at, workspaces(slug, plan)")
    .eq("token", token)
    .maybeSingle();

  if (inviteError) {
    return { error: "Não foi possível verificar o convite. Tente novamente." };
  }

  if (!invite || !invite.workspaces) {
    return { error: "Convite inválido." };
  }

  if (invite.status !== "pending") {
    return { error: "Este convite já foi utilizado ou revogado." };
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return { error: "Este convite expirou. Peça um novo convite ao administrador." };
  }

  if (invite.email.toLowerCase() !== (user.email ?? "").toLowerCase()) {
    return {
      error: `Este convite foi enviado para ${invite.email}. Entre com essa conta para aceitá-lo.`,
    };
  }

  const limit = getMemberLimit(invite.workspaces.plan);
  if (limit !== null) {
    const { count } = await admin
      .from("workspace_members")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", invite.workspace_id);

    if ((count ?? 0) >= limit) {
      return {
        error: `O plano Free deste workspace atingiu o limite de ${limit} colaboradores. Peça ao administrador para fazer upgrade antes de aceitar.`,
      };
    }
  }

  const { error: memberError } = await admin.from("workspace_members").insert({
    workspace_id: invite.workspace_id,
    user_id: user.id,
    role: invite.role,
  });

  if (memberError) {
    if (memberError.code === "23505") {
      // Já era membro (ex.: aceitou em outra aba); apenas conclui o convite.
    } else {
      return { error: "Não foi possível vincular você ao workspace." };
    }
  }

  await admin
    .from("workspace_invites")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invite.id);

  return { workspaceSlug: invite.workspaces.slug };
}

export async function updateMemberRole(
  workspaceId: string,
  memberUserId: string,
  role: UserRole
): Promise<ActionResult> {
  const { supabase, error } = await requireAdmin(workspaceId);
  if (error) return { error };

  if (role === "membro") {
    const { data: admins } = await supabase
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", workspaceId)
      .eq("role", "admin");

    const isLastAdmin =
      (admins ?? []).length <= 1 &&
      (admins ?? []).some((admin) => admin.user_id === memberUserId);

    if (isLastAdmin) {
      return { error: "O workspace precisa ter ao menos um administrador." };
    }
  }

  const { error: updateError } = await supabase
    .from("workspace_members")
    .update({ role })
    .eq("workspace_id", workspaceId)
    .eq("user_id", memberUserId);

  if (updateError) {
    return { error: "Não foi possível atualizar o papel do colaborador." };
  }

  return {};
}

export async function removeMember(
  workspaceId: string,
  memberUserId: string
): Promise<ActionResult> {
  const { supabase, error } = await requireAdmin(workspaceId);
  if (error) return { error };

  const { data: admins } = await supabase
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", workspaceId)
    .eq("role", "admin");

  const isLastAdmin =
    (admins ?? []).length <= 1 &&
    (admins ?? []).some((admin) => admin.user_id === memberUserId);

  if (isLastAdmin) {
    return { error: "O workspace precisa ter ao menos um administrador." };
  }

  const { error: deleteError } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("user_id", memberUserId);

  if (deleteError) {
    return { error: "Não foi possível remover o colaborador." };
  }

  return {};
}
