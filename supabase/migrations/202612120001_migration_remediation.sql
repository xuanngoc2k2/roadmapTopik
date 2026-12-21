-- Stage 4.9 forward remediation migration.
-- Safe to apply after 202612110004_ai_tutor.sql. This migration is not executed here.

-- 1. One canonical learning date policy.
create or replace function public.topik_today()
returns date
language sql
stable
as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date
$$;

-- 2. Replace the assessment RPC with one timezone-aware streak implementation.
create or replace function public.submit_assessment(p_lesson_day integer, p_skill text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_user uuid := auth.uid();
  v_course uuid;
  v_lesson public.daily_lessons%rowtype;
  v_exercise_id uuid;
  v_correct integer := 0;
  v_total integer := 0;
  v_score numeric(5,2);
  v_pass boolean;
  v_progress public.user_lesson_progress%rowtype;
  v_scores jsonb;
  v_sections jsonb;
  v_threshold numeric;
  v_completed_all boolean := true;
  v_key text;
  v_was_completed boolean := false;
  v_today date := public.topik_today();
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if p_lesson_day not between 1 and 142 then raise exception 'invalid lesson day'; end if;
  if p_skill not in ('vocabulary','grammar','reading','listening','writing','practice','quiz') then raise exception 'invalid skill'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'invalid answers payload'; end if;

  select c.id into v_course from public.courses c where c.slug='topik-ii-level-3-4';
  select * into v_lesson from public.daily_lessons where course_id=v_course and day_number=p_lesson_day;
  if v_lesson.id is null then raise exception 'lesson not found'; end if;

  if p_lesson_day > 1 then
    if not exists (
      select 1 from public.user_lesson_progress up join public.daily_lessons l on l.id=up.lesson_id
      where up.user_id=v_user and l.course_id=v_course and l.day_number=p_lesson_day-1 and up.status='completed'
    ) then raise exception 'lesson is locked'; end if;
  end if;

  insert into public.user_lesson_progress(user_id, lesson_id, status, started_at)
  values(v_user,v_lesson.id,'in_progress',now())
  on conflict(user_id,lesson_id) do update set
    status=case when public.user_lesson_progress.status='completed' then 'completed' else 'in_progress' end,
    updated_at=now()
  returning * into v_progress;
  v_was_completed := v_progress.status='completed';

  select e.id into v_exercise_id from public.exercises e
  where e.lesson_id=v_lesson.id and e.skill=p_skill limit 1;

  if p_skill='writing' then
    v_score := case when char_length(coalesce(trim(p_answers->>'text'),'')) >= 20 then 100 else 0 end;
  else
    select count(*) into v_total
    from public.questions q join public.exercises e on e.id=q.exercise_id
    where e.lesson_id=v_lesson.id and e.skill=p_skill;

    if v_total=0 then
      v_score := 0;
      v_correct := 0;
    else
      select count(*) into v_correct
      from public.questions q join public.exercises e on e.id=q.exercise_id
      where e.lesson_id=v_lesson.id and e.skill=p_skill
        and (
          replace(p_answers->>(q.id::text),'"','') = replace(q.correct_answer::text,'"','')
          or (p_answers ? 'answer' and replace(p_answers->>'answer','"','') = replace(q.correct_answer::text,'"',''))
        );
      v_score := round((v_correct::numeric/v_total)*100,2);
    end if;
  end if;

  v_threshold := case p_skill
    when 'vocabulary' then 80 when 'grammar' then 80 when 'reading' then 70
    when 'listening' then 70 when 'writing' then 100 when 'practice' then 80 else 80 end;
  v_pass := v_total>0 and v_score >= v_threshold;
  if p_skill='writing' then v_pass := v_score >= v_threshold; end if;

  insert into public.assessment_attempts(user_id,lesson_id,exercise_id,skill,answers,score,passed,details)
  values(v_user,v_lesson.id,v_exercise_id,p_skill,p_answers,v_score,v_pass,jsonb_build_object('correct',v_correct,'total',v_total,'threshold',v_threshold));

  select skill_scores, section_completion into v_scores,v_sections
  from public.user_lesson_progress where id=v_progress.id;
  v_scores := coalesce(v_scores,'{}'::jsonb) || jsonb_build_object(p_skill,v_score);
  v_sections := coalesce(v_sections,'{}'::jsonb) || jsonb_build_object(p_skill,v_pass);
  update public.user_lesson_progress set skill_scores=v_scores, section_completion=v_sections, updated_at=now() where id=v_progress.id;

  foreach v_key in array array['vocabulary','grammar','reading','listening','writing','practice','quiz'] loop
    if not coalesce((v_sections->>v_key)::boolean,false) then v_completed_all:=false; end if;
  end loop;

  if v_completed_all then
    update public.user_lesson_progress set status='completed', completed_at=coalesce(completed_at,now()), updated_at=now() where id=v_progress.id;
    if not v_was_completed then
      update public.profiles set total_xp=total_xp+100, updated_at=now() where id=v_user;
      insert into public.study_streaks(user_id,current_streak,longest_streak,last_study_date)
      values(v_user,1,1,v_today)
      on conflict(user_id) do update set
        current_streak=case
          when public.study_streaks.last_study_date=v_today then public.study_streaks.current_streak
          when public.study_streaks.last_study_date=v_today-1 then public.study_streaks.current_streak+1
          else 1 end,
        longest_streak=greatest(public.study_streaks.longest_streak,
          case
            when public.study_streaks.last_study_date=v_today then public.study_streaks.current_streak
            when public.study_streaks.last_study_date=v_today-1 then public.study_streaks.current_streak+1
            else 1 end),
        last_study_date=v_today,
        updated_at=now();
    end if;

    insert into public.user_lesson_progress(user_id,lesson_id,status)
    select v_user,l.id,'unlocked' from public.daily_lessons l
    where l.course_id=v_course and l.day_number=p_lesson_day+1
    on conflict(user_id,lesson_id) do update set
      status=case when public.user_lesson_progress.status='completed' then 'completed' else 'unlocked' end,
      updated_at=now();
  end if;

  return jsonb_build_object('score',v_score,'passed',v_pass,'completed',v_completed_all,'lessonDay',p_lesson_day);
end $$;

revoke all on function public.submit_assessment(integer,text,jsonb) from public, anon;
grant execute on function public.submit_assessment(integer,text,jsonb) to authenticated;

-- 3. AI conversation ownership.
drop policy if exists "ai messages self insert" on public.ai_messages;
create policy "ai messages self insert" on public.ai_messages
  for insert
  with check (
    auth.uid()=user_id
    and exists (
      select 1 from public.ai_conversations c
      where c.id=conversation_id and c.user_id=auth.uid()
    )
  );

drop policy if exists "ai messages self read" on public.ai_messages;
create policy "ai messages self read" on public.ai_messages
  for select using (
    auth.uid()=user_id
    and exists (
      select 1 from public.ai_conversations c
      where c.id=conversation_id and c.user_id=auth.uid()
    )
  );

-- 4. Review-session tables, ownership, and valid state transitions.
create table if not exists public.review_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_day integer check (lesson_day between 1 and 142),
  status text not null default 'pending' check (status in ('pending','in_progress','completed','abandoned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.review_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.review_sessions(id) on delete cascade,
  question_id text not null,
  submitted_answer text,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(session_id, question_id)
);

create index if not exists idx_review_sessions_user on public.review_sessions(user_id, created_at desc);
create index if not exists idx_review_items_session on public.review_items(session_id, created_at);

alter table public.review_sessions enable row level security;
alter table public.review_items enable row level security;

create policy "review sessions self read" on public.review_sessions for select using (auth.uid()=user_id);
create policy "review sessions self insert" on public.review_sessions for insert with check (auth.uid()=user_id);
create policy "review sessions self update" on public.review_sessions for update using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "review sessions self delete" on public.review_sessions for delete using (auth.uid()=user_id);

create policy "review items self read" on public.review_items for select using (exists (select 1 from public.review_sessions s where s.id=session_id and s.user_id=auth.uid()));
create policy "review items self insert" on public.review_items for insert with check (exists (select 1 from public.review_sessions s where s.id=session_id and s.user_id=auth.uid()));
create policy "review items self update" on public.review_items for update using (exists (select 1 from public.review_sessions s where s.id=session_id and s.user_id=auth.uid())) with check (exists (select 1 from public.review_sessions s where s.id=session_id and s.user_id=auth.uid()));
create policy "review items self delete" on public.review_items for delete using (exists (select 1 from public.review_sessions s where s.id=session_id and s.user_id=auth.uid()));

-- 5. Assessment coverage snapshot table. It records real existing exercise/question counts only.
create table if not exists public.assessment_coverage (
  lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  skill text not null check (skill in ('vocabulary','grammar','reading','listening','writing','practice','quiz')),
  question_count integer not null default 0 check (question_count>=0),
  updated_at timestamptz not null default now(),
  primary key (lesson_id, skill)
);

alter table public.assessment_coverage enable row level security;
create policy "assessment coverage published read" on public.assessment_coverage
  for select using (exists (select 1 from public.daily_lessons l where l.id=lesson_id and l.is_published));

insert into public.assessment_coverage(lesson_id,skill,question_count)
select l.id,s.skill,
  case s.skill
    when 'writing' then 1
    else (select count(*) from public.questions q join public.exercises e on e.id=q.exercise_id where e.lesson_id=l.id and e.skill=s.skill)
  end
from public.daily_lessons l
cross join (values ('vocabulary'),('grammar'),('reading'),('listening'),('writing'),('practice'),('quiz')) s(skill)
where l.is_published
on conflict (lesson_id,skill) do update set question_count=excluded.question_count,updated_at=now();

-- 6. Replace gamification RPC with timezone and state-aware idempotent validation.
create or replace function public.process_gamification_event(
  p_event_key text,
  p_idempotency_key text,
  p_lesson_day integer default null,
  p_activity_date date default null,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_user uuid := auth.uid();
  v_xp integer := 0;
  v_profile_xp integer := 0;
  v_streak integer := 0;
  v_longest integer := 0;
  v_completed_count integer := 0;
  v_today date := public.topik_today();
  v_lesson_increment integer := 0;
  v_vocab_increment integer := 0;
  v_new_achievement jsonb;
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if p_idempotency_key is null or char_length(p_idempotency_key)=0 then raise exception 'idempotency key required'; end if;
  if p_event_key not in ('vocabulary','grammar','reading','listening','writing','practice','final_quiz','daily_lesson','review_session') then raise exception 'invalid event key'; end if;
  if p_lesson_day is not null and p_lesson_day not between 1 and 142 then raise exception 'invalid lesson day'; end if;

  if p_event_key='daily_lesson' then
    if p_lesson_day is null or not exists (select 1 from public.user_lesson_progress up join public.daily_lessons l on l.id=up.lesson_id where up.user_id=v_user and l.day_number=p_lesson_day and up.status='completed') then raise exception 'daily lesson not completed'; end if;
  elsif p_event_key='final_quiz' then
    if p_lesson_day is null or not exists (select 1 from public.assessment_attempts a join public.daily_lessons l on l.id=a.lesson_id where a.user_id=v_user and l.day_number=p_lesson_day and a.skill='quiz' and a.passed=true) then raise exception 'quiz not passed'; end if;
  elsif p_event_key='review_session' then
    if p_lesson_day is null or not exists (select 1 from public.review_sessions s where s.user_id=v_user and s.lesson_day=p_lesson_day and s.status='completed') then raise exception 'review session not completed'; end if;
  elsif p_event_key in ('vocabulary','grammar','reading','listening','writing','practice') then
    if p_lesson_day is null or not exists (select 1 from public.assessment_attempts a join public.daily_lessons l on l.id=a.lesson_id where a.user_id=v_user and l.day_number=p_lesson_day and a.skill=p_event_key and a.passed=true) then raise exception 'activity not passed'; end if;
  end if;

  if exists (select 1 from public.gamification_events where user_id=v_user and idempotency_key=p_idempotency_key) then
    select total_xp into v_profile_xp from public.profiles where id=v_user;
    select current_streak,longest_streak into v_streak,v_longest from public.study_streaks where user_id=v_user;
    return jsonb_build_object('duplicate',true,'xpAwarded',0,'totalXp',coalesce(v_profile_xp,0),'currentStreak',coalesce(v_streak,0),'longestStreak',coalesce(v_longest,0));
  end if;

  v_xp := case p_event_key
    when 'vocabulary' then 10 when 'grammar' then 10 when 'reading' then 15
    when 'listening' then 15 when 'writing' then 20 when 'practice' then 15
    when 'final_quiz' then 25 when 'daily_lesson' then 50
    when 'review_session' then 20 else 0 end;

  insert into public.gamification_events(user_id,event_key,idempotency_key,lesson_day,activity_date,metadata)
  values(v_user,p_event_key,p_idempotency_key,p_lesson_day,v_today,p_metadata);

  insert into public.xp_transactions(user_id,event_key,idempotency_key,xp,lesson_day,metadata)
  values(v_user,p_event_key,p_idempotency_key,v_xp,p_lesson_day,p_metadata);
  update public.profiles set total_xp=total_xp+v_xp,updated_at=now() where id=v_user;

  if p_event_key='daily_lesson' then v_lesson_increment:=1; end if;
  if p_event_key='vocabulary' then v_vocab_increment:=least(greatest(coalesce((p_metadata->>'count')::integer,20),0),20); end if;

  insert into public.daily_goals(user_id,goal_date,timezone,xp_target,lesson_target,vocabulary_target)
  values(v_user,v_today,'Asia/Ho_Chi_Minh',100,1,20)
  on conflict(user_id,goal_date) do nothing;

  update public.daily_goals set
    xp_progress=least(xp_target,xp_progress+v_xp),
    lesson_progress=least(lesson_target,lesson_progress+v_lesson_increment),
    vocabulary_progress=least(vocabulary_target,vocabulary_progress+v_vocab_increment),
    updated_at=now()
  where user_id=v_user and goal_date=v_today;

  if p_event_key='daily_lesson' then
    insert into public.study_streaks(user_id,current_streak,longest_streak,last_study_date)
    values(v_user,1,1,v_today)
    on conflict(user_id) do update set
      current_streak=case
        when public.study_streaks.last_study_date=v_today then public.study_streaks.current_streak
        when public.study_streaks.last_study_date=v_today-1 then public.study_streaks.current_streak+1
        else 1 end,
      longest_streak=greatest(public.study_streaks.longest_streak,
        case
          when public.study_streaks.last_study_date=v_today then public.study_streaks.current_streak
          when public.study_streaks.last_study_date=v_today-1 then public.study_streaks.current_streak+1
          else 1 end),
      last_study_date=v_today,
      updated_at=now();
  end if;

  select total_xp into v_profile_xp from public.profiles where id=v_user;
  select current_streak,longest_streak into v_streak,v_longest from public.study_streaks where user_id=v_user;
  select count(*) into v_completed_count from public.user_lesson_progress where user_id=v_user and status='completed';

  if v_completed_count>=1 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'first_lesson','Bước khởi đầu') on conflict do nothing; end if;
  if v_completed_count>=7 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'lessons_7','Tuần đầu tiên') on conflict do nothing; end if;
  if v_completed_count>=30 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'lessons_30','Thời gian đều đặn') on conflict do nothing; end if;
  if v_completed_count>=60 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'lessons_60','Chặng 60 ngày') on conflict do nothing; end if;
  if v_completed_count>=100 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'lessons_100','Tiệm cận đích') on conflict do nothing; end if;
  if v_completed_count>=142 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'lessons_142','Hoàn thành hành trình') on conflict do nothing; end if;
  if v_streak>=3 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'streak_3','Chuỗi 3 ngày') on conflict do nothing; end if;
  if v_streak>=7 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'streak_7','Chuỗi 7 ngày') on conflict do nothing; end if;
  if v_streak>=14 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'streak_14','Chuỗi 14 ngày') on conflict do nothing; end if;
  if v_streak>=30 then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'streak_30','Chuỗi 30 ngày') on conflict do nothing; end if;
  if p_event_key='final_quiz' then
    insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'quiz_passed','Qua bài kiểm tra') on conflict do nothing;
    if exists (select 1 from public.assessment_attempts a join public.daily_lessons l on l.id=a.lesson_id where a.user_id=v_user and l.day_number=p_lesson_day and a.skill='quiz' and a.passed=true and a.score>=90) then
      insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'high_quiz','Điểm cao') on conflict do nothing;
    end if;
  end if;

  select jsonb_agg(jsonb_build_object('key',achievement_key,'title',title,'earnedAt',earned_at) order by earned_at desc) into v_new_achievement
  from public.user_achievements where user_id=v_user;

  return jsonb_build_object('duplicate',false,'xpAwarded',v_xp,'totalXp',coalesce(v_profile_xp,0),'currentStreak',coalesce(v_streak,0),'longestStreak',coalesce(v_longest,0),'achievements',coalesce(v_new_achievement,'[]'::jsonb));
end $$;

revoke all on function public.process_gamification_event(text,text,integer,date,jsonb) from public, anon;
grant execute on function public.process_gamification_event(text,text,integer,date,jsonb) to authenticated;

-- 7. Pre-constraint compatibility checks. Stop rather than delete or rewrite records.
do $$
declare violation_count integer;
begin
  select count(*) into violation_count from public.study_streaks where current_streak<0 or longest_streak<0 or longest_streak<current_streak;
  if violation_count>0 then raise exception 'Migration 4.9 blocked: % study_streaks rows violate nonnegative/longest streak constraints', violation_count; end if;

  select count(*) into violation_count from public.daily_goals where
    xp_progress<0 or lesson_progress<0 or vocabulary_progress<0
    or xp_progress>xp_target or lesson_progress>lesson_target or vocabulary_progress>vocabulary_target
    or xp_target<1 or xp_target>1000 or lesson_target<1 or lesson_target>142 or vocabulary_target<1 or vocabulary_target>500;
  if violation_count>0 then raise exception 'Migration 4.9 blocked: % daily_goals rows violate valid progress/target constraints', violation_count; end if;
end $$;

-- 8. Add constraints only if absent.
do $$
declare constraint_exists boolean;
begin
  select exists(select 1 from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace where n.nspname='public' and t.relname='study_streaks' and c.conname='study_streaks_nonnegative_valid') into constraint_exists;
  if not constraint_exists then
    alter table public.study_streaks add constraint study_streaks_nonnegative_valid check (current_streak>=0 and longest_streak>=0 and longest_streak>=current_streak);
  end if;

  select exists(select 1 from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace where n.nspname='public' and t.relname='daily_goals' and c.conname='daily_goals_progress_valid') into constraint_exists;
  if not constraint_exists then
    alter table public.daily_goals add constraint daily_goals_progress_valid check (
      xp_progress>=0 and lesson_progress>=0 and vocabulary_progress>=0
      and xp_progress<=xp_target and lesson_progress<=lesson_target and vocabulary_progress<=vocabulary_target
      and xp_target between 1 and 1000
      and lesson_target between 1 and 142
      and vocabulary_target between 1 and 500
    );
  end if;

  select exists(select 1 from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace where n.nspname='public' and t.relname='xp_transactions' and c.conname='xp_transactions_nonnegative_xp') into constraint_exists;
  if not constraint_exists then
    alter table public.xp_transactions add constraint xp_transactions_nonnegative_xp check (xp>=0);
  end if;

  select exists(select 1 from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace where n.nspname='public' and t.relname='gamification_events' and c.conname='gamification_events_valid_key') into constraint_exists;
  if not constraint_exists then
    alter table public.gamification_events add constraint gamification_events_valid_key check (event_key in ('vocabulary','grammar','reading','listening','writing','practice','final_quiz','daily_lesson','review_session'));
  end if;
end $$;

-- 9. Review-session transition trigger protects status transitions.
create or replace function public.validate_review_session_transition()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
  if old.status='completed' and new.status<> 'completed' then raise exception 'completed review sessions cannot transition backward'; end if;
  if old.status='abandoned' and new.status<> 'abandoned' then raise exception 'abandoned review sessions cannot be reopened'; end if;
  if new.status not in ('pending','in_progress','completed','abandoned') then raise exception 'invalid review session status'; end if;
  return new;
end $$;

drop trigger if exists validate_review_session_transition on public.review_sessions;
create trigger validate_review_session_transition
before update on public.review_sessions
for each row execute function public.validate_review_session_transition();
