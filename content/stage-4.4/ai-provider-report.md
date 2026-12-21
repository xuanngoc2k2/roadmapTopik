# AI Provider Report

## Provider test status

- Live provider inference: BLOCKED — no AI API key configured.
- Mock response: TESTED locally.
- Structured response validation: IMPLEMENTED and TESTED locally.
- Timeout/abort behavior: IMPLEMENTED; live timeout test BLOCKED.
- Retry UI: IMPLEMENTED as user resubmission; automatic provider retry NOT_IMPLEMENTED.
- Provider key exposure: server-only environment variables.

## Supported providers

The implementation uses an OpenAI-compatible chat completions interface. A real provider can be selected by environment variables without changing browser UI code.
