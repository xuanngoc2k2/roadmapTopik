# Supabase Security Report

- RLS is enabled on all user-specific tables in the migration.
- Private progress tables have auth.uid()-based SELECT policies or direct write revocation.
- The questions table has no browser SELECT policy for correct answers.
- Service-role key is not referenced in browser code.
- Profile XP is protected by migration-time column privileges and hardening policy guidance.
- RPC access is restricted to authenticated users in the hardening migration.

## Remaining live verification
- Apply migrations in a staging project.
- Execute auth and RLS isolation tests with two users.
- Verify profile updates cannot change total_xp.
- Verify concurrent submissions and duplicate completion rewards.
