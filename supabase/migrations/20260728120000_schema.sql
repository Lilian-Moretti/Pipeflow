-- Milestone 9 — Schema base: workspaces, workspace_members, leads, deals, activities, subscriptions

-- Enums -----------------------------------------------------------------

create type public.workspace_plan as enum ('free', 'pro');
create type public.user_role as enum ('admin', 'membro');
create type public.lead_status as enum ('novo', 'contatado', 'qualificado', 'convertido', 'perdido');
create type public.deal_stage as enum (
  'novo_lead',
  'contato_realizado',
  'proposta_enviada',
  'negociacao',
  'fechado_ganho',
  'fechado_perdido'
);
create type public.activity_type as enum ('ligacao', 'email', 'reuniao', 'nota');
create type public.subscription_status as enum (
  'trialing',
  'active',
  'past_due',
  'canceled',
  'incomplete',
  'incomplete_expired',
  'unpaid'
);

-- Tables ------------------------------------------------------------------

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  plan public.workspace_plan not null default 'free',
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.user_role not null default 'membro',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_id_idx on public.workspace_members (user_id);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  email text not null,
  phone text,
  company text,
  job_title text,
  status public.lead_status not null default 'novo',
  owner_id uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create index leads_workspace_id_idx on public.leads (workspace_id);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null,
  value numeric(12, 2) not null default 0,
  lead_id uuid references public.leads (id) on delete cascade,
  owner_id uuid references auth.users (id),
  due_date date,
  stage public.deal_stage not null default 'novo_lead',
  created_at timestamptz not null default now()
);

create index deals_workspace_id_idx on public.deals (workspace_id);
create index deals_lead_id_idx on public.deals (lead_id);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  type public.activity_type not null,
  description text not null,
  author_id uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create index activities_workspace_id_idx on public.activities (workspace_id);
create index activities_lead_id_idx on public.activities (lead_id);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status public.subscription_status,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bootstrap: quem cria o workspace vira admin automaticamente -------------

create schema if not exists private;

create function private.handle_new_workspace()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new.id, new.created_by, 'admin');
  return new;
end;
$$;

create trigger on_workspace_created
  after insert on public.workspaces
  for each row execute function private.handle_new_workspace();

-- ARMADILHA CONHECIDA: como a policy de SELECT de `workspaces` depende de
-- `workspace_members` (populada só por este trigger, que roda DEPOIS do
-- insert), qualquer `insert(...).select()` / `INSERT ... RETURNING` em
-- `workspaces` feito pelo usuário recém-criado falha com "new row violates
-- row-level security policy for table workspaces" — mesmo com o INSERT em
-- si permitido. `createWorkspace()` (src/lib/supabase/actions.ts) evita
-- isso por não encadear `.select()` após o insert; mantenha esse padrão
-- (insert sem RETURNING, e um select separado se precisar do registro).
