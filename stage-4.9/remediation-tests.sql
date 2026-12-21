-- Stage 4.9 authored SQL test examples. Not executed against remote Supabase.
-- Replace test users and run only in an isolated staging environment.

-- 1. Streak timezone helper
select public.topik_today();

-- 2. AI message ownership
-- SET LOCAL request.jwt.claim.sub = '<TEST_USER_UUID>';
-- insert ... should fail for another user's conversation.

-- 3. Duplicate gamification event
-- select public.process_gamification_event('reading','test-idempotency-key',1,null,'{}');
-- Re-run; duplicate result must have xpAwarded=0.

-- 4. Invalid daily-goals preflight
select user_id,goal_date,xp_progress,xp_target,lesson_progress,lesson_target,vocabulary_progress,vocabulary_target
from public.daily_goals
where xp_progress<0 or lesson_progress<0 or vocabulary_progress<0
   or xp_progress>xp_target or lesson_progress>lesson_target or vocabulary_progress>vocabulary_target;

-- 5. Assessment coverage
select skill,count(*) filter (where question_count=0) as zero_question_lessons,count(*) filter (where question_count>0) as covered_lessons
from public.assessment_coverage group by skill order by skill;
