# Project Identity Evidence

## Dashboard evidence

Supabase Dashboard project settings confirm:

- Project name: `topik-ii-staging`
- Project ref/ID: `pzloihvuvqkbwnclkhlz`
- Project URL: `https://pzloihvuvqkbwnclkhlz.supabase.co`
- Region: `ap-southeast-2` (Oceania / Sydney)
- Organization ref: `vjjqzqhxvkobghyivytx`
- Organization page title: `topik-ii-platform`
- Project owner/member: `xuanngoc2k2@gmail.com`, role Owner
- Status: Healthy
- Dashboard migration card: No migrations
- Postgres: `17.12.0.002`, latest supported version shown

## CLI evidence

- Linked project ref: `pzloihvuvqkbwnclkhlz`
- CLI project name: `topik-ii-staging`
- CLI organization: `vjjqzqhxvkobghyivytx`
- CLI environment classification: `production`

## Environment designation conclusion

The Dashboard proves project identity and shows an explicit project name containing `staging`. It does not expose a separate staging/production environment field in the inspected General settings page.

The user-provided attachment states this project was created for staging, and the Dashboard name agrees with that statement. However, independent evidence for a formal environment designation is not sufficient to overrule the CLI's explicit `production` classification.

## Final identity decision

NOT CONFIRMED under the strict independent-review gate — `BLOCKED`. No project configuration was changed.
