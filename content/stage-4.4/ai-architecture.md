# AI Architecture

## Provider boundary

AI calls run only in `src/app/api/ai-tutor/route.ts`. Browser code receives JSON responses and never receives provider credentials.

## Replaceable provider

The route supports a mock provider and an OpenAI-compatible chat completions endpoint through `AI_PROVIDER_URL`. Provider credentials use `AI_API_KEY` or `OPENAI_API_KEY`.

## Context minimization

Only lesson ID/day/activity/target level and relevant submitted-answer or mistake context are sent. The route does not expose profiles or other users' progress.

## Structured output

Responses are validated with Zod and require a content answer plus optional explanation/correction/generated exercise fields. Malformed provider JSON is rejected.

## Resilience

The route has request JSON validation, lesson-context validation, in-memory rate limiting, 30-second abort timeout, provider error mapping, and loading/error states in the UI.
