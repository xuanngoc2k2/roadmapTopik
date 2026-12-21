# Project Identity Verification

## Supplied identity

- Project Ref: `gohhwhlrxspqpegjjiie`
- Region supplied: `ap-south-1`
- Project name: `topik-ii-platform-staging`
- Organization: `topik-ii-platform`
- Organization ref: `vjjqzqhxvkobghyivytx`
- Status: `ACTIVE_HEALTHY`

## Dashboard evidence

Supabase Dashboard confirmed the project name and organization in the observability and project navigation context.
The project settings/navigation identify ref `gohhwhlrxspqpegjjiie` and name `topik-ii-platform-staging`.

## Distinction from existing project

- Existing project: `topik-ii-staging`
- Existing ref: `pzloihvuvqkbwnclkhlz`
- Existing region: `ap-southeast-2`

The two projects are distinct by ref and name.

## `.env.local` discrepancy

The current `.env.local` points to `pzloihvuvqkbwnclkhlz`, not `gohhwhlrxspqpegjjiie`.
Historical build artifacts under `.next/` contain the older `gohhwhlrxspqpegjjiie` URL and publishable key. These are stale build outputs and do not establish the current `.env.local` configuration.

No `.env.local` modification was made.

## Migration and schema state

A read-only remote migration-history check found no remote migrations for the five local migration files.
A read-only public-schema dump completed and contained 63 lines of default public-schema setup only.
No application tables, policies, functions or triggers were found in the public dump.

## Suitability

The project is suitable as a dedicated staging candidate because:

- The project name explicitly identifies it as staging.
- The ref is distinct from the existing project.
- The project belongs to the intended organization.
- It is healthy.
- It has no detected application schema or migration history.

The CLI still reports `environment=production` on migration commands. This is a CLI classification/identity ambiguity and should not be treated as formal staging designation. It does not invalidate the verified project identity.

## Final decision

`STAGING_PROJECT_IDENTITY_VERIFIED`
