# RLS Security Audit

## Static findings

| Table | RLS | SELECT | INSERT | UPDATE | DELETE | Assessment |
|---|---|---|---|---|---|---|
| profiles | Yes | self | trigger/RPC only | self display fields | none | Column-grant interaction needs live verification. |
| courses | Yes | published/auth | none | none | none | Content table expected read-only. |
| learning_phases | Yes | authenticated | none | none | none | Read-only. |
| daily_lessons | Yes | published | none | none | none | Read-only. |
| lesson_sections/vocabulary/grammar/exercises | Yes | published lessons | none | none | none | Read-only. |
| questions | Yes | no policy | revoked | revoked | revoked | Correct answers remain server-only. |
| user_lesson_progress | Yes | self | revoked | revoked | revoked | RPC-only mutation. |
| assessment_attempts | Yes | self | revoked | revoked | revoked | RPC-only mutation. |
| user_vocabulary_progress | Yes | self | self | self | none | Direct client writes may be intended for learned flags, but no delete policy. |
| study_streaks | Yes | self | revoked | revoked | revoked | RPC-only mutation. |
| user_achievements | Yes | self | revoked | revoked | revoked | RPC-only mutation. |
| xp_transactions | Yes | self | revoked | revoked | revoked | RPC-only mutation. |
| gamification_events | Yes | self | revoked | revoked | revoked | RPC-only mutation. |
| daily_goals | Yes | self | revoked | revoked/declared policy but revoked | revoked | Policy plus revoke needs live privilege verification. |
| ai_conversations | Yes | self | self | self | no policy | No DELETE requirement decided. |
| ai_messages | Yes | self | self | no policy | no policy | **Critical risk:** INSERT policy does not verify conversation belongs to the same user. |
| error_notebook | Yes | self | self | self | no policy | Unique `(user_id, lesson_id, question_id)` prevents duplicate learner mistakes. |
| ai_generated_exercises | Yes | self | revoked | revoked | revoked | Read only for authenticated user; server/RPC writer must be introduced later. |

## Policy conflicts

- Migration 001 grants only `display_name, avatar_url` in profiles. Migration 002 repeats profile revoke and column grant. Live verification is required for privilege behavior.
- `ai_messages` needs an `EXISTS` constraint or a server RPC to ensure the conversation belongs to `auth.uid()`.
- Public course content is readable because the policies use published flags and do not expose private question answers.

## Live verification status

Remote RLS behavior is not verified. Migration deployment and a two-user test session are required before this stage can pass live security verification.
