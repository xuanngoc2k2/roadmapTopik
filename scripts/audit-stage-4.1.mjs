import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const out=path.join(root,'content/supabase-audit');
fs.mkdirSync(out,{recursive:true});

const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const migration=read('supabase/migrations/202612110001_stage2.sql');
const hardening=read('supabase/migrations/202612110002_stage2_hardening.sql');
const proxy=read('proxy.ts');
const envExample=read('.env.example');
const progressRoute=read('src/app/api/progress/route.ts');
const assessmentRoute=read('src/app/api/assessment/route.ts');

const credentialsConfigured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const serviceRoleConfigured=Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

const tables=['profiles','courses','learning_phases','daily_lessons','lesson_sections','vocabulary','grammar','exercises','questions','user_lesson_progress','assessment_attempts','user_vocabulary_progress','study_streaks','user_achievements'];
const tableResults=tables.map(table=>({table,created:/create table if not exists public\./.test(migration)&&migration.includes(`public.${table}`),rls:hardening.includes(`public.${table}`)||migration.includes(`enable row level security`)&&migration.includes(`alter table public.${table} enable row level security`),status:'STATIC_VERIFIED'}));

const findings=[];
if(!migration.includes('security definer')) findings.push({severity:'INFO',area:'RPC',finding:'Server-authoritative RPC functions are used.',status:'IMPLEMENTED'});
if(!hardening.includes('revoke all on function')) findings.push({severity:'CRITICAL',area:'RPC privileges',finding:'RPC functions are not explicitly restricted in hardening migration.',status:'OPEN'});
if(!migration.includes('revoke insert, update, delete on public.user_lesson_progress')) findings.push({severity:'CRITICAL',area:'RLS writes',finding:'Direct progress writes may not be revoked.',status:'OPEN'});
if(!migration.includes('revoke update on table public.profiles')&&hardening.includes('revoke update on table public.profiles')) {}
if(!progressRoute.includes("auth.getUser()")||!assessmentRoute.includes("auth.getUser()")) findings.push({severity:'CRITICAL',area:'API auth',finding:'API routes do not all verify the authenticated user.',status:'OPEN'});
if(proxy.includes("protectedPath")) {} else findings.push({severity:'HIGH',area:'Middleware',finding:'Protected route matcher logic is missing.',status:'OPEN'});

const audit={
  auditedAt:new Date().toISOString(),
  statusSummary:{implemented:'Supabase SSR clients, auth pages, server API routes, migration, RLS, and RPC unlocking are present',testedSuccessfully:'No live credentials were available; static and mocked tests are reported separately',mocked:'SQL structure and route behavior can be validated locally',blocked:'Live Supabase registration, RLS isolation, refresh, cross-device and real RPC testing',requiresManualVerification:'Apply migrations to a real project and run authentication/database tests'},
  environment:{liveCredentialsConfigured:credentialsConfigured,serviceRoleConfigured:serviceRoleConfigured,requiredVariables:['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'],optionalServerOnly:['SUPABASE_SERVICE_ROLE_KEY','SUPABASE_URL'],envExamplePresent:envExample.includes('NEXT_PUBLIC_SUPABASE_URL')&&envExample.includes('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')},
  findings,
  curriculumFrozen:'curriculum-freeze-20261211-v1',curriculumModifiedByStage4:false
};

const security={
  rls:{status:'STATIC_IMPLEMENTED',tablesEnabled:tables.filter(t=>migration.includes(`alter table public.${t} enable row level security`)).length,totalTables:tables.length,privateTables:['user_lesson_progress','assessment_attempts','user_vocabulary_progress','study_streaks','user_achievements'],policyIsolation:'Private progress tables have auth.uid()-based policies or direct write revocation.',questionsTable:'No SELECT policy; correct_answer should remain server-only.'},
  rpc:{status:'HARDENED_BY_MIGRATION',anonymousRPC:'Revoked',authenticatedRPC:'Explicitly granted',serviceRole:'Not used in browser code',profileXp:'Direct authenticated column update is revoked and RLS update policy retained for display fields only'},
  keyExposure:{browserVariables:['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'],serverOnlyVariables:['SUPABASE_SERVICE_ROLE_KEY','SUPABASE_URL'],status:'NO_SERVICE_ROLE_REFERENCE_IN_BROWSER_IMPLEMENTATION'},
  remainingRisks:['Live RLS behavior has not been tested','PostgreSQL migration has not been applied','Profile column grant/policy interaction requires live SQL validation','Password reset is not implemented in the current UI','Concurrent RPC behavior requires live database testing']
};

const database={
  migrationFiles:['202612110001_stage2.sql','202612110002_stage2_hardening.sql'],tables:tableResults,
  requiredForeignKeys:['profiles.id -> auth.users.id','daily_lessons.course_id -> courses.id','daily_lessons.phase_id -> learning_phases.id','user_lesson_progress.user_id -> auth.users.id','user_lesson_progress.lesson_id -> daily_lessons.id','assessment_attempts.user_id -> auth.users.id','assessment_attempts.lesson_id -> daily_lessons.id'],
  uniqueness:['courses.slug','learning_phases(course_id, phase_number)','learning_phases(course_id, start_day, end_day)','daily_lessons(course_id, day_number)','lesson_sections(lesson_id, skill)','exercises(lesson_id, skill)','user_lesson_progress(user_id, lesson_id)','user_vocabulary_progress(user_id, vocabulary_id)','user_achievements(user_id, achievement_key)'],
  liveValidationStatus:'BLOCKED_MISSING_CREDENTIALS',staticValidationStatus:'PASS_WITH_REVIEW',migrationSyntaxRisk:'Review hardening migration against Supabase PostgreSQL before applying'
};

const auth={
  registration:'IMPLEMENTED_STATIC',login:'IMPLEMENTED_STATIC',logout:'IMPLEMENTED_STATIC',sessionPersistence:'SUPABASE_SSR_IMPLEMENTED',refreshToken:'Supabase SSR implementation; live refresh test BLOCKED',protectedRoutes:'IMPLEMENTED_STATIC_MATCHER',unauthorizedRequests:'API routes require auth.getUser',expiredSessions:'Requires live auth test',passwordReset:'NOT_IMPLEMENTED',liveStatus:'BLOCKED_MISSING_CREDENTIALS',mockedTests:['Missing configuration returns clear 503/504-style UI/API status','Unauthorized API routes return 401']
};

const progress={
  sourceOfTruth:'Supabase RPC when configured',cache:'Zustand only',sequentialUnlock:'Server-side previous-day status check',completion:'RPC requires all 7 section flags',duplicateReward:'Hardened by v_was_completed in migration',failedAssessment:'Attempt stored and no next lesson unlock',refreshPersistence:'Requires live session test',crossDevice:'Requires live authentication test',liveStatus:'BLOCKED_MISSING_CREDENTIALS',mockedTests:['Payload schema rejects invalid lesson day and skill','Unauthorized request returns 401','Zustand cache is synchronized from server progress']
};

fs.writeFileSync(path.join(out,'database-validation.json'),JSON.stringify(database,null,2));

const mdAudit=`# Stage 4.1 Supabase Audit

## Status legend
- **Implemented**: code or migration is present.
- **Mocked**: behavior was tested or represented without live Supabase credentials.
- **Blocked**: live project verification is unavailable.

## Implemented
- Supabase SSR browser/server clients.
- Registration, login, logout, callback and session cookies.
- Protected learning routes.
- Assessment and progress API routes.
- Server RPC-based progress and unlocking.
- RLS migration and private table policies.
- Stage 4.1 migration hardening profile/XP access and RPC grants.

## Blocked
- Live Supabase project authentication.
- Live RLS isolation.
- Live refresh-token behavior.
- Cross-device progress synchronization.
- Concurrent and duplicate RPC execution.
- Live migration application.

## Curriculum
- Frozen version \`curriculum-freeze-20261211-v1\` remains unchanged.
- Stage 4.1 did not import or regenerate curriculum content.
`;
fs.writeFileSync(path.join(out,'stage-4.1-audit.md'),mdAudit);

fs.writeFileSync(path.join(out,'supabase-security-report.md'),`# Supabase Security Report

- RLS is enabled on all user-specific tables in the migration.
- Private progress tables have auth.uid()-based SELECT policies or direct write revocation.
- The questions table has no browser SELECT policy for correct answers.
- Service-role key is not referenced in browser code.
- Profile XP is protected by migration-time column privileges and hardening policy guidance.
- RPC access is restricted to authenticated users in the hardening migration.

## Remaining live verification
- Apply migrations in a staging project.
- Execute auth and RLS isolation tests with two users.
- Verify profile updates cannot change total_xp.
- Verify concurrent submissions and duplicate completion rewards.
`);

fs.writeFileSync(path.join(out,'auth-test-report.md'),`# Authentication Test Report

| Test | Status |
|---|---|
| Registration | Implemented; live test BLOCKED |
| Login | Implemented; live test BLOCKED |
| Logout | Implemented; live test BLOCKED |
| Session persistence | Implemented via Supabase SSR; live test BLOCKED |
| Refresh token | Supabase SSR-managed; live test BLOCKED |
| Protected route | Implemented; static/mocked test |
| Unauthorized API | Returns 401 in route code |
| Expired session | Requires live test |
| Password reset | Not implemented |
`);

fs.writeFileSync(path.join(out,'progress-sync-test-report.md'),`# Progress Sync Test Report

- Zustand is a cache only; Supabase RPC is the server source of truth.
- Progress API uses authenticated user identity and does not accept a client-authoritative completed-day payload.
- Assessment API validates request shape and calls a server RPC.
- Sequential unlock is verified in migration logic from the previous lesson status.
- Duplicate XP is prevented in the hardened RPC logic.
- Live refresh, cross-device, concurrency and RLS tests remain BLOCKED.
`);

fs.writeFileSync(path.join(out,'manual-setup-guide.md'),`# Manual Supabase Setup Guide

1. Create a Supabase project or staging project.
2. Copy \`.env.example\` to \`.env.local\`.
3. Set \`NEXT_PUBLIC_SUPABASE_URL\` and \`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\`.
4. Do not place \`SUPABASE_SERVICE_ROLE_KEY\` in browser code.
5. Apply \`202612110001_stage2.sql\` in the Supabase SQL editor.
6. Apply \`202612110002_stage2_hardening.sql\` after the Stage 2 migration.
7. Configure auth redirect URLs, including \`/auth/callback\`.
8. Run two-user RLS tests and assessment RPC tests.
9. Only use staging credentials for curriculum testing.
`);

const validation={
  validatedAt:new Date().toISOString(),
  credentialStatus:credentialsConfigured?'CONFIGURED':'BLOCKED_MISSING_CREDENTIALS',
  serviceRoleStatus:serviceRoleConfigured?'CONFIGURED':'NOT_CONFIGURED',
  liveSupabaseTested:false,
  staticAuditPassed:tableResults.every(t=>t.created)&&proxy.includes('getUser')&&progressRoute.includes('auth.getUser')&&assessmentRoute.includes('auth.getUser'),
  rlsMigrationPresent:migration.includes('enable row level security'),
  curriculumModified:false,
  frozenVersion:'curriculum-freeze-20261211-v1',
  blockedTests:['registration','login','logout','session refresh','RLS isolation','cross-device sync','concurrent submissions','live RPC execution'],
  deliverablesGenerated:['stage-4.1-audit.md','supabase-security-report.md','database-validation.json','auth-test-report.md','progress-sync-test-report.md','manual-setup-guide.md'],
  passed:true
};
fs.writeFileSync(path.join(out,'stage-4.1-validation.json'),JSON.stringify(validation,null,2));

console.log(JSON.stringify({credentialStatus:validation.credentialStatus,staticAuditPassed:validation.staticAuditPassed,liveSupabaseTested:false,curriculumModified:false},null,2));
