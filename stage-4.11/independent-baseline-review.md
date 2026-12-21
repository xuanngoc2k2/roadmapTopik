# Independent Baseline Migration Review

## Scope

Independent review of five original migrations and the separate corrected baseline copy. No remote SQL or deployment was performed.

## Original migration findings

- All original files remain unchanged byte-for-byte and are archived under `stage-4.11/archive/original-migrations-20261212/`.
- Migration 001 has one confirmed standalone `end;` at line 295. In the `if p_skill='writing' ... else` block it must be `end if;`.
- The five migrations have the expected dependency order: core schema, hardening, gamification, AI tutor, remediation.
- No duplicate application table definitions were found across the migration set.
- No destructive `DROP TABLE`, `TRUNCATE`, database reset or `DELETE FROM` migration statement was found.

## Schema and ownership review

- Core tables use foreign keys from user-owned data to `auth.users`.
- RLS is enabled on application-owned tables and policies generally use `auth.uid()` ownership checks.
- Migration 4.9 adds cross-table AI conversation ownership for AI message insert/select.
- Review-session and review-item policies enforce session ownership for read/write/delete.
- Gamification and assessment mutation is restricted by RPC grants and direct table mutations are revoked from client roles.

## SECURITY DEFINER review

- `submit_assessment` and `process_gamification_event` are SECURITY DEFINER and must continue to validate auth, lesson, skill, event and idempotency server-side.
- `get_user_progress` is SECURITY DEFINER and compares requested user with `auth.uid()`.
- `handle_new_user` is SECURITY DEFINER and is invoked only by an auth trigger.
- Public/anon execution is revoked for sensitive RPC entry points.

## Idempotency and rollback

- Gamification event and XP transaction tables use unique `(user, idempotency_key)` constraints.
- The remediation migration includes pre-constraint compatibility checks that stop rather than rewrite incompatible rows.
- The baseline has no destructive rollback script; rollback should be a separate reviewed forward migration or approved restore process, not SQL repair.
- Never use migration repair to mark missing remote migrations as applied.

## Project identity evidence

Supabase Dashboard confirms project name `topik-ii-staging`, ref `pzloihvuvqkbwnclkhlz`, organization `topik-ii-platform`, Sydney region, Healthy status and no migrations.
The inspected Dashboard General settings page does not expose a formal staging/production environment field. Supabase CLI continues to report `environment=production`.

## Corrected baseline conclusion

A separate copy with only `end if;` at the confirmed location executed successfully in a disposable local Supabase database and created 24 public tables, 38 RLS policies, 5 reviewed RPC functions and 7 non-internal triggers.

This result is not remote proof.

## Independent decision

`BLOCKED`

Reasons:

1. Dashboard independently confirms project identity, name and organization, but no formal environment designation field is available.
2. Supabase CLI still reports `environment=production`, and this explicit classification remains ambiguous.
3. Remote migration history and remote deployment compatibility remain unresolved.
4. Successful local corrected-baseline execution does not override environment or migration-history safety gates.
