# TopikWay

A polished 142-day TOPIK II learning journey for Vietnamese learners targeting Level 3–4.

## Included

- Next.js App Router with React and TypeScript
- Tailwind CSS v4 styling
- Zustand progress store with local persistence
- 142 generated development lesson nodes across 6 learning phases
- Responsive winding learning path with completed, current, and locked states
- Milestone and phase navigation
- Daily lesson interface with seven reusable learning sections
- Retry-friendly quiz feedback and sequential unlock UI
- Clearly labeled sample lesson content

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Supabase setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Apply `supabase/migrations/202612110001_stage2.sql` using the Supabase SQL editor or CLI.
5. Configure `/auth/callback` as an email-auth redirect for local and production origins.

The service-role key must never be exposed to browser code or `NEXT_PUBLIC_` variables.

## Architecture

- `src/data/course.ts`: 142-day course and phase data
- `src/types/course.ts`: course domain types
- `src/store/progress.ts`: persisted client progress state
- `src/components/learning-path.tsx`: reusable learning-map UI
- `src/app/lesson/[day]/page.tsx`: data-driven daily lesson experience

Supabase and server-authoritative unlock validation are implemented for migration and API configuration. Credentials must be supplied locally before authentication and progress can run.
# roadmapTopik
