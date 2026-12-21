# Migration Strategy Decision

## Decision

Use a **corrected staging bootstrap baseline migration set**, not migration repair and not a database reset.

Historical files remain immutable in `supabase/migrations/` and in the archive. A new bootstrap directory or a reviewed consolidated baseline may contain the corrected schema for a fresh database. It must be validated locally before the first staged deployment.

## Why this is safest

- The remote schema and migration history are empty, so replaying historical migrations is not an existing-data migration problem.
- Rewriting the original historical filename would conceal that it was not the file actually executed and would break audit provenance.
- Supabase migration repair must not be used to mark unapplied migrations as applied.
- A reset is unnecessary and forbidden because the staging database is empty, but using reset as a bootstrap shortcut would obscure the migration history and is excluded.
- A separate corrected bootstrap preserves original history and provides a documented future production baseline.

## Not selected

- **Do not** edit `supabase/migrations/202612110001_stage2.sql` as a historical repair.
- **Do not** use `migration repair`.
- **Do not** reset either the staging or production database.
- **Do not** mark remote migrations as applied.
- **Do not** deploy directly until project classification is independently confirmed.

## Future production delivery

The same schema should be produced by replaying or consolidating the corrected baseline, with a new migration history that reflects exactly what was executed. The original archive remains evidence of the pre-bootstrap source state.
