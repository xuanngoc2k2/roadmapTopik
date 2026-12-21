# Project Environment Decision

## Project identity

- Project name: `topik-ii-staging`
- Project ref: `pzloihvuvqkbwnclkhlz`
- Organization: `topik-ii-platform` (`vjjqzqhxvkobghyivytx`)
- Region: `ap-southeast-2`
- Dashboard status: Healthy
- Dashboard owner/member: `xuanngoc2k2@gmail.com`, Owner

## Owner confirmation

No explicit project-owner confirmation was received in this stage.
The project name and dashboard identity are consistent with staging, but project naming alone is insufficient.
Real user data and production traffic were not independently confirmed absent.

## Remote state evidence

- Read-only migration history is empty for all five local migrations.
- The public schema dump previously showed no application tables.
- No remote SQL or migration deployment was executed in this stage.

## Decision

`SEPARATE_STAGING_PROJECT_REQUIRED`

The safest strategy is to create a separate, explicitly named staging project and leave `pzloihvuvqkbwnclkhlz` untouched unless the owner subsequently supplies independent staging authorization.
