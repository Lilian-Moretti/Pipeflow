-- Milestone 9 — RLS: isolamento multi-tenant por workspace

-- Funções auxiliares (schema private, nao exposto via API) ----------------
-- security definer + owner postgres => bypassa RLS de workspace_members
-- ao checar a própria membership, evitando recursão de policy.

create function private.is_workspace_member(target_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace_id
      and m.user_id = auth.uid()
  );
$$;

create function private.is_workspace_admin(target_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace_id
      and m.user_id = auth.uid()
      and m.role = 'admin'
  );
$$;

-- Habilitar RLS -------------------------------------------------------------

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.leads enable row level security;
alter table public.deals enable row level security;
alter table public.activities enable row level security;
alter table public.subscriptions enable row level security;

-- workspaces ------------------------------------------------------------

create policy "workspaces_select_members"
  on public.workspaces for select
  to authenticated
  using (private.is_workspace_member(id));

create policy "workspaces_insert_any_authenticated"
  on public.workspaces for insert
  to authenticated
  with check (created_by = auth.uid());

create policy "workspaces_update_admin"
  on public.workspaces for update
  to authenticated
  using (private.is_workspace_admin(id))
  with check (private.is_workspace_admin(id));

create policy "workspaces_delete_admin"
  on public.workspaces for delete
  to authenticated
  using (private.is_workspace_admin(id));

-- workspace_members -------------------------------------------------------

create policy "workspace_members_select_same_workspace"
  on public.workspace_members for select
  to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "workspace_members_insert_admin"
  on public.workspace_members for insert
  to authenticated
  with check (private.is_workspace_admin(workspace_id));

create policy "workspace_members_update_admin"
  on public.workspace_members for update
  to authenticated
  using (private.is_workspace_admin(workspace_id))
  with check (private.is_workspace_admin(workspace_id));

create policy "workspace_members_delete_admin_or_self"
  on public.workspace_members for delete
  to authenticated
  using (private.is_workspace_admin(workspace_id) or user_id = auth.uid());

-- leads ---------------------------------------------------------------------

create policy "leads_select_workspace_members"
  on public.leads for select
  to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "leads_insert_workspace_members"
  on public.leads for insert
  to authenticated
  with check (private.is_workspace_member(workspace_id));

create policy "leads_update_workspace_members"
  on public.leads for update
  to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "leads_delete_workspace_members"
  on public.leads for delete
  to authenticated
  using (private.is_workspace_member(workspace_id));

-- deals -----------------------------------------------------------------

create policy "deals_select_workspace_members"
  on public.deals for select
  to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "deals_insert_workspace_members"
  on public.deals for insert
  to authenticated
  with check (private.is_workspace_member(workspace_id));

create policy "deals_update_workspace_members"
  on public.deals for update
  to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "deals_delete_workspace_members"
  on public.deals for delete
  to authenticated
  using (private.is_workspace_member(workspace_id));

-- activities ------------------------------------------------------------

create policy "activities_select_workspace_members"
  on public.activities for select
  to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "activities_insert_workspace_members"
  on public.activities for insert
  to authenticated
  with check (private.is_workspace_member(workspace_id));

create policy "activities_update_workspace_members"
  on public.activities for update
  to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "activities_delete_workspace_members"
  on public.activities for delete
  to authenticated
  using (private.is_workspace_member(workspace_id));

-- subscriptions -----------------------------------------------------------
-- somente leitura para membros; toda escrita vem do webhook do Stripe via
-- service_role, que ignora RLS por padrão. Nenhuma policy de insert/update/
-- delete é criada para authenticated, logo fica bloqueado por padrão.

create policy "subscriptions_select_workspace_members"
  on public.subscriptions for select
  to authenticated
  using (private.is_workspace_member(workspace_id));
