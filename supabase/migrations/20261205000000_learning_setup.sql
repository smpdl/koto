create table public.learning_setup (
  user_id uuid primary key references auth.users (id) on delete cascade,
  setup jsonb not null
);

alter table public.learning_setup enable row level security;

revoke all on table public.learning_setup from public, anon, authenticated;
grant select, insert, update on table public.learning_setup to authenticated;

create policy "Learners can read their own setup"
  on public.learning_setup for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Learners can create their own setup"
  on public.learning_setup for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Learners can update their own setup"
  on public.learning_setup for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
