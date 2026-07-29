import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { UserRole, WorkspaceMember } from "@/types/workspace";

// Resolve nome/e-mail dos membros a partir de auth.users via Admin API,
// já que workspace_members só guarda user_id (não há tabela `profiles`).
export async function getWorkspaceMembers(
  workspaceId: string
): Promise<WorkspaceMember[]> {
  const supabase = await createClient();

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("user_id, role")
    .eq("workspace_id", workspaceId);

  if (!memberships || memberships.length === 0) return [];

  const admin = createAdminClient();

  const members = await Promise.all(
    memberships.map(async (membership) => {
      const { data } = await admin.auth.admin.getUserById(
        membership.user_id
      );
      const user = data?.user;
      const name =
        (user?.user_metadata?.name as string | undefined) ??
        user?.email ??
        "Usuário removido";

      const member: WorkspaceMember = {
        id: membership.user_id,
        name,
        email: user?.email ?? "",
        role: membership.role as UserRole,
      };
      return member;
    })
  );

  return members.sort((a, b) => a.name.localeCompare(b.name));
}
