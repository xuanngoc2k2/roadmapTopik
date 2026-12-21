# Deployment Package Review

## Package state

- Corrected baseline: `stage-4.11/corrected-baseline/supabase/migrations/`
- Stage 4.9 remediation: `202612120001_migration_remediation.sql`
- Original migrations remain archived and byte-for-byte unchanged.
- No migration is authorized for execution in this stage.

## Migration ordering

1. `202612110001_stage2.sql` — corrected copy only
2. `202612110002_stage2_hardening.sql`
3. `202612110003_gamification.sql`
4. `202612110004_ai_tutor.sql`
5. `202612120001_migration_remediation.sql`

## Local verification evidence

- 5/5 migrations applied to an isolated disposable local Supabase stack.
- 24 public tables.
- 50 public indexes.
- 38 RLS policies.
- 85 constraints.
- 7 non-internal triggers.

## Pre-deployment schema verification queries

- Verify remote migration history equals the approved local baseline order.
- Verify public table names match the migration set.
- Verify RLS enabled on application-owned tables.
- Verify sensitive RPC grants and SECURITY DEFINER definitions.
- Verify review-session, assessment-coverage, gamification and daily-goal objects exist.
- Verify no unexpected application objects or user data preexist.

## Backup and recovery

- Preserve the original migration archive and checksum manifest.
- Capture a remote schema dump before deployment.
- Capture migration history before deployment.
- Do not run reset or migration repair.
- Rollback is a separately reviewed forward migration or approved backup restore; no destructive rollback is included.

## Post-deployment test checklist

- Streak timezone boundary.
- Duplicate gamification event/idempotency.
- AI cross-user insert/select/update/delete where applicable.
- Review-session ownership/state transitions.
- Daily-goal constraints.
- RPC authorization.
- Registration/login, progress, unlock, XP, dashboard and session refresh.

No remote deployment or test has been performed.
