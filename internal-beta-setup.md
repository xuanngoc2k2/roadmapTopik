# Internal Beta Setup

## Required environment variables

### Supabase

- `NEXT_PUBLIC_SUPABASE_URL`: public HTTPS Supabase project URL.
- `SUPABASE_URL`: server-side migration/import URL, optional if NEXT_PUBLIC URL is used.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only key for trusted migrations/import jobs only. Never expose through `NEXT_PUBLIC_`.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: public publishable key. Never treat it as a server-only secret.

### AI provider

- `AI_PROVIDER`: `mock` for development or the provider name for real inference.
- `AI_PROVIDER_URL`: OpenAI-compatible chat-completions endpoint.
- `AI_MODEL`: provider model name.
- `AI_API_KEY`: preferred server-only provider key.
- `OPENAI_API_KEY`: alternative provider key.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Do not commit `.env.local` or provider credentials.
3. Create a separate Supabase staging project.
4. Apply migrations in numeric order: 001 Stage 2, 002 hardening, 003 gamification, 004 AI tutor.
5. Configure auth redirect `/auth/callback` for local and staging origins.
6. Create two test users and verify cross-account isolation.
7. Set `AI_PROVIDER=mock` until real credentials and provider testing are approved.
8. Run `npm run build`, `npm run beta:audit`, and browser smoke tests.

## Current environment status

Supabase and AI credentials are unavailable in the workspace. Live registration, RLS, persistence, concurrency, real provider response, and user-isolation tests remain BLOCKED.
