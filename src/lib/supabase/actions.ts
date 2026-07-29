"use server";

import { headers } from "next/headers";

import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/validation/auth";

async function getOrigin() {
  const headerList = await headers();
  const host = headerList.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export interface ActionResult {
  error?: string;
}

export async function signIn(
  email: string,
  password: string
): Promise<ActionResult> {
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: "E-mail ou senha inválidos." };
  }

  return {};
}

export interface SignUpResult extends ActionResult {
  requiresEmailConfirmation?: boolean;
}

export async function signUp(
  name: string,
  email: string,
  password: string,
  inviteToken?: string
): Promise<SignUpResult> {
  const supabase = await createClient();

  const callbackUrl = new URL("/auth/callback", await getOrigin());
  if (inviteToken) callbackUrl.searchParams.set("convite", inviteToken);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
      emailRedirectTo: callbackUrl.toString(),
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { error: "Este e-mail já está cadastrado." };
    }
    return { error: "Não foi possível criar a conta. Tente novamente." };
  }

  return { requiresEmailConfirmation: !data.session };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export interface CreateWorkspaceResult extends ActionResult {
  slug?: string;
}

export async function createWorkspace(
  name: string
): Promise<CreateWorkspaceResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const baseSlug = slugify(name);
  const slug = baseSlug || `workspace-${Date.now()}`;

  // Sem .select() de propósito: RETURNING exige a policy de SELECT, que só
  // passa depois que o trigger on_workspace_created cria a membership do
  // usuário — ver comentário na migration 20260728120000_schema.sql.
  const { error } = await supabase.from("workspaces").insert({
    name,
    slug,
    created_by: user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Já existe um workspace com esse nome. Tente outro." };
    }
    return { error: "Não foi possível criar o workspace. Tente novamente." };
  }

  return { slug };
}

export async function getUserWorkspace(): Promise<{ slug: string } | null> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("workspace_members")
    .select("workspaces(slug)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  const workspace = data?.workspaces as { slug: string } | null | undefined;
  return workspace ? { slug: workspace.slug } : null;
}
