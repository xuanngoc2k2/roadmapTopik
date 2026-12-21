# Staging Project Verification

## Project identity

- Project ref: `pzloihvuvqkbwnclkhlz`
- Project URL: `https://pzloihvuvqkbwnclkhlz.supabase.co`
- Supabase CLI project name: `topik-ii-staging`
- Project status: `ACTIVE_HEALTHY`
- Region: `ap-southeast-2`

## Local environment verification

- `NEXT_PUBLIC_SUPABASE_URL` is set to the new staging URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is set in `.env.local`.
- Secret values were not recorded in this report.
- The previous project URL is not present in `.env.local`.

## CLI linking

- CLI is authenticated.
- Supabase CLI is linked to `pzloihvuvqkbwnclkhlz`.
- Supabase CLI project name resolves to `topik-ii-staging`.
- The previous project `gohhwhlrxspqpegjjiie` is no longer the linked project.

## Migration and schema baseline

- Remote migration history is empty for all five local migrations.
- Public-schema dump contains only default Supabase public-schema setup.
- No application tables, policies, functions or triggers were found in the dumped public schema.
- No evidence of unexpected application objects or existing user data was found.

## Dry-run result

- `supabase db push --dry-run --linked` would push all five local migrations.
- Read-only remote shadow-diff setup stopped at migration `202612110001_stage2.sql`.
- The historical migration has invalid PL/pgSQL syntax: `end;` is used where `end if;` is required in the assessment submission function.

## Strict decision

`NEEDS_REVIEW` — the project identity and fresh empty public-schema baseline are consistent with staging, but deployment is blocked by a syntax error in a historical migration. The historical migration must not be modified or repaired as part of this stage.
