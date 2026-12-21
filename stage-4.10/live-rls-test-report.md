# Live RLS Test Report

## Status

BLOCKED — no live RLS tests executed.

## Required tests

- AI message insert/select with the owning user.
- Cross-user AI message INSERT, SELECT, UPDATE, and DELETE attempts where applicable.
- Review-session owner read/insert/update/delete.
- Cross-user review-session and review-item access.
- Review-session completion/abandonment transition protection.
- Confirm ordinary authenticated sessions, not service-role credentials, are used.

## Blocker

Supabase CLI authentication and staging project verification were not available, so no database session or test account could be created or used safely.
