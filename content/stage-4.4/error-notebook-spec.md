# Error Notebook Specification

## Stored fields

- user ID (Supabase owner)
- lesson ID
- question ID
- submitted answer
- correct answer when available
- error category
- AI explanation
- review status
- timestamps

## Categories

vocabulary, grammar, reading, listening, writing, question_requirements

## RLS

The `error_notebook` table is user-owned and protected by `auth.uid() = user_id` policies. Repeated notes are prevented by a unique `(user_id, lesson_id, question_id)` constraint.

## Development state

Without Supabase, notes are stored in Zustand local persistence and are clearly labeled as local development data, not server-synchronized progress.
