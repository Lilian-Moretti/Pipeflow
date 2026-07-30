import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/supabase";
import { getLeadLimit, getMemberLimit } from "@/types/workspace";

export interface LimitCheck {
  allowed: boolean;
  limit: number | null;
  count: number;
}

export async function canAddLead(
  supabase: SupabaseClient<Database>,
  workspaceId: string
): Promise<LimitCheck> {
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const limit = workspace ? getLeadLimit(workspace.plan) : null;
  if (limit === null) return { allowed: true, limit: null, count: 0 };

  const { count } = await supabase
    .from("leads")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);

  return { allowed: (count ?? 0) < limit, limit, count: count ?? 0 };
}

// Colaboradores + convites pendentes contam pro limite — senão um admin
// poderia convidar mais gente do que o plano permite antes que qualquer
// convite seja aceito. Não usado em acceptInvite(): ali o convite sendo
// aceito já está contado como pendente, então a checagem correta nesse
// ponto é só contra o número de membros ativos (ver invites.ts).
export async function canAddMember(
  supabase: SupabaseClient<Database>,
  workspaceId: string
): Promise<LimitCheck> {
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("plan")
    .eq("id", workspaceId)
    .single();

  const limit = workspace ? getMemberLimit(workspace.plan) : null;
  if (limit === null) return { allowed: true, limit: null, count: 0 };

  const [membersRes, invitesRes] = await Promise.all([
    supabase
      .from("workspace_members")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId),
    supabase
      .from("workspace_invites")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "pending"),
  ]);

  const count = (membersRes.count ?? 0) + (invitesRes.count ?? 0);
  return { allowed: count < limit, limit, count };
}
