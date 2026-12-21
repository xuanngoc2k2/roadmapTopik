# Final Migration Review

## Scope

Migration reviewed: `supabase/migrations/202612120001_migration_remediation.sql`
Intended target: Supabase project ref `pzloihvuvqkbwnclkhlz` (`topik-ii-staging`).
Previous project `gohhwhlrxspqpegjjiie` is excluded.

## Dependency order

The reviewed remediation assumes these migrations exist in dependency order:

1. `202612110001_stage2.sql`
2. `202612110002_stage2_hardening.sql`
3. `202612110003_gamification.sql`
4. `202612110004_ai_tutor.sql`

## Reviewed assumptions

- Tables `courses`, `daily_lessons`, `user_lesson_progress`, `assessment_attempts`, `profiles`, `study_streaks`, `daily_goals`, `gamification_events`, `xp_transactions`, `ai_conversations`, `ai_messages`, `auth.users`, and `user_achievements` exist.
- The migration must stop on incompatible streak or daily-goal rows instead of rewriting data.
- Review-session tables may be created safely with `create table if not exists`.
- Existing foreign keys and policies follow the baseline migration names.
- The migration uses `Asia/Ho_Chi_Minh` server-side for learning dates and streak calculations.

## Data-risk review

- No `DROP TABLE`, `TRUNCATE`, `DELETE FROM`, database reset, or curriculum rewrite appears in the migration.
- It replaces the two relevant RPC definitions and AI message policies.
- It adds constraints and can stop deployment if existing rows violate them.
- It creates review-session tables and RLS policies.
- It creates an assessment coverage snapshot table but does not claim full 142-lesson per-skill question coverage.

## Pre-deployment blocker

Stage 4.11 found an unresolved syntax defect in the historical Stage 2 migration. The historical migration remains immutable. A corrected staging bootstrap baseline requires review, and the CLI still classifies the staging project as production.

Pre-deployment decision: `BLOCKED` until migration strategy and project environment classification are resolved.
