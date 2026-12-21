# Progress Sync Test Report

- Zustand is a cache only; Supabase RPC is the server source of truth.
- Progress API uses authenticated user identity and does not accept a client-authoritative completed-day payload.
- Assessment API validates request shape and calls a server RPC.
- Sequential unlock is verified in migration logic from the previous lesson status.
- Duplicate XP is prevented in the hardened RPC logic.
- Live refresh, cross-device, concurrency and RLS tests remain BLOCKED.
