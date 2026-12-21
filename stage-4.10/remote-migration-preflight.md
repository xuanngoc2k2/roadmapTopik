# Remote Migration Preflight

## Target

- Project ref: `pzloihvuvqkbwnclkhlz`
- Project name: `topik-ii-staging`
- Project URL: `https://pzloihvuvqkbwnclkhlz.supabase.co`
- Region: `ap-southeast-2`
- Project status: `ACTIVE_HEALTHY`
- CLI: Supabase CLI `3.6.0`

## Project identity

- `.env.local` uses the new staging URL and a configured publishable key.
- The previous project URL is absent from `.env.local`.
- Supabase CLI is linked to `pzloihvuvqkbwnclkhlz`.
- Project list resolves the linked project as `topik-ii-staging`.
- Previous project `gohhwhlrxspqpegjjiie` is linked neither locally nor as the current target.
- The project name and URL/ref are consistent, but the CLI reports the environment classification as `production`; no deploy is permitted in this phase.

## Migration history

- Remote migration history is empty for all local migration filenames.
- Local migrations compared:
  - `202612110001_stage2.sql`
  - `202612110002_stage2_hardening.sql`
  - `202612110003_gamification.sql`
  - `202612110004_ai_tutor.sql`
  - `202612120001_migration_remediation.sql`
- Dry-run `db push --dry-run --linked` lists all five migrations and reports `upToDate=false`, with no destructive action performed.

## Remote schema

- A read-only public-schema dump completed successfully.
- The dump contains the default public schema setup only.
- No application tables, policies, functions or triggers were found.
- No unexpected existing application objects or user data structures were identified.

## Migration review result

- Read-only shadow schema setup stopped while applying `202612110001_stage2.sql`.
- PostgreSQL reports a syntax error in `public.submit_assessment` at the `end;` block terminator, which should be `end if;`.
- Historical migrations were not modified or repaired.
- Stage 4.9 remediation migration was not deployed.

## Final pre-deployment decision

`NEEDS_REVIEW` — staging identity and baseline are consistent, but migration-history baseline and a syntax defect in the first historical migration prevent deployment.
