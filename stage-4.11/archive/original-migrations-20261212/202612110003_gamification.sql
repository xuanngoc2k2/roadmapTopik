-- Stage 4.3 gamification. Reuses profiles, study_streaks, user_achievements, and user_lesson_progress.
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null,
  idempotency_key text not null,
  xp integer not null check (xp >= 0),
  lesson_day integer,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(user_id, idempotency_key)
);

create table if not exists public.gamification_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null,
  idempotency_key text not null,
  lesson_day integer,
  activity_date date,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(user_id, idempotency_key)
);

create table if not exists public.daily_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_date date not null,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  xp_target integer not null default 100,
  lesson_target integer not null default 1,
  vocabulary_target integer not null default 20,
  xp_progress integer not null default 0,
  lesson_progress integer not null default 0,
  vocabulary_progress integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, goal_date)
);

create index if not exists idx_xp_transactions_user_created on public.xp_transactions(user_id, created_at desc);
create index if not exists idx_gamification_events_user_created on public.gamification_events(user_id, created_at desc);
create index if not exists idx_daily_goals_user_date on public.daily_goals(user_id, goal_date);

alter table public.xp_transactions enable row level security;
alter table public.gamification_events enable row level security;
alter table public.daily_goals enable row level security;

create policy "xp transactions self read" on public.xp_transactions for select using (auth.uid()=user_id);
create policy "gamification events self read" on public.gamification_events for select using (auth.uid()=user_id);
create policy "daily goals self read" on public.daily_goals for select using (auth.uid()=user_id);
create policy "daily goals self update" on public.daily_goals for update using (auth.uid()=user_id) with check (auth.uid()=user_id);

revoke insert, update, delete on public.xp_transactions from anon, authenticated;
revoke insert, update, delete on public.gamification_events from anon, authenticated;
revoke insert, update, delete on public.daily_goals from anon, authenticated;

create or replace function public.process_gamification_event(
  p_event_key text,
  p_idempotency_key text,
  p_lesson_day integer default null,
  p_activity_date date default current_date,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_user uuid := auth.uid();
  v_xp integer := 0;
  v_profile_xp integer := 0;
  v_streak integer := 0;
  v_longest integer := 0;
  v_goal public.daily_goals%rowtype;
  v_lesson_increment integer := 0;
  v_vocab_increment integer := 0;
  v_new_achievement jsonb;
  v_completed_count integer := 0;
  v_activity_date date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_expected_skill text;
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if p_idempotency_key is null or char_length(p_idempotency_key)=0 then raise exception 'idempotency key required'; end if;

  if p_event_key='daily_lesson' then
    if p_lesson_day is null then raise exception 'lesson day required'; end if;
    if not exists (select 1 from public.user_lesson_progress up join public.daily_lessons l on l.id=up.lesson_id where up.user_id=v_user and l.day_number=p_lesson_day and up.status='completed') then raise exception 'daily lesson not completed'; end if;
  elsif p_event_key='final_quiz' then
    if p_lesson_day is null then raise exception 'lesson day required'; end if;
    if not exists (select 1 from public.assessment_attempts a join public.daily_lessons l on l.id=a.lesson_id where a.user_id=v_user and l.day_number=p_lesson_day and a.skill='quiz' and a.passed=true) then raise exception 'quiz not passed'; end if;
  elsif p_event_key='review_session' then
    raise exception 'review session events require a server review record';
  elsif p_event_key in ('vocabulary','grammar','reading','listening','writing','practice') then
    if p_lesson_day is null then raise exception 'lesson day required'; end if;
    v_expected_skill:=p_event_key;
    if not exists (select 1 from public.assessment_attempts a join public.daily_lessons l on l.id=a.lesson_id where a.user_id=v_user and l.day_number=p_lesson_day and a.skill=v_expected_skill and a.passed=true) then raise exception 'activity not passed'; end if;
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
  values(v_user,p_event_key,p_idempotency_key,p_lesson_day,v_activity_date,p_metadata);

  if v_xp>0 then
    insert into public.xp_transactions(user_id,event_key,idempotency_key,v_xp,p_lesson_day,p_metadata)
    values(v_user,p_event_key,p_idempotency_key,v_xp,p_lesson_day,p_metadata);
    update public.profiles set total_xp=total_xp+v_xp,updated_at=now() where id=v_user;
  end if;

  if p_event_key='daily_lesson' then
    v_lesson_increment:=1;
  end if;
  if p_event_key='vocabulary' then
    v_vocab_increment:=coalesce((p_metadata->>'count')::integer,20);
  end if;

  insert into public.daily_goals(user_id,goal_date,timezone,xp_target,lesson_target,vocabulary_target)
  values(v_user,v_activity_date,'Asia/Ho_Chi_Minh',100,1,20)
  on conflict(user_id,goal_date) do nothing;

  update public.daily_goals
  set xp_progress=xp_progress+v_xp,
      lesson_progress=lesson_progress+v_lesson_increment,
      vocabulary_progress=vocabulary_progress+v_vocab_increment,
      updated_at=now()
  where user_id=v_user and goal_date=v_activity_date;

  if p_event_key='daily_lesson' then
    insert into public.study_streaks(user_id,current_streak,longest_streak,last_study_date)
    values(v_user,1,1,v_activity_date)
    on conflict(user_id) do update set
      current_streak=case
        when public.study_streaks.last_study_date=v_activity_date then public.study_streaks.current_streak
        when public.study_streaks.last_study_date=v_activity_date-1 then public.study_streaks.current_streak+1
        else 1 end,
      longest_streak=greatest(public.study_streaks.longest_streak,
        case
          when public.study_streaks.last_study_date=v_activity_date then public.study_streaks.current_streak
          when public.study_streaks.last_study_date=v_activity_date-1 then public.study_streaks.current_streak+1
          else 1 end),
      last_study_date=v_activity_date,
      updated_at=now();
  end if;

  select total_xp into v_profile_xp from public.profiles where id=v_user;
  select current_streak,longest_streak into v_streak,v_longest from public.study_streaks where user_id=v_user;
  select count(*) into v_completed_count from public.user_lesson_progress where user_id=v_user and status='completed';

  if v_completed_count>=1 then
    insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'first_lesson','Bước khởi đầu') on conflict do nothing;
  end if;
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
  if p_event_key='review_session' then insert into public.user_achievements(user_id,achievement_key,title) values(v_user,'review_session','Ôn tập chủ động') on conflict do nothing; end if;

  select jsonb_agg(jsonb_build_object('key',achievement_key,'title',title,'earnedAt',earned_at) order by earned_at desc) into v_new_achievement
  from public.user_achievements where user_id=v_user;

  return jsonb_build_object('duplicate',false,'xpAwarded',v_xp,'totalXp',coalesce(v_profile_xp,0),'currentStreak',coalesce(v_streak,0),'longestStreak',coalesce(v_longest,0),'achievements',coalesce(v_new_achievement,'[]'::jsonb));
end $$;

revoke all on function public.process_gamification_event(text,text,integer,date,jsonb) from public, anon;
grant execute on function public.process_gamification_event(text,text,integer,date,jsonb) to authenticated;
