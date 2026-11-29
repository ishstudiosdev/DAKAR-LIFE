-- Run once on the configured Supabase project before enabling live housing.
-- Server-admin access only; ownership is derived from a verified JWT in /api/housing.
create table if not exists public.housing_assignments (
 world_id text not null,
 player_id uuid not null references auth.users(id),
 house_id text not null,
 assigned_at timestamptz not null default now(),
 primary key(world_id,player_id),
 unique(world_id,house_id)
);
alter table public.housing_assignments enable row level security;
revoke all on public.housing_assignments from public,anon,authenticated;
grant select,insert on public.housing_assignments to service_role;
