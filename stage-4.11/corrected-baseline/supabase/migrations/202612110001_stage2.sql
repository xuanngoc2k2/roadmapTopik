-- Stage 2: TOPIK course content, progress, attempts, and server-authoritative unlocking
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  total_xp integer not null default 0 check (total_xp >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  total_days integer not null default 142,
  start_date date,
  end_date date,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.learning_phases (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  phase_number integer not null,
  name text not null,
  short_name text,
  description text,
  start_day integer not null,
  end_day integer not null,
  unique(course_id, phase_number),
  unique(course_id, start_day, end_day)
);

create table if not exists public.daily_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  phase_id uuid references public.learning_phases(id),
  day_number integer not null check (day_number between 1 and 142),
  title text not null,
  subtitle text,
  is_milestone boolean not null default false,
  is_published boolean not null default true,
  passing_criteria jsonb not null default '{"vocabulary":80,"grammar":80,"reading":70,"listening":70,"writing":true,"quiz":80}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id, day_number)
);

create table if not exists public.lesson_sections (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  skill text not null check (skill in ('vocabulary','grammar','reading','listening','writing','practice','quiz')),
  title text not null,
  content jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  unique(lesson_id, skill)
);

create table if not exists public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  korean text not null,
  vietnamese text not null,
  romanization text,
  example text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.grammar (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  title text not null,
  explanation text not null,
  examples jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  section_id uuid references public.lesson_sections(id) on delete cascade,
  skill text not null,
  title text,
  instructions text,
  rubric jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  prompt text not null,
  options jsonb,
  -- Never made writable/readable by users. Server-only answer validation.
  correct_answer jsonb not null,
  explanation text,
  sort_order integer not null default 0
);

create table if not exists public.user_lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  status text not null default 'locked' check (status in ('locked','unlocked','in_progress','completed')),
  section_completion jsonb not null default '{}'::jsonb,
  skill_scores jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, lesson_id)
);

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  exercise_id uuid references public.exercises(id),
  skill text not null,
  answers jsonb not null,
  score numeric(5,2) not null check (score between 0 and 100),
  passed boolean not null,
  details jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

create table if not exists public.user_vocabulary_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vocabulary_id uuid not null references public.vocabulary(id) on delete cascade,
  mastery numeric(5,2) not null default 0 check (mastery between 0 and 100),
  review_count integer not null default 0,
  learned_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(user_id, vocabulary_id)
);

create table if not exists public.study_streaks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_study_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null,
  title text not null,
  earned_at timestamptz not null default now(),
  unique(user_id, achievement_key)
);

create index if not exists idx_daily_lessons_course_day on public.daily_lessons(course_id, day_number);
create index if not exists idx_progress_user_lesson on public.user_lesson_progress(user_id, lesson_id);
create index if not exists idx_attempts_user_lesson on public.assessment_attempts(user_id, lesson_id, submitted_at desc);
create index if not exists idx_vocab_user on public.user_vocabulary_progress(user_id, vocabulary_id);

-- Exercise uniqueness is enforced for migration-safe retry and data imports.
create unique index if not exists uq_exercises_lesson_skill on public.exercises(lesson_id, skill);

-- Seed one published course and six phases.
insert into public.courses (name, slug, total_days, start_date, end_date)
values ('TOPIK II Level 3–4', 'topik-ii-level-3-4', 142, '2026-12-10', '2027-04-30')
on conflict (slug) do update set name=excluded.name, total_days=excluded.total_days;

with c as (select id from public.courses where slug='topik-ii-level-3-4')
insert into public.learning_phases(course_id, phase_number, name, short_name, description, start_day, end_day)
select c.id, v.phase_number, v.name, v.short_name, v.description, v.start_day, v.end_day
from c cross join (values
(1,'Khởi động','Khởi động','Củng cố nền tảng TOPIK I',1,20),(2,'Ngữ pháp nền tảng','Nền tảng','Mở rộng cấu trúc câu',21,45),(3,'Mở rộng đọc hiểu','Đọc hiểu','Tăng tốc kỹ năng đọc',46,70),(4,'Nghe – viết thực chiến','Nghe viết','Chiến thuật hai kỹ năng khó',71,95),(5,'Phản xạ TOPIK','Phản xạ','Luyện đề và quản lý thời gian',96,120),(6,'Đích đến Level 3–4','Level 3–4','Tổng ôn và thi thử',121,142)
) as v(phase_number,name,short_name,description,start_day,end_day)
where not exists (select 1 from public.learning_phases p where p.course_id=c.id and p.phase_number=v.phase_number);

-- Generate 142 lesson shells. Replace sample or imported content later.
with c as (select id from public.courses where slug='topik-ii-level-3-4')
insert into public.daily_lessons(course_id, phase_id, day_number, title, subtitle, is_milestone)
select c.id, p.id, d,
  case when d % 7 = 0 or d=p.end_day then 'Kiểm tra / Tổng ôn' else 'Bài học phát triển 4 kỹ năng' end,
  'Nội dung mẫu phát triển — chưa phải chương trình TOPIK chính thức',
  d % 7 = 0 or d=p.end_day
from c
cross join generate_series(1,142) d
join public.learning_phases p on p.course_id=c.id and d between p.start_day and p.end_day
on conflict (course_id, day_number) do nothing;

-- Development-only sample exercise shells. Their content is explicitly not official TOPIK curriculum.
insert into public.exercises (lesson_id, skill, title, instructions)
select l.id, s.skill, 'Nội dung mẫu: ' || s.skill, 'Bài luyện tập phát triển; chưa phải chương trình TOPIK chính thức.'
from public.daily_lessons l
cross join (values ('vocabulary'),('grammar'),('reading'),('listening'),('writing'),('practice'),('quiz')) s(skill)
where not exists (select 1 from public.exercises e where e.lesson_id=l.id and e.skill=s.skill);

insert into public.questions (exercise_id, prompt, options, correct_answer, explanation)
select e.id,
       'Mẫu: “꾸준히” nghĩa là gì?',
       '["thỉnh thoảng","kiên trì, đều đặn","ngẫu nhiên","tạm dừng"]'::jsonb,
       '1'::jsonb,
       '“꾸준히” trong câu mẫu nghĩa là kiên trì hoặc đều đặn.'
from public.exercises e
where e.skill='quiz' and not exists (select 1 from public.questions q where q.exercise_id=e.id);

-- Profile and streak creation.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1))) on conflict(id) do nothing;
  insert into public.study_streaks(user_id) values (new.id) on conflict(user_id) do nothing;
  insert into public.user_lesson_progress(user_id, lesson_id, status)
  select new.id, l.id, 'unlocked' from public.daily_lessons l join public.courses c on c.id=l.course_id
  where c.slug='topik-ii-level-3-4' and l.day_number=1
  on conflict(user_id, lesson_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Server-authoritative unlock snapshot.
create or replace function public.get_user_progress(p_user_id uuid default auth.uid())
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if p_user_id <> auth.uid() then raise exception 'cannot access another user progress'; end if;
  return jsonb_build_object(
    'completedDays', coalesce((select jsonb_agg(l.day_number order by l.day_number) from public.user_lesson_progress ul join public.daily_lessons l on l.id=ul.lesson_id where ul.user_id=p_user_id and ul.status='completed'), '[]'::jsonb),
    'currentDay', coalesce((select min(l.day_number) from public.user_lesson_progress ul join public.daily_lessons l on l.id=ul.lesson_id where ul.user_id=p_user_id and ul.status in ('unlocked','in_progress')), 1),
    'xp', coalesce((select total_xp from public.profiles where id=p_user_id),0),
    'streak', coalesce((select current_streak from public.study_streaks where user_id=p_user_id),0)
  );
end $$;

-- Submit and validate an assessment. Correct answers are never sent to the client.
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
  v_attempt uuid;
  v_progress public.user_lesson_progress%rowtype;
  v_scores jsonb;
  v_sections jsonb;
  v_threshold numeric;
  v_completed_all boolean := true;
  v_key text;
  v_was_completed boolean := false;
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if p_skill not in ('vocabulary','grammar','reading','listening','writing','practice','quiz') then raise exception 'invalid skill'; end if;

  select c.id into v_course from public.courses c where c.slug='topik-ii-level-3-4';
  select * into v_lesson from public.daily_lessons where course_id=v_course and day_number=p_lesson_day;
  if v_lesson.id is null then raise exception 'lesson not found'; end if;

  -- Check the previous lesson for every day > 1, and current progress for the target.
  if p_lesson_day > 1 then
    if not exists (
      select 1 from public.user_lesson_progress up join public.daily_lessons l on l.id=up.lesson_id
      where up.user_id=v_user and l.course_id=v_course and l.day_number=p_lesson_day-1 and up.status='completed'
    ) then raise exception 'lesson is locked'; end if;
  end if;

  insert into public.user_lesson_progress(user_id, lesson_id, status, started_at)
  values(v_user,v_lesson.id,'in_progress',now())
  on conflict(user_id,lesson_id) do update set status=case when public.user_lesson_progress.status='completed' then 'completed' else 'in_progress' end, updated_at=now()
  returning * into v_progress;
  v_was_completed := v_progress.status='completed';

  select e.id into v_exercise_id from public.exercises e where e.lesson_id=v_lesson.id and e.skill=p_skill limit 1;

  if p_skill='writing' then
    v_score := case when char_length(coalesce(trim(p_answers->>'text'),'')) >= 20 then 100 else 0 end;
  else
    select count(*) into v_total from public.questions q join public.exercises e on e.id=q.exercise_id where e.lesson_id=v_lesson.id and e.skill=p_skill;
    select count(*) into v_correct
    from public.questions q join public.exercises e on e.id=q.exercise_id
    where e.lesson_id=v_lesson.id and e.skill=p_skill
      and (
        replace(p_answers->>(q.id::text),'"','') = replace(q.correct_answer::text,'"','')
        or (p_answers ? 'answer' and replace(p_answers->>'answer','"','') = replace(q.correct_answer::text,'"',''))
      );
    v_score := case when v_total=0 then 0 else round((v_correct::numeric/v_total)*100,2) end;
  end if;

  v_threshold := case p_skill
    when 'vocabulary' then 80 when 'grammar' then 80 when 'reading' then 70
    when 'listening' then 70 when 'writing' then 100 when 'practice' then 80 else 80 end;
  v_pass := v_score >= v_threshold;

  insert into public.assessment_attempts(user_id,lesson_id,exercise_id,skill,answers,score,passed,details)
  values(v_user,v_lesson.id,v_exercise_id,p_skill,p_answers,v_score,v_pass,jsonb_build_object('correct',v_correct,'total',v_total,'threshold',v_threshold));

  select skill_scores, section_completion into v_scores,v_sections from public.user_lesson_progress where id=v_progress.id;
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
      values(v_user,1,1,current_date)
      on conflict(user_id) do update set
        current_streak=case
          when public.study_streaks.last_study_date=current_date then public.study_streaks.current_streak
          when public.study_streaks.last_study_date=current_date-1 then public.study_streaks.current_streak+1
          else 1 end,
        longest_streak=greatest(public.study_streaks.longest_streak,
          case
            when public.study_streaks.last_study_date=current_date then public.study_streaks.current_streak
            when public.study_streaks.last_study_date=current_date-1 then public.study_streaks.current_streak+1
            else 1 end),
        last_study_date=current_date,
        updated_at=now();
    end if;
    insert into public.user_lesson_progress(user_id,lesson_id,status)
    select v_user,l.id,'unlocked' from public.daily_lessons l
    where l.course_id=v_course and l.day_number=p_lesson_day+1
    on conflict(user_id,lesson_id) do update set status=case when public.user_lesson_progress.status='completed' then 'completed' else 'unlocked' end, updated_at=now();
  end if;

  return jsonb_build_object('score',v_score,'passed',v_pass,'completed',v_completed_all,'lessonDay',p_lesson_day);
end $$;

-- RLS
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.learning_phases enable row level security;
alter table public.daily_lessons enable row level security;
alter table public.lesson_sections enable row level security;
alter table public.vocabulary enable row level security;
alter table public.grammar enable row level security;
alter table public.exercises enable row level security;
alter table public.questions enable row level security;
alter table public.user_lesson_progress enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.user_vocabulary_progress enable row level security;
alter table public.study_streaks enable row level security;
alter table public.user_achievements enable row level security;

create policy "profiles self read" on public.profiles for select using (auth.uid()=id);
create policy "profiles self update" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id);
create policy "published courses read" on public.courses for select using (is_published or auth.uid() is not null);
create policy "published phases read" on public.learning_phases for select using (auth.uid() is not null);
create policy "published lessons read" on public.daily_lessons for select using (is_published);
create policy "lesson sections read" on public.lesson_sections for select using (exists (select 1 from public.daily_lessons l where l.id=lesson_id and l.is_published));
create policy "vocabulary read" on public.vocabulary for select using (exists (select 1 from public.daily_lessons l where l.id=lesson_id and l.is_published));
create policy "grammar read" on public.grammar for select using (exists (select 1 from public.daily_lessons l where l.id=lesson_id and l.is_published));
create policy "exercises read" on public.exercises for select using (exists (select 1 from public.daily_lessons l where l.id=lesson_id and l.is_published));
-- Questions intentionally have no SELECT policy: correct answers remain server-only.

create policy "progress self read" on public.user_lesson_progress for select using (auth.uid()=user_id);
create policy "attempts self read" on public.assessment_attempts for select using (auth.uid()=user_id);
create policy "vocab progress self read" on public.user_vocabulary_progress for select using (auth.uid()=user_id);
create policy "vocab progress self insert" on public.user_vocabulary_progress for insert with check (auth.uid()=user_id);
create policy "vocab progress self update" on public.user_vocabulary_progress for update using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "streak self read" on public.study_streaks for select using (auth.uid()=user_id);
create policy "achievements self read" on public.user_achievements for select using (auth.uid()=user_id);

-- Prevent direct client writes to authoritative progress, attempts, streaks, and achievements.
revoke insert, update, delete on public.user_lesson_progress from anon, authenticated;
revoke insert, update, delete on public.assessment_attempts from anon, authenticated;
revoke insert, update, delete on public.study_streaks from anon, authenticated;
revoke insert, update, delete on public.user_achievements from anon, authenticated;
revoke insert, update, delete on public.questions from anon, authenticated;
revoke update on public.profiles from anon, authenticated;
revoke update(total_xp) on public.profiles from anon, authenticated;
grant update(display_name, avatar_url) on public.profiles to authenticated;
