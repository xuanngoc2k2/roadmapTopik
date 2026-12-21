# Gamification Database Migration Report

Migration: `supabase/migrations/202612110003_gamification.sql`

- Reuses profiles, study_streaks, user_achievements, and lesson progress.
- Adds xp_transactions, gamification_events, and daily_goals.
- Uses idempotency keys.
- Enables RLS and revokes direct writes.
- Live SQL execution and concurrency: BLOCKED.
