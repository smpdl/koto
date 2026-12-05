create table public.production_practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.learning_setup (user_id) on delete cascade,
  practice_type text not null check (practice_type = 'speaking'),
  metadata jsonb not null check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  completed_at timestamptz check (completed_at >= created_at)
);

create index production_practice_sessions_user_id_created_at_idx
  on public.production_practice_sessions (user_id, created_at desc);

alter table public.production_practice_sessions enable row level security;

revoke all on table public.production_practice_sessions from public, anon, authenticated;
grant select on table public.production_practice_sessions to authenticated;
grant insert (user_id, practice_type, metadata), update (completed_at)
  on table public.production_practice_sessions to authenticated;

create policy "Learners can read their own speaking sessions"
  on public.production_practice_sessions for select to authenticated
  using ((select auth.uid()) = user_id and practice_type = 'speaking');

create policy "Learners can create their own speaking sessions"
  on public.production_practice_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id and practice_type = 'speaking' and completed_at is null);

create policy "Learners can complete their own speaking sessions"
  on public.production_practice_sessions for update to authenticated
  using ((select auth.uid()) = user_id and practice_type = 'speaking' and completed_at is null)
  with check ((select auth.uid()) = user_id and practice_type = 'speaking' and completed_at is not null);
