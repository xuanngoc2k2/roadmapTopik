# Environment Strategy Comparison

## Option A — designate existing project as staging

Benefits:

- Lower cost and less duplicate infrastructure.
- Reuses the already-created project ref and environment variables.

Risks:

- Existing project metadata/CLI still classify it as production.
- Dashboard has no formal environment field confirming staging.
- Owner confirmation and no-production-traffic evidence are missing.
- Using the project for bootstrapping could contaminate an unintended production environment.

Status: NOT AUTHORIZED.

## Option B — create a separate staging project

Benefits:

- Strongest isolation from possible production traffic or data.
- Clear project name/ref evidence.
- No changes to the existing project.
- Enables staging-only migration history and test accounts.

Costs:

- Additional Supabase project and configuration.
- New environment URL/key setup.
- One-time migration bootstrap and test setup.

Status: RECOMMENDED.

## Decision

Choose Option B. Keep `pzloihvuvqkbwnclkhlz` untouched and create or receive a new staging project ref before deployment work proceeds.
