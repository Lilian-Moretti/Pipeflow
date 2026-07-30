export type WorkspacePlan = "free" | "pro";

export interface Workspace {
  id: string;
  slug: string;
  name: string;
  plan: WorkspacePlan;
}

export type UserRole = "admin" | "membro";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type InviteStatus = "pending" | "accepted" | "revoked";

export interface WorkspaceInvite {
  id: string;
  email: string;
  role: UserRole;
  token: string;
  status: InviteStatus;
  createdAt: string;
  expiresAt: string;
}

// Free: até 2 colaboradores. Pro: ilimitado (ver CLAUDE.md, seção "Planos").
export const WORKSPACE_MEMBER_LIMITS: Record<WorkspacePlan, number | null> = {
  free: 2,
  pro: null,
};

export function getMemberLimit(plan: WorkspacePlan): number | null {
  return WORKSPACE_MEMBER_LIMITS[plan];
}

// Free: até 50 leads. Pro: ilimitado (ver CLAUDE.md, seção "Planos").
export const WORKSPACE_LEAD_LIMITS: Record<WorkspacePlan, number | null> = {
  free: 50,
  pro: null,
};

export function getLeadLimit(plan: WorkspacePlan): number | null {
  return WORKSPACE_LEAD_LIMITS[plan];
}
