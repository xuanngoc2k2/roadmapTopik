# RLS Fix Report

- AI message INSERT now requires the message user ID to match `auth.uid()` and the conversation to belong to the same user.
- AI message SELECT now requires both message ownership and conversation ownership.
- Review session and review item SELECT/INSERT/UPDATE policies enforce the authenticated session owner.
- AI and review RLS behavior has not been executed against live Supabase.
