-- Milestone 11 — Convites de colaboradores por e-mail

create type public.invite_status as enum ('pending', 'accepted', 'revoked');

create table public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null,
  role public.user_role not null default 'membro',
  token uuid not null default gen_random_uuid(),
  status public.invite_status not null default 'pending',
  invited_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz
);

create unique index workspace_invites_token_idx on public.workspace_invites (token);
create index workspace_invites_workspace_id_idx on public.workspace_invites (workspace_id);

-- Evita múltiplos convites pendentes para o mesmo e-mail no mesmo workspace.
create unique index workspace_invites_pending_email_idx
  on public.workspace_invites (workspace_id, lower(email))
  where (status = 'pending');

alter table public.workspace_invites enable row level security;

-- Somente admins do workspace enxergam e gerenciam convites. O aceite (que
-- precisa ser lido/gravado por quem ainda NÃO é membro do workspace) roda
-- via service role no server, com as regras de negócio validadas em
-- aplicação — ver src/lib/supabase/invites.ts.

create policy "workspace_invites_select_admin"
  on public.workspace_invites for select
  to authenticated
  using (private.is_workspace_admin(workspace_id));

create policy "workspace_invites_insert_admin"
  on public.workspace_invites for insert
  to authenticated
  with check (
    private.is_workspace_admin(workspace_id)
    and invited_by = auth.uid()
  );

create policy "workspace_invites_update_admin"
  on public.workspace_invites for update
  to authenticated
  using (private.is_workspace_admin(workspace_id))
  with check (private.is_workspace_admin(workspace_id));
