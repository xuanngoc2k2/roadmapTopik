# Data Integrity Audit

## Foreign keys

- User-owned records reference `auth.users(id)` with cascade delete.
- Course content is separated by course, phase, lesson, section, exercise and question foreign keys.
- Progress references a lesson and user with cascade behavior.
- AI messages reference conversations and users.
- Gamification events and transactions reference users.

## Unique constraints

- Courses slug.
- Learning phases: course/phase and course/day ranges.
- Daily lessons: course/day.
- Lesson sections: lesson/skill.
- Exercise skill index: lesson/skill.
- Progress: user/lesson.
- Vocabulary progress: user/vocabulary.
- User achievements: user/achievement.
- XP transactions: user/idempotency key.
- Gamification events: user/idempotency key.
- Daily goals: user/goal date.
- Error notebook: user/lesson/question.

## Check constraints

- Daily lesson day 1–142.
- Total XP non-negative.
- Assessment scores 0–100.
- Vocabulary mastery 0–100.
- XP transaction XP non-negative.
- AI role values restricted.
- AI error category/review status restricted.

## Missing constraints/findings

- `study_streaks.current_streak` and `longest_streak` have no non-negative checks.
- `daily_goals` progress columns have no non-negative checks or upper-target checks.
- Gamification event activity date nullable; RPC currently ignores client date and uses Vietnam timezone.
- Lesson `status='locked'` can exist but trigger/progress initialization should ensure Day 1 unlock only.
- Assessment attempts preserve every submission, but there is no attempt rate or duplicate submission key; database uniqueness relies on progress idempotency rather than attempt idempotency.
- AI messages do not verify conversation ownership in a constraint; RLS insert policy is incomplete.

## Lesson completion consistency

- Completion requires all seven section flags in `submit_assessment`, so it is sequentially gated.
- `v_was_completed` prevents repeated lesson XP, but assessment attempts can still be recorded repeatedly.
- Seeded exercise/question coverage may make full completion impossible for many skills.

## Streak consistency

- Migration 001 uses database `current_date`, potentially server timezone-dependent.
- Migration 003 uses `(now() at time zone 'Asia/Ho_Chi_Minh')::date`.
- These should be consolidated into one authoritative streak implementation.

## Remote status

Live row behavior, cascade behavior and constraint enforcement are not verified.
