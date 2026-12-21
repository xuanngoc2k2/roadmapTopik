# AI Security Report

- Provider API keys are read only in server Route Handler code.
- Browser code sends only the message and relevant lesson context.
- Other users' lesson progress and profile data are not included.
- Request and lesson-context inputs are Zod-validated.
- Rate limiting limits repeated requests per forwarded IP in the server process.
- Provider/model configuration is replaceable.
- Error notebook and AI conversations use RLS in the Supabase migration.
- Live RLS isolation and provider security tests remain BLOCKED without credentials.
