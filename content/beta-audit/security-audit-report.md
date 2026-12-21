# Security Audit Report

- Provider key exposure in browser: PASS static.
- Supabase service-role key exposure in browser: PASS static.
- RLS migration presence: static PASS.
- Live RLS isolation: BLOCKED.
- XP/progress direct mutation: server RPC/revoke patterns present.
- Live authorization: BLOCKED.
- Input schema validation: implemented at assessment, gamification and AI routes.
