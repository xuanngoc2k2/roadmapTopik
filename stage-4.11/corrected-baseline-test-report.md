# Corrected Baseline Test Report

## Test environment

- Isolated disposable local Supabase stack.
- The original migration files were not changed.
- The corrected baseline copy is at `stage-4.11/corrected-baseline/supabase/migrations/`.
- The only baseline difference is `202612110001_stage2.sql:295`: `end;` -> `end if;`.

## Migration execution

The corrected copy executed all migrations in order:

1. `202612110001_stage2.sql`
2. `202612110002_stage2_hardening.sql`
3. `202612110003_gamification.sql`
4. `202612110004_ai_tutor.sql`
5. `202612120001_migration_remediation.sql`

## Local schema verification

- Public tables: 24
- Public indexes: 50
- Public RLS policies: 38
- Public functions: 7
- Public constraints: 85
- Non-internal public triggers: 7

Reviewed RPC functions included:

- `get_user_progress`
- `submit_assessment`
- `process_gamification_event`
- `topik_today`
- `validate_review_session_transition`

The reviewed schema also includes the Stage 4.9 review-session tables and migration remediation constraints.

## Scope limitation

This is successful disposable local syntax/schema test evidence only. It does not prove remote compatibility, migration history behavior, live RLS with two users, RPC authorization, or staging intent.

The local stack was stopped after verification.
