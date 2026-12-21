# Staging Setup Guide

## Project name

Create manually in Supabase Dashboard:

- Project name: `topik-ii-platform-staging`
- Organization: `topik-ii-platform`
- Region: Singapore / Southeast Asia if available

## Manual creation steps

1. Open Supabase Dashboard and select organization `topik-ii-platform`.
2. Create a new project using the second Free-plan project slot.
3. Set the project name exactly to `topik-ii-platform-staging`.
4. Select Singapore / Southeast Asia when offered.
5. Choose a database password and store it only in a password manager or secret store.
6. Wait until Dashboard reports the project healthy.
7. Record the Project Ref from the project URL and Project Settings.
8. Record the organization ref, region and Dashboard status.
9. Do not copy service-role keys into the repository or reports.
10. Do not link the project in Supabase CLI until the four identity fields are verified.

## Required values to provide back

- Project Ref
- Organization name/ref
- Region
- Dashboard status
- Project URL

## After project creation

The user must confirm identity before any CLI link or environment update:

1. Relink CLI to the new project only.
2. Verify project name/ref/organization/region.
3. Inspect remote migration history.
4. Confirm public schema baseline.
5. Prepare a dry-run only.

No deployment is permitted in Stage 4.13.
