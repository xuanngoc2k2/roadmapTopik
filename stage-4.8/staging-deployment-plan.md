# Staging Deployment Plan

## Preconditions

- The environment has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- A staging project reference is known outside this report.
- The Supabase CLI is installed and linked before any migration operation.
- No service-role key is needed for the inspection-only steps.
- Migration fixes are resolved before deployment.

## Exact ordered commands

### 1. Authenticate

```bash
supabase login
```

Do not print or commit access tokens.

### 2. Link the staging project

```bash
supabase link --project-ref <STAGING_PROJECT_REF>
```

Confirm the project belongs to the staging environment before continuing.

### 3. Inspect migration history

```bash
supabase migration list --linked
supabase db pull --linked --schema public
```

`db pull` is for inspection and may create local schema artifacts; review the diff before committing anything. Do not reset or drop the database.

### 4. Detect schema drift

```bash
supabase db diff --linked --schema public
```

Compare this output against the migration inventory. Stop if unknown remote objects or conflicting definitions appear.

### 5. Dry-run deployment

```bash
supabase db push --linked --dry-run
```

If the installed CLI does not support `--dry-run`, stop and use an explicit migration plan instead of guessing.

### 6. Apply only after migration fixes and backup approval

```bash
supabase db push --linked
```

Do not use `db reset`, `--data-only`, destructive SQL, or manual remote table drops.

### 7. Inspect deployed schema

```bash
supabase db diff --linked --schema public
supabase migration list --linked
```

Then verify table lists, RLS, policies, grants, functions and triggers through the Supabase SQL editor or CLI with read-only test queries.

## Rollback policy

- No automatic rollback is defined in this stage.
- Stop on migration drift or SQL errors.
- Preserve remote backups and migration history.
- Roll back application code or migration history only through an explicitly approved database procedure.
