"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mail, Trash2, UserPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  inviteMember,
  removeMember,
  revokeInvite,
  updateMemberRole,
} from "@/lib/supabase/invites";
import { getMemberLimit } from "@/types/workspace";
import type {
  UserRole,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspacePlan,
} from "@/types/workspace";

import { InviteMemberDialog } from "./invite-member-dialog";
import { RemoveMemberDialog } from "./remove-member-dialog";

const roleLabels: Record<UserRole, string> = { admin: "Admin", membro: "Membro" };

export function MembersSettings({
  workspaceId,
  workspacePlan,
  currentUserId,
  currentUserRole,
  members,
  invites,
}: {
  workspaceId: string;
  workspacePlan: WorkspacePlan;
  currentUserId: string;
  currentUserRole: UserRole;
  members: WorkspaceMember[];
  invites: WorkspaceInvite[];
}) {
  const router = useRouter();
  const isAdmin = currentUserRole === "admin";

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteError, setInviteError] = useState<string>();
  const [removingMember, setRemovingMember] = useState<WorkspaceMember | null>(
    null
  );
  const [actionError, setActionError] = useState<string>();

  const limit = getMemberLimit(workspacePlan);
  const seatsInUse = members.length + invites.length;
  const atLimit = limit !== null && seatsInUse >= limit;

  async function handleInvite(email: string, role: UserRole) {
    setInviteError(undefined);
    const result = await inviteMember(workspaceId, email, role);

    if (result.error) {
      setInviteError(result.error);
      return;
    }

    setInviteOpen(false);
    router.refresh();
  }

  async function handleRevoke(inviteId: string) {
    await revokeInvite(workspaceId, inviteId);
    router.refresh();
  }

  async function handleRoleChange(member: WorkspaceMember, role: UserRole) {
    setActionError(undefined);
    const result = await updateMemberRole(workspaceId, member.id, role);
    if (result.error) {
      setActionError(result.error);
      return;
    }
    router.refresh();
  }

  async function handleRemove(member: WorkspaceMember) {
    setRemovingMember(null);
    setActionError(undefined);
    const result = await removeMember(workspaceId, member.id);
    if (result.error) {
      setActionError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Colaboradores</CardTitle>
            <CardDescription>
              {limit === null
                ? `${seatsInUse} colaborador(es) — plano Pro (ilimitado).`
                : `${seatsInUse} de ${limit} colaborador(es) usados no plano Free.`}
            </CardDescription>
          </div>
          {isAdmin && (
            <Button
              onClick={() => {
                setInviteError(undefined);
                setInviteOpen(true);
              }}
              disabled={atLimit}
              title={
                atLimit
                  ? "Limite do plano Free atingido. Faça upgrade para o plano Pro."
                  : undefined
              }
            >
              <UserPlus />
              Convidar
            </Button>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {atLimit && isAdmin && (
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              O plano Free permite no máximo {limit} colaboradores. Faça
              upgrade para o plano Pro em Configurações → Plano para convidar
              mais gente.
            </p>
          )}

          {actionError && (
            <p className="text-sm text-destructive">{actionError}</p>
          )}

          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Papel</TableHead>
                  {isAdmin && <TableHead className="text-right">Ações</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => {
                  const isSelf = member.id === currentUserId;
                  return (
                    <TableRow key={member.id}>
                      <TableCell>
                        <span className="font-medium">{member.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {member.email}
                        </span>
                      </TableCell>
                      <TableCell>
                        {isAdmin ? (
                          <Select
                            value={member.role}
                            onChange={(event) =>
                              handleRoleChange(
                                member,
                                event.target.value as UserRole
                              )
                            }
                            className="w-32"
                          >
                            <option value="membro">Membro</option>
                            <option value="admin">Admin</option>
                          </Select>
                        ) : (
                          <Badge variant="secondary">
                            {roleLabels[member.role]}
                          </Badge>
                        )}
                      </TableCell>
                      {isAdmin && (
                        <TableCell>
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Remover colaborador"
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? "Você não pode remover a si mesmo."
                                  : undefined
                              }
                              onClick={() => setRemovingMember(member)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Convites pendentes</CardTitle>
            <CardDescription>
              Ainda não aceitos. Expiram 7 dias após o envio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {invites.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum convite pendente.
              </p>
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>E-mail</TableHead>
                      <TableHead>Papel</TableHead>
                      <TableHead>Enviado em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invites.map((invite) => (
                      <TableRow key={invite.id}>
                        <TableCell>
                          <span className="flex items-center gap-2 text-sm">
                            <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                            {invite.email}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {roleLabels[invite.role]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(invite.createdAt).toLocaleDateString(
                            "pt-BR"
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Revogar convite"
                              onClick={() => handleRevoke(invite.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onSubmit={handleInvite}
        error={inviteError}
      />

      <RemoveMemberDialog
        member={removingMember}
        onOpenChange={(open) => !open && setRemovingMember(null)}
        onConfirm={handleRemove}
      />
    </div>
  );
}
