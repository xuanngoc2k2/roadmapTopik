# Migration Remediation Report

## Verified findings

- Streak timezone conflict: confirmed. Forward migration creates `topik_today()` and replaces the assessment and gamification RPC streak date logic.
- Assessment seed coverage: confirmed partial. Frozen JSON structure covers all 142 lessons, but database seed question coverage is not complete.
- AI message ownership: confirmed. Forward migration replaces the insert and read policies with conversation ownership checks.
- Gamification validation: refined in forward migration.
- Review sessions: added forward migration tables and RLS.
- Numeric constraints: preflight checks and conditional constraints added.

## Execution status

- Migration file authored only.
- SQL not executed remotely.
- Remote schema and existing-row compatibility not verified.
- Frozen curriculum unchanged.
