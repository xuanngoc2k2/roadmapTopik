# Curriculum Versioning Specification

## Frozen baseline

- Frozen version: `curriculum-freeze-20261211-v1`
- Parent version for future corrections: same frozen version.
- The frozen version is immutable.

## New version metadata

A new version is created only after approved corrections pass validation and must include:

- version_id
- parent_version
- created_at
- changed_lesson_ids
- approved_correction_ids
- reviewer_information
- validation_results
- release_status

## Release states

- `DRAFT`: staged corrections only.
- `VALIDATION_FAILED`: correction or data integrity failure.
- `READY_FOR_RELEASE`: validation passed and approvals complete.
- `RELEASED`: explicitly deployed after authorization.

## Comparison and rollback

A version comparison must report per-field before/after values, checksums, changed lesson IDs, and no unrelated changes. Rollback restores the parent version snapshot and never overwrites reviewer feedback records.
