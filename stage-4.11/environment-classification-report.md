# Environment Classification Report

## Project identity

- Name: `topik-ii-staging`
- Ref: `pzloihvuvqkbwnclkhlz`
- URL: `https://pzloihvuvqkbwnclkhlz.supabase.co`
- Status: `ACTIVE_HEALTHY`
- Region: `ap-southeast-2`
- Organization: `vjjqzqhxvkobghyivytx`

## CLI evidence

Supabase CLI project metadata resolves the linked project by both name and ref. Project list marks the project linked and active/healthy.
The CLI also reports `environment=production` during migration and schema commands.

## Interpretation

- The `topik-ii-staging` name is strong local identity evidence, but CLI `environment=production` is an explicit safety classification and cannot be treated as merely cosmetic.
- The CLI output does not expose a staging/production setting as a project-level metadata field in the project list response.
- No dashboard/billing/project-settings API was available in this environment, so dashboard intent and explicit billing configuration could not be independently verified.

## Safety decision

STOP: do not bypass or suppress the CLI warning. The project appears dedicated to staging from its name, ref, and creation context, but dashboard environment intent remains unconfirmed. Remote deployment must remain blocked until the dashboard/project owner confirms this is a disposable testing environment.
