# Manual Supabase Setup Guide

1. Create a Supabase project or staging project.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Do not place `SUPABASE_SERVICE_ROLE_KEY` in browser code.
5. Apply `202612110001_stage2.sql` in the Supabase SQL editor.
6. Apply `202612110002_stage2_hardening.sql` after the Stage 2 migration.
7. Configure auth redirect URLs, including `/auth/callback`.
8. Run two-user RLS tests and assessment RPC tests.
9. Only use staging credentials for curriculum testing.
