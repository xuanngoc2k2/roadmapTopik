# Remediation Test Report

## Executed static checks

- Verified 4 migration files.
- Checked all 142 frozen lesson JSON files for activity structure.
- Verified frozen lesson checksums.
- Parsed migration text for timezone, RLS, constraints and RPC definitions.

## Authored but not executed

- Streak timezone boundary tests.
- Duplicate daily activity tests.
- Cross-user AI message INSERT/SELECT tests.
- XP idempotency/concurrency tests.
- Invalid daily-goal tests.
- Review-session ownership/state-transition tests.
- Assessment coverage database tests.

No SQL was executed against Supabase.
