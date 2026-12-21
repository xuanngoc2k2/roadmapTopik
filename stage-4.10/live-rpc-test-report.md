# Live RPC Test Report

## Status

BLOCKED — no live RPC tests executed.

## Required tests

- `topik_today()` timezone behavior.
- `submit_assessment()` lesson lock, skill validation, score, streak and unlock behavior.
- `process_gamification_event()` authorization and event-key validation.
- Duplicate idempotency returns `xpAwarded=0`.
- Invalid lesson-day and invalid activity payload rejection.
- Daily-goal progress and constraints.
- Concurrency/idempotency behavior.
- Two independent authenticated test accounts.

## Blocker

Live deployment and authenticated database access were not available.
