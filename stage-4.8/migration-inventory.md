# Migration Inventory

## Static inventory

| Migration | Purpose | Tables / objects | Dependencies and risks |
|---|---|---|---|
| `202612110001_stage2.sql` | Core course, progress, unlock, assessment, RLS | courses, learning_phases, daily_lessons, lesson_sections, vocabulary, grammar, exercises, questions, profiles, user_lesson_progress, assessment_attempts, user_vocabulary_progress, study_streaks, user_achievements; 3 RPCs; auth trigger | Creates baseline and seeds 142 lesson shells. It also adds assessment/XP/streak logic. It depends on `auth.users` and `pgcrypto`. |
| `202612110002_stage2_hardening.sql` | Harden profile writes, updated-at triggers, RPC grants | Alters profiles and mutable tables; creates `set_updated_at`; adjusts policies/grants | Depends on Stage 2 functions/tables existing. Profile update privileges must be validated. |
| `202612110003_gamification.sql` | XP events, daily goals, streak/achievement integration | xp_transactions, gamification_events, daily_goals; `process_gamification_event` RPC | Depends on profiles, study_streaks, user achievements, lesson progress and assessment attempts. It duplicates streak updates in a separate timezone-aware path. |
| `202612110004_ai_tutor.sql` | AI conversations, messages, error notebook, generated exercises | ai_conversations, ai_messages, error_notebook, ai_generated_exercises | Depends on auth users and existing RLS conventions. `ai_messages` INSERT ownership is insufficient. |

## Tables by migration

- Stage 2: 14 tables.
- Hardening migration: no new application table; modifies privileges/triggers/policy.
- Gamification: 3 new tables.
- AI tutor: 4 new tables.

## Functions and RPCs

- `handle_new_user()` — SECURITY DEFINER; creates profile, streak, and Day 1 progress.
- `get_user_progress(uuid)` — SECURITY DEFINER; own-user check.
- `submit_assessment(integer, text, jsonb)` — SECURITY DEFINER; assesses, awards XP/streak/next-day unlock.
- `set_updated_at()` — SECURITY INVOKER trigger function.
- `process_gamification_event(text, text, integer, date, jsonb)` — SECURITY DEFINER; validates lesson/quiz/activity state and awards XP.

## Identified migration risks

1. Migration 001 uses `current_date` for study streak updates, while Migration 003 uses `Asia/Ho_Chi_Minh`.
2. Migration 003 validates `p_event_key` server-side but still accepts `p_activity_date`; the RPC ignores it and uses its own timezone value, which is safe but may leave API parameter confusion.
3. Migration 004 lacks a cross-table ownership check for `ai_messages.conversation_id`.
4. Migration 001 may not satisfy assessment completion for generated lessons because exercise/answer coverage is not sufficient; live/seeded SQL behavior requires validation.
5. Migration 004 does not create DELETE policies for user-owned mutable records; this may be intentional, but the requirement scope should be decided explicitly.
