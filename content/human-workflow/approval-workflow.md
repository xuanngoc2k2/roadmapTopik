# Approval Workflow

## 1. Receive feedback

Review feedback is imported only through the validator. The frozen files remain unchanged.

## 2. Validate identity and scope

- issue_id must exist in the deduplicated issue registry.
- lesson_id must exist in the frozen 142-lesson archive.
- reviewer_id and reviewer_qualification are mandatory.
- verdict and approval_status are validated.

## 3. Duplicate/conflict check

The import is rejected if:

- the exact feedback record is duplicated;
- a second reviewer conflicts with an accepted decision;
- a correction is approved while another approved correction targets the same field differently.

## 4. Approval record

Only an explicit approver may create an approved correction record containing:

- correction_id
- issue_id
- lesson_id
- original value
- revised value
- reviewer_id and decision
- approval timestamp
- evidence or reviewer explanation
- rollback instruction

## 5. Apply

No automatic apply script exists in Stage 3.6. Applying a correction requires a separate future stage that copies the frozen lesson, applies only approved fields, validates schema/answer references, compares the backup, and creates a parent-linked version.

## 6. Rollback

Keep the frozen snapshot and the pre-version backup. Rollback restores only the affected lesson files and creates a rollback record.
