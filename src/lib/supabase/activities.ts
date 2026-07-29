"use server";

import { createClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/supabase/members";
import type { Activity, ActivityType } from "@/types/activity";
import type { ActionResult } from "@/lib/supabase/leads";

export async function getActivities(
  workspaceId: string,
  leadId: string
): Promise<Activity[]> {
  const supabase = await createClient();

  const [{ data }, members] = await Promise.all([
    supabase
      .from("activities")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false }),
    getWorkspaceMembers(workspaceId),
  ]);

  if (!data) return [];

  const membersById = new Map(members.map((member) => [member.id, member]));

  return data.map((row) => ({
    id: row.id,
    leadId: row.lead_id,
    type: row.type,
    description: row.description,
    authorName: row.author_id
      ? (membersById.get(row.author_id)?.name ?? "Usuário removido")
      : "—",
    createdAt: row.created_at,
  }));
}

export async function createActivity(
  workspaceId: string,
  leadId: string,
  values: { type: ActivityType; description: string }
): Promise<ActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { error } = await supabase.from("activities").insert({
    workspace_id: workspaceId,
    lead_id: leadId,
    type: values.type,
    description: values.description,
    author_id: user.id,
  });

  if (error) {
    return { error: "Não foi possível registrar a atividade. Tente novamente." };
  }

  return {};
}
