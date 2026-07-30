"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createLead, deleteLead, updateLead } from "@/lib/supabase/leads";
import type { LimitCheck } from "@/lib/limits";
import type { WorkspaceMember } from "@/types/workspace";
import type { Lead } from "@/types/lead";

import { DeleteLeadDialog } from "./delete-lead-dialog";
import type { LeadFormValues } from "./lead-form-dialog";
import { LeadFormDialog } from "./lead-form-dialog";
import { LeadStatusBadge } from "./lead-status-badge";
import { leadStatusLabels, leadStatusOrder } from "./lead-status";

interface LeadFilters {
  q: string;
  status: string;
  owner: string;
}

export function LeadsManager({
  workspaceSlug,
  workspaceId,
  leads,
  members,
  leadLimit,
  filters,
}: {
  workspaceSlug: string;
  workspaceId: string;
  leads: Lead[];
  members: WorkspaceMember[];
  leadLimit: LimitCheck;
  filters: LeadFilters;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [search, setSearch] = useState(filters.q);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null);
  const [formError, setFormError] = useState<string | undefined>();

  const membersById = new Map(members.map((member) => [member.id, member]));

  function updateQuery(next: Partial<LeadFilters>) {
    const params = new URLSearchParams(searchParams.toString());
    const merged = { ...filters, ...next };

    if (merged.q) params.set("q", merged.q);
    else params.delete("q");

    if (merged.status && merged.status !== "todos") params.set("status", merged.status);
    else params.delete("status");

    if (merged.owner && merged.owner !== "todos") params.set("owner", merged.owner);
    else params.delete("owner");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => updateQuery({ q: value }), 300);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function openCreateForm() {
    setEditingLead(null);
    setFormError(undefined);
    setFormOpen(true);
  }

  function openEditForm(lead: Lead) {
    setEditingLead(lead);
    setFormError(undefined);
    setFormOpen(true);
  }

  async function handleSubmit(values: LeadFormValues) {
    setFormError(undefined);
    const result = editingLead
      ? await updateLead(workspaceId, editingLead.id, values)
      : await createLead(workspaceId, values);

    if (result.error) {
      setFormError(result.error);
      return;
    }

    setFormOpen(false);
    router.refresh();
  }

  async function handleDelete(lead: Lead) {
    setDeletingLead(null);
    await deleteLead(workspaceId, lead.id);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
        <p className="text-muted-foreground">
          Listagem, busca e cadastro de leads.
        </p>
      </div>

      {!leadLimit.allowed && (
        <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          O plano Free permite no máximo {leadLimit.limit} leads e esse limite
          foi atingido. Faça upgrade para o plano Pro para cadastrar mais.
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou empresa"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              className="pl-8"
            />
          </div>
          <Select
            value={filters.status}
            onChange={(event) => updateQuery({ status: event.target.value })}
            className="sm:w-48"
          >
            <option value="todos">Todos os status</option>
            {leadStatusOrder.map((status) => (
              <option key={status} value={status}>
                {leadStatusLabels[status]}
              </option>
            ))}
          </Select>
          <Select
            value={filters.owner}
            onChange={(event) => updateQuery({ owner: event.target.value })}
            className="sm:w-48"
          >
            <option value="todos">Todos os responsáveis</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </Select>
        </div>
        <Button
          onClick={openCreateForm}
          disabled={!leadLimit.allowed}
          title={
            !leadLimit.allowed
              ? "Limite do plano Free atingido. Faça upgrade para o plano Pro."
              : undefined
          }
        >
          <Plus />
          Novo lead
        </Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Responsável</TableHead>
              <TableHead>Criado em</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-muted-foreground"
                >
                  Nenhum lead encontrado.
                </TableCell>
              </TableRow>
            )}
            {leads.map((lead) => (
              <TableRow key={lead.id}>
                <TableCell>
                  <Link
                    href={`/${workspaceSlug}/leads/${lead.id}`}
                    className="flex flex-col hover:underline"
                  >
                    <span className="font-medium">{lead.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {lead.email}
                    </span>
                  </Link>
                </TableCell>
                <TableCell>
                  <span className="text-sm">{lead.company}</span>
                  {lead.jobTitle && (
                    <span className="block text-xs text-muted-foreground">
                      {lead.jobTitle}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <LeadStatusBadge status={lead.status} />
                </TableCell>
                <TableCell className="text-sm">
                  {membersById.get(lead.ownerId)?.name ?? "—"}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(lead.createdAt).toLocaleDateString("pt-BR")}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Editar lead"
                      onClick={() => openEditForm(lead)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Excluir lead"
                      onClick={() => setDeletingLead(lead)}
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

      <LeadFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        lead={editingLead}
        members={members}
        onSubmit={handleSubmit}
        error={formError}
      />

      <DeleteLeadDialog
        lead={deletingLead}
        onOpenChange={(open) => !open && setDeletingLead(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
