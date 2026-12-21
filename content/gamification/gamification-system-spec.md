# Gamification System Specification

## XP

XP is awarded only by the server-side `process_gamification_event` function. Each event requires an idempotency key. The browser receives server values and never sends XP values as authority.

## Levels

Levels are deterministic from centralized thresholds. UI components call `calculateLevel(totalXp)` rather than implementing threshold formulas.

## Streaks

The canonical study timezone is `Asia/Ho_Chi_Minh`. A daily lesson event with date `YYYY-MM-DD` increments the streak only once for each idempotency key and only once for the same calendar date. Consecutive dates increment; missed dates reset to 1.

## Achievements

Achievement unlocks are evaluated server-side. Existing `user_achievements` is the only achievement table. Direct client writes are revoked.

## Daily goals

The goal row is keyed by `(user_id, goal_date)`. XP and progress are updated by server events. The development adapter clearly returns no authoritative synchronization.

## Data source labels

All dashboard values show `Máy chủ` or `Chế độ phát triển` based on the gamification API response.
