create table if not exists public.learning_setup (
  user_id uuid primary key references auth.users on delete cascade,
  setup jsonb not null
);
alter table public.learning_setup enable row level security;
grant select, insert, update on public.learning_setup to authenticated;
create policy koto_read_setup on public.learning_setup for select to authenticated using (auth.uid() = user_id);
create policy koto_create_setup on public.learning_setup for insert to authenticated with check (auth.uid() = user_id);
create policy koto_update_setup on public.learning_setup for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.conversations (
  id uuid primary key,
  user_id uuid not null references auth.users on delete cascade,
  passage text not null,
  analysis jsonb not null,
  created_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key,
  conversation_id uuid not null references public.conversations on delete cascade,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now()
);
create table public.vocabulary (
  id bigint generated always as identity primary key,
  term text not null,
  reading text not null,
  meaning text not null,
  unique (term, reading, meaning)
);
create table public.user_vocabulary (
  user_id uuid not null references auth.users on delete cascade,
  vocabulary_id bigint not null references public.vocabulary,
  excerpt text not null,
  primary key (user_id, vocabulary_id)
);
create table public.practice_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users on delete cascade,
  questions jsonb not null,
  created_at timestamptz not null default now()
);
create table public.practice_attempts (
  session_id uuid not null references public.practice_sessions on delete cascade,
  question_index integer not null check (question_index >= 0),
  vocabulary_id bigint not null references public.vocabulary,
  choice text not null,
  correct boolean not null,
  created_at timestamptz not null default now(),
  primary key (session_id, question_index)
);

create index on public.conversations (user_id, created_at desc);
create index on public.messages (conversation_id, created_at);
create index on public.practice_sessions (user_id, created_at desc);

-- Only the authenticated application routes access these tables. In particular,
-- the browser must never be able to query or write the quiz answer keys.
do $$
declare name text;
begin
  foreach name in array array['conversations', 'messages', 'vocabulary', 'user_vocabulary', 'practice_sessions', 'practice_attempts']
  loop
    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on public.%I from anon, authenticated', name);
    execute format('grant select, insert, update on public.%I to service_role', name);
  end loop;
end;
$$;
grant usage on sequence public.vocabulary_id_seq to service_role;
