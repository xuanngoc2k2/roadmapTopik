# Review Session Validation Report

- Added review_sessions and review_items with owner-bearing foreign-key relationships.
- Session status uses pending/in_progress/completed/abandoned constraints.
- Items are unique per session and question.
- Owner RLS checks review-session ownership.
- Transition trigger prevents reopening completed or abandoned sessions.
- Live cross-user and transition tests remain pending.
