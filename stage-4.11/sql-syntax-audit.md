# SQL Syntax Audit

## Confirmed defect

Migration: `202612110001_stage2.sql`
Location: `submit_assessment`, inside `else` of `if p_skill='writing'`.

The block contains:

```sql
else
  select count(*) ...;
  ...
  v_score := ...;
end;

v_threshold := case p_skill
```

The standalone `end;` must be `end if;` to terminate the PL/pgSQL IF block. It was not sufficient to assume this was the only problem, so all migrations were examined and the complete set was tested on an isolated local stack.

## Other migration findings

- Migration 001: tables, indexes, seed data, trigger, progress snapshot RPC and assessment RPC parse and nest consistently after correcting the isolated copy's `end;`.
- Migration 002: one dynamic trigger DO block, policy replacement, grants and trigger creation are valid in the local baseline run.
- Migration 003: gamification tables, RLS, idempotency RPC and XP logic are valid in the local baseline run.
- Migration 004: AI Tutor tables, indexes and policies are valid in the local baseline run.
- Migration 4.9: timezone helper, RPC replacements, review tables, RLS policies, coverage table, constraints and transition trigger ran successfully on the isolated local copy.

## Exact validation result

Only one standalone `end;` occurrence was found across all five migrations.
An isolated temporary copy replaced it with `end if;` and local Supabase accepted all five migrations in order:

1. `202612110001_stage2.sql`
2. `202612110002_stage2_hardening.sql`
3. `202612110003_gamification.sql`
4. `202612110004_ai_tutor.sql`
5. `202612120001_migration_remediation.sql`

The original repository migration files were not modified.
