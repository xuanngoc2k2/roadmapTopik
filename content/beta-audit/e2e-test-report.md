# End-to-End Test Report

## Local route smoke tests

- Mock AI Tutor: PASS — response schema and development labels received.
- Invalid assessment payload: PASS — HTTP 400-style JSON response returned.
- Progress fallback: PASS — no Supabase credentials, local progress returns `configured: false` and is clearly non-authoritative.
- Valid/incorrect quiz submission: MOCKED — development-only adapter calculated 0/33/100 according to available answer indices and did not synchronize progress.

## Live end-to-end learner journey

BLOCKED — requires Supabase credentials and separate test users.

| Flow | Classification |
|---|---|
| registration | NOT_TESTED |
| login | NOT_TESTED |
| learningPath | MOCKED_STATIC |
| day1SevenActivities | MOCKED_STATIC |
| answerSubmission | MOCKED_AND_SMOKE_TESTED |
| finalQuiz | MOCKED_AND_SMOKE_TESTED |
| xp | NOT_TESTED_LIVE |
| streak | NOT_TESTED_LIVE |
| unlocking | NOT_TESTED_LIVE |
| refreshResume | LOCAL_STORE_TESTED |
| dashboard | STATIC_PASS |
| aiTutor | MOCKED_SMOKE_TESTED |
| writing | NOT_TESTED_LIVE |
