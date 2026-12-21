# RPC Security Audit

## RPC inventory

| RPC | Security mode | Search path | Authorization | Idempotency | Findings |
|---|---|---|---|---|---|
| `handle_new_user()` | SECURITY DEFINER | public | Auth trigger only | conflict-safe inserts | Trigger adds Day 1 and profile/streak records. |
| `get_user_progress(uuid)` | SECURITY DEFINER, STABLE | public | `p_user_id = auth.uid()` | read-only | Good owner check. Legacy RPC execution privilege must be confirmed. |
| `submit_assessment(integer,text,jsonb)` | SECURITY DEFINER | public | auth user; previous lesson check | repeat XP guard and assessment history | Strong server authority, but seeded exercise coverage may prevent completion. Writing and many skills are weakly validated. |
| `set_updated_at()` | SECURITY INVOKER | public | trigger | not applicable | Safe trigger helper. |
| `process_gamification_event(...)` | SECURITY DEFINER | public | auth user; server state validation | unique user/idempotency key | Strong direction, but streak and XP interactions overlap with Migration 001. |

## Privilege findings

- Migration 001 and 002 revoke direct writes and grant only authenticated execute for two Stage 2 RPCs.
- Migration 002 and 003 revoke/ grant RPC privileges explicitly.
- Anonymous execution is revoked for Stage 2 and gamification RPCs.
- The exact remote role privilege state is not live-verified.

## Risk findings

### High

- Duplicate streak updates: `submit_assessment` updates streak using `current_date`; `process_gamification_event` uses a timezone-aware date. One operation can update the streak twice or create inconsistent timezone boundaries.
- Migration 001 `submit_assessment` may award lesson XP and also gamification RPC awards separate XP; idempotency keys must prevent duplicate gamification events but cross-RPC accounting should be defined explicitly.

### Medium

- Writing score currently passes based on text length only, not a server rubric.
- Non-quiz skills depend on question coverage. If no questions exist for a lesson/skill, score is zero and the section cannot pass.
- `p_metadata` is not a trusted score source for gamification achievements; the gamification RPC now looks up a recorded quiz score for high_quiz, which is preferable, but remote migrations must confirm.
- `process_gamification_event` rejects `review_session` until a server review record exists; no such record RPC is currently present, so this event category is incomplete.

## Live verification status

RPC privilege and behavior are statically inspected only. No live SQL or authentication session was used.
