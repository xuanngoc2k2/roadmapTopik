# Human Review Workflow Specification

## Statuses

- `PENDING_REVIEW`: feedback has not started.
- `IN_REVIEW`: a named reviewer is actively reviewing the item.
- `REVIEWED_ACCEPTED`: a valid qualified review was recorded and accepted.
- `REVIEWED_NEEDS_MODIFICATION`: a review needs a corrected proposal before approval.
- `REJECTED`: the proposed correction was rejected with explanation.
- `NEEDS_MORE_EVIDENCE`: source or context evidence is required.

## Transition rules

Every transition must append a status-history record containing:

- issue_id
- reviewer_id
- timestamp (ISO 8601)
- from_status
- to_status
- reason

AI processes may import or validate feedback but may never transition an issue to `REVIEWED_ACCEPTED` or `REVIEWED_NEEDS_MODIFICATION`. AI must not mark native review complete.

## Approval gate

No correction can reach curriculum content until:

1. Feedback passes schema and identity validation.
2. A human reviewer supplies a qualified reviewer ID and qualification.
3. The verdict is `MODIFY` or `ACCEPT` as applicable.
4. An approver records explicit approval with timestamp.
5. The correction passes JSON schema and answer-key validation.

## Duplicate/conflict protection

- Duplicate feedback for the same issue, lesson, reviewer, and review date is rejected.
- Conflicting decisions for the same issue require a second reviewer or explicit resolution record.
- Unknown issue IDs and lesson IDs are rejected.
