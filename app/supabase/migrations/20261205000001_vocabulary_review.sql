alter table public.user_vocabulary
  add column added_at timestamptz,
  add column next_review_at timestamptz,
  add column review_interval_days integer not null default 0,
  add column last_review_id uuid;
alter table public.user_vocabulary alter column added_at set default now();

create table public.flashcard_reviews (
  id uuid primary key,
  user_id uuid not null,
  vocabulary_id bigint not null,
  rating text not null check (rating in ('again', 'hard', 'good', 'easy')),
  created_at timestamptz not null default now(),
  next_review_at timestamptz not null,
  foreign key (user_id, vocabulary_id) references public.user_vocabulary on delete cascade
);
alter table public.flashcard_reviews enable row level security;
revoke all on public.flashcard_reviews from anon, authenticated;
grant select, insert on public.flashcard_reviews to service_role;
create index on public.flashcard_reviews (user_id, created_at);
create index on public.user_vocabulary (user_id, next_review_at, vocabulary_id);
create index on public.user_vocabulary (user_id, added_at);

create function public.rate_flashcard(
  learner uuid, word_id bigint, request_id uuid, expected_review uuid, grade text
) returns jsonb language plpgsql set search_path = '' as $$
declare
  card public.user_vocabulary%rowtype;
  reviewed public.flashcard_reviews%rowtype;
  days integer;
  due timestamptz;
begin
  select * into card from public.user_vocabulary
    where user_id = learner and vocabulary_id = word_id for update;
  if not found then return jsonb_build_object('status', 'missing'); end if;

  select * into reviewed from public.flashcard_reviews where id = request_id;
  if found then
    if reviewed.user_id <> learner or reviewed.vocabulary_id <> word_id or reviewed.rating <> grade then
      return jsonb_build_object('status', 'conflict');
    end if;
    return jsonb_build_object('status', 'saved', 'dueAt', reviewed.next_review_at);
  end if;

  if card.last_review_id is distinct from expected_review or card.next_review_at > now() then
    return jsonb_build_object('status', 'stale');
  end if;

  days := least(180, case grade
    when 'again' then 0
    when 'hard' then greatest(1, ceil(card.review_interval_days * 1.2)::integer)
    when 'good' then greatest(3, card.review_interval_days * 2)
    when 'easy' then greatest(7, card.review_interval_days * 3)
  end);
  due := now() + case when grade = 'again' then interval '10 minutes' else days * interval '24 hours' end;

  insert into public.flashcard_reviews (id, user_id, vocabulary_id, rating, next_review_at)
    values (request_id, learner, word_id, grade, due);
  update public.user_vocabulary set next_review_at = due, review_interval_days = days, last_review_id = request_id
    where user_id = learner and vocabulary_id = word_id;
  return jsonb_build_object('status', 'saved', 'dueAt', due);
end;
$$;

create function public.vocabulary_week(learner uuid)
returns jsonb language sql stable set search_path = '' as $$
  with bounds as (
    select date_trunc('day', now(), 'UTC') - interval '6 days' as start_at
  ), quiz as (
    select a.vocabulary_id, a.correct
    from public.practice_attempts a
    join public.practice_sessions s on s.id = a.session_id
    where s.user_id = learner and a.created_at >= (select start_at from bounds)
  ), reviewed as (
    select vocabulary_id from quiz
    union
    select vocabulary_id from public.flashcard_reviews
    where user_id = learner and created_at >= (select start_at from bounds)
  )
  select jsonb_build_object(
    'added', (select count(*) from public.user_vocabulary where user_id = learner and added_at >= (select start_at from bounds)),
    'reviewed', (select count(*) from reviewed),
    'quizAnswers', (select count(*) from quiz),
    'quizCorrect', (select count(*) from quiz where correct)
  );
$$;

revoke execute on function public.rate_flashcard(uuid,bigint,uuid,uuid,text) from public, anon, authenticated;
revoke execute on function public.vocabulary_week(uuid) from public, anon, authenticated;
grant execute on function public.rate_flashcard(uuid,bigint,uuid,uuid,text) to service_role;
grant execute on function public.vocabulary_week(uuid) to service_role;
