# Internal Inconsistency Analysis

## ISSUE-0002 — Reading Vietnamese field

### Conflicting data
- `reading.passageKorean`: original Korean reading passage.
- `reading.passageVietnamese`: a production/process note describing that the passage was compiled by the project.

### Assessment
- Factual conflict: the field is not a Vietnamese translation; this is a learner-facing content inconsistency.
- Stylistic conflict: any wording choice remains to the reviewer.
- Affected fields: `reading.passageVietnamese`, potentially the learner UI and reading translation display.
- Learning objective: the passage itself and comprehension questions may remain unchanged; the missing translation is the affected feature.

### Evidence required
- A qualified Korean/Vietnamese reviewer to approve an accurate original Vietnamese translation.
- No source reference is required for an original passage, but source ownership/licensing should remain documented.

## Recommended status
- Do not modify automatically.
- Preserve the original Korean passage until the reviewer supplies an approved translation.