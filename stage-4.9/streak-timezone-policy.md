# Streak Timezone Policy

Business timezone: `Asia/Ho_Chi_Minh`.

- Learning date is defined by `(now() at time zone 'Asia/Ho_Chi_Minh')::date`.
- Consecutive dates add 1; missed dates reset to 1.
- Same-date repeated activity leaves the streak unchanged.
- The remediation migration replaces both assessment and gamification streak logic with `topik_today()`.
- Remote existing streak rows must be checked before constraints are applied.
