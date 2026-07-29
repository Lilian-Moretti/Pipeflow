"use server";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/supabase";
import type { Deal, DealStage } from "@/types/deal";
import type { ActionResult } from "@/lib/supabase/leads";

type DealRow = Database["public"]["Tables"]["deals"]["Row"];

function toDeal(row: DealRow): Deal {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    title: row.title,
    value: Number(row.value),
    leadId: row.lead_id ?? "",
    ownerId: row.owner_id ?? "",
    dueDate: row.due_date ?? "",
    stage: row.stage,
    createdAt: row.created_at,
  };
}

export async function getDeals(workspaceId: string): Promise<Deal[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("deals")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(toDeal);
}

export interface DealInput {
  title: string;
  value: number;
  leadId: string;
  ownerId: string;
  dueDate: string;
  stage: DealStage;
}

export async function createDeal(
  workspaceId: string,
  values: DealInput
): Promise<ActionResult> {
  const supabase = await createClient();

  const { error } = await supabase.from("deals").insert({
    workspace_id: workspaceId,
    title: values.title,
    value: values.value,
    lead_id: values.leadId || null,
    owner_id: values.ownerId || null,
    due_date: values.dueDate || null,
    stage: values.stage,
  });

  if (error) {
    return { error: "Não foi possível salvar o negócio. Tente novamente." };
  }

  return {};
}

export async function updateDeal(
  workspaceId: string,
  dealId: string,
  values: DealInput
): Promise<ActionResult> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("deals")
    .update({
      title: values.title,
      value: values.value,
      lead_id: values.leadId || null,
      owner_id: values.ownerId || null,
      due_date: values.dueDate || null,
      stage: values.stage,
    })
    .eq("workspace_id", workspaceId)
    .eq("id", dealId);

  if (error) {
    return { error: "Não foi possível atualizar o negócio. Tente novamente." };
  }

  return {};
}

export async function updateDealStage(
  workspaceId: string,
  dealId: string,
  stage: DealStage
): Promise<ActionResult> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("deals")
    .update({ stage })
    .eq("workspace_id", workspaceId)
    .eq("id", dealId);

  if (error) {
    return { error: "Não foi possível mover o negócio. Tente novamente." };
  }

  return {};
}

export async function deleteDeal(
  workspaceId: string,
  dealId: string
): Promise<ActionResult> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("deals")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("id", dealId);

  if (error) {
    return { error: "Não foi possível excluir o negócio. Tente novamente." };
  }

  return {};
}
