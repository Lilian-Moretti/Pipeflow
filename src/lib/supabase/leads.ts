"use server";

import { createClient } from "@/lib/supabase/server";
import { canAddLead } from "@/lib/limits";
import type { Database } from "@/types/supabase";
import type { Lead, LeadStatus } from "@/types/lead";

type LeadRow = Database["public"]["Tables"]["leads"]["Row"];

function toLead(row: LeadRow): Lead {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? "",
    company: row.company ?? "",
    jobTitle: row.job_title ?? "",
    status: row.status,
    ownerId: row.owner_id ?? "",
    createdAt: row.created_at,
  };
}

// PostgREST usa vírgula e parênteses como separadores no filtro `or()`;
// removemos esses caracteres do termo de busca para não quebrar a query.
function sanitizeSearchTerm(term: string) {
  return term.replace(/[,()%]/g, " ").trim();
}

export interface LeadFilters {
  search?: string;
  status?: LeadStatus | "todos";
  ownerId?: string | "todos";
}

export interface ActionResult {
  error?: string;
}

export async function getLeads(
  workspaceId: string,
  filters: LeadFilters = {}
): Promise<Lead[]> {
  const supabase = await createClient();

  let query = supabase
    .from("leads")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  const term = filters.search ? sanitizeSearchTerm(filters.search) : "";
  if (term) {
    query = query.or(`name.ilike.%${term}%,company.ilike.%${term}%`);
  }

  if (filters.status && filters.status !== "todos") {
    query = query.eq("status", filters.status);
  }

  if (filters.ownerId && filters.ownerId !== "todos") {
    query = query.eq("owner_id", filters.ownerId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map(toLead);
}

export async function getLead(
  workspaceId: string,
  leadId: string
): Promise<Lead | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("id", leadId)
    .maybeSingle();

  if (error || !data) return null;
  return toLead(data);
}

export interface LeadInput {
  name: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  status: LeadStatus;
  ownerId: string;
}

export async function createLead(
  workspaceId: string,
  values: LeadInput
): Promise<ActionResult> {
  const supabase = await createClient();

  const { allowed, limit } = await canAddLead(supabase, workspaceId);
  if (!allowed) {
    return {
      error: `O plano Free permite no máximo ${limit} leads. Faça upgrade para o plano Pro para cadastrar mais.`,
    };
  }

  const { error } = await supabase.from("leads").insert({
    workspace_id: workspaceId,
    name: values.name,
    email: values.email,
    phone: values.phone || null,
    company: values.company || null,
    job_title: values.jobTitle || null,
    status: values.status,
    owner_id: values.ownerId || null,
  });

  if (error) {
    return { error: "Não foi possível salvar o lead. Tente novamente." };
  }

  return {};
}

export async function updateLead(
  workspaceId: string,
  leadId: string,
  values: LeadInput
): Promise<ActionResult> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("leads")
    .update({
      name: values.name,
      email: values.email,
      phone: values.phone || null,
      company: values.company || null,
      job_title: values.jobTitle || null,
      status: values.status,
      owner_id: values.ownerId || null,
    })
    .eq("workspace_id", workspaceId)
    .eq("id", leadId);

  if (error) {
    return { error: "Não foi possível atualizar o lead. Tente novamente." };
  }

  return {};
}

export async function deleteLead(
  workspaceId: string,
  leadId: string
): Promise<ActionResult> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("leads")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("id", leadId);

  if (error) {
    return { error: "Não foi possível excluir o lead. Tente novamente." };
  }

  return {};
}
