-- Stage 4.4 AI tutor: conversations and error notebook.
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text,
  lesson_day integer,
  activity_type text,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.error_notebook (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  question_id text not null,
  submitted_answer text,
  correct_answer text,
  error_category text not null check (error_category in ('vocabulary','grammar','reading','listening','writing','question_requirements')),
  ai_explanation text,
  review_status text not null default 'unresolved' check (review_status in ('unresolved','understood','reviewing')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, lesson_id, question_id)
);

create table if not exists public.ai_generated_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  prompt text not null,
  options jsonb not null,
  correct_answer text not null,
  explanation text not null,
  labels jsonb not null default '["AI_GENERATED"]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_messages_conversation on public.ai_messages(conversation_id, created_at);
create index if not exists idx_error_notebook_user_status on public.error_notebook(user_id, review_status, created_at desc);
create index if not exists idx_ai_exercises_user on public.ai_generated_exercises(user_id, created_at desc);

alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.error_notebook enable row level security;
alter table public.ai_generated_exercises enable row level security;

create policy "ai conversations self read" on public.ai_conversations for select using (auth.uid()=user_id);
create policy "ai conversations self insert" on public.ai_conversations for insert with check (auth.uid()=user_id);
create policy "ai conversations self update" on public.ai_conversations for update using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "ai messages self read" on public.ai_messages for select using (auth.uid()=user_id);
create policy "ai messages self insert" on public.ai_messages for insert with check (auth.uid()=user_id);
create policy "error notebook self read" on public.error_notebook for select using (auth.uid()=user_id);
create policy "error notebook self insert" on public.error_notebook for insert with check (auth.uid()=user_id);
create policy "error notebook self update" on public.error_notebook for update using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "ai exercises self read" on public.ai_generated_exercises for select using (auth.uid()=user_id);

revoke insert, update, delete on public.ai_generated_exercises from anon, authenticated;
