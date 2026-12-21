# Environment Isolation Report

## Existing project state

- Existing project: `topik-ii-staging`
- Existing ref: `pzloihvuvqkbwnclkhlz`
- Existing organization: `topik-ii-platform`

This project will not be modified or used as the fallback staging target unless explicitly reauthorized.

## New staging project

- Expected name: `topik-ii-platform-staging`
- Ref: pending user creation
- URL: pending user confirmation
- Publishable key: pending user confirmation
- Service-role key: never store in `.env.local` or repository

## Environment separation

Use only these browser/public variables for the new project:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Keep server-only credentials separate and never prefix them with `NEXT_PUBLIC_`.

After the new project is confirmed, update only `.env.local` to point to the new staging URL/key. Do not copy production credentials into staging configuration.

## Strict stop conditions

- Do not run `npx supabase link` before identity confirmation.
- Do not run remote SQL or migration push.
- Do not reset or repair either project.
- Do not update frozen curriculum.
