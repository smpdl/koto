-- Writing results are separate from the partner-owned vocabulary quiz tables.
create table public.writing_practice_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.learning_setup (user_id) on delete cascade,
  exercise jsonb not null check (jsonb_typeof(exercise) = 'object'),
  submission text not null,
  feedback jsonb not null check (jsonb_typeof(feedback) = 'object'),
  created_at timestamptz not null default now()
);
create index writing_practice_results_user_created_idx on public.writing_practice_results (user_id, created_at desc);
alter table public.writing_practice_results enable row level security;
revoke all on public.writing_practice_results from public, anon, authenticated;
grant select on public.writing_practice_results to authenticated;
grant insert (user_id, exercise, submission, feedback) on public.writing_practice_results to authenticated;
create policy "Learners can read their writing results" on public.writing_practice_results for select to authenticated using ((select auth.uid()) = user_id);
create policy "Learners can save their writing results" on public.writing_practice_results for insert to authenticated with check ((select auth.uid()) = user_id);
