# Migration Baseline Plan

## Scope

Fresh empty staging database only. No remote deployment or reset is included in this stage.

## Artifacts

- Original migrations archived at `stage-4.11/archive/original-migrations-20261212/`.
- Original SHA-256 checksums recorded in `SHA256SUMS`.
- Original migration filenames remain unchanged under `supabase/migrations/`.

## Bootstrap procedure for a later approved step

1. Confirm dashboard/project identity as an intentional staging environment.
2. Create or designate a separate `baseline/` migration set containing reviewed corrected SQL.
3. Correct only the confirmed `END IF` defect in the baseline copy.
4. Keep Stage 4.9 migration as the terminal remediation migration.
5. Validate the complete baseline in an isolated local Supabase database.
6. Take a pre-bootstrap snapshot/archive.
7. In staging, push only through normal migration deployment.
8. Record the exact migration filename, checksum, applied version and remote result.
9. Run remote schema and live test phases only after deployment.

## Verification requirements before bootstrap

- Remote schema remains empty.
- Remote migration history remains empty.
- CLI project classification warning is resolved or formally accepted by an authorized project owner.
- Corrected baseline SHA-256 values are reviewed and recorded.
- Original migration archive checksums remain unchanged.
- No destructive or reset command is present.

## Future production consistency

Production should receive the same application schema and the Stage 4.9 remediation migration through normal forward migrations. Production-specific environment naming must not change application SQL behavior.
