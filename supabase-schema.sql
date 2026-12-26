-- LEONIDA ROOT SHELL v4.2 — Supabase schema
create table if not exists public.leonida_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.leonida_user_data enable row level security;
revoke all on public.leonida_user_data from anon;
grant select, insert, update on public.leonida_user_data to authenticated;
drop policy if exists "Users read own LEONIDA data" on public.leonida_user_data;
create policy "Users read own LEONIDA data" on public.leonida_user_data for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users insert own LEONIDA data" on public.leonida_user_data;
create policy "Users insert own LEONIDA data" on public.leonida_user_data for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users update own LEONIDA data" on public.leonida_user_data;
create policy "Users update own LEONIDA data" on public.leonida_user_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
