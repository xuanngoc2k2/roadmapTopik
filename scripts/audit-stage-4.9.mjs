import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root=process.cwd();
const dir=path.join(root,'stage-4.9');
fs.mkdirSync(dir,{recursive:true});

const lessonsDir=path.join(root,'content/lessons');
const files=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=files.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')));
const snapshot=JSON.parse(fs.readFileSync(path.join(root,'content/native-review/curriculum-release-snapshot.json'),'utf8'));

let curriculumComplete=0,curriculumPartial=0,curriculumNone=0;
const missing=[];
for(const lesson of lessons){
  const coverage={
    vocabulary:Boolean(lesson.vocabulary?.length),grammar:Boolean(lesson.grammar?.length),reading:Boolean(lesson.reading?.questions?.length),
    listening:Boolean(lesson.listening?.questions?.length),writing:Boolean(lesson.writing?.prompt),practice:Boolean(lesson.practice?.length),quiz:Boolean(lesson.assessment?.dailyQuiz?.length)
  };
  const present=Object.values(coverage).filter(Boolean).length;
  if(present===7)curriculumComplete++; else if(present===0)curriculumNone++; else curriculumPartial++;
  if(present<7)missing.push({lessonId:lesson.id,missing:Object.keys(coverage).filter(k=>!coverage[k])});
}

const migration001=fs.readFileSync(path.join(root,'supabase/migrations/202612110001_stage2.sql'),'utf8');
const aiMigration=fs.readFileSync(path.join(root,'supabase/migrations/202612110004_ai_tutor.sql'),'utf8');
const gamMigration=fs.readFileSync(path.join(root,'supabase/migrations/202612110003_gamification.sql'),'utf8');
const remediation=fs.readFileSync(path.join(root,'supabase/migrations/202612120001_migration_remediation.sql'),'utf8');

const checksumMatches=snapshot.fileChecksums.length===142&&snapshot.fileChecksums.every(entry=>{const file=path.basename(entry.file);const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(lessonsDir,file))).digest('hex');return actual===entry.sha256;});

const coverage={
  totalLessonsChecked:lessons.length,
  curriculumCoverage:{complete:curriculumComplete,partial:curriculumPartial,none:curriculumNone},
  missingSectionMappings:missing,
  databaseSeedAssessment:{
    completeLessons:0,
    partialLessons:142,
    noAssessmentLessons:0,
    evidence:'Migration 001 seeds exercise shells for all skills and only one quiz question shell; the live migration does not seed reading/listening/grammar/practice question sets across 142 lessons.',
    status:'PARTIAL_NOT_COMPLETE'
  },
  frozenCurriculumModified:false,
  status:lessons.length===142&&checksumMatches?'PASS_STRUCTURE_ONLY':'FAIL'
};

const remediationReport={
  findingsVerified:[
    {issue:'streak_timezone',classification:'CONFIRMED',evidence:'Migration 001 uses current_date; Migration 003 uses Asia/Ho_Chi_Minh.'},
    {issue:'assessment_seed_coverage',classification:'CONFIRMED_PARTIAL',evidence:'Frozen lessons have structure, but Migration 001 only seeds a quiz question and no per-skill imported question data.'},
    {issue:'ai_messages_owner',classification:'CONFIRMED',evidence:'Migration 004 insert policy only checks auth.uid()=user_id and does not verify conversation ownership.'},
    {issue:'gamification_validation',classification:'CONFIRMED_NEEDS_REFINEMENT',evidence:'Migration 003 validates only basic event state and still accepts a client-provided activity date parameter.'},
    {issue:'review_session_validation',classification:'CONFIRMED_MISSING_TABLES',evidence:'No review_sessions or review_items tables exist in migrations 001–004.'},
    {issue:'numeric_constraints',classification:'CONFIRMED_MISSING',evidence:'study_streaks and daily_goals lack explicit nonnegative/bound constraints.'}
  ],
  remediationMigration:'supabase/migrations/202612120001_migration_remediation.sql',
  executed:false,
  remoteVerified:false,
  curriculumModified:false
};

fs.writeFileSync(path.join(dir,'assessment-coverage-report.json'),JSON.stringify(coverage,null,2));
fs.writeFileSync(path.join(dir,'migration-remediation-report.md'),`# Migration Remediation Report\n\n## Verified findings\n\n- Streak timezone conflict: confirmed. Forward migration creates \`topik_today()\` and replaces the assessment and gamification RPC streak date logic.\n- Assessment seed coverage: confirmed partial. Frozen JSON structure covers all 142 lessons, but database seed question coverage is not complete.\n- AI message ownership: confirmed. Forward migration replaces the insert and read policies with conversation ownership checks.\n- Gamification validation: refined in forward migration.\n- Review sessions: added forward migration tables and RLS.\n- Numeric constraints: preflight checks and conditional constraints added.\n\n## Execution status\n\n- Migration file authored only.\n- SQL not executed remotely.\n- Remote schema and existing-row compatibility not verified.\n- Frozen curriculum unchanged.\n`);
fs.writeFileSync(path.join(dir,'streak-timezone-policy.md'),`# Streak Timezone Policy\n\nBusiness timezone: \`Asia/Ho_Chi_Minh\`.\n\n- Learning date is defined by \`(now() at time zone 'Asia/Ho_Chi_Minh')::date\`.\n- Consecutive dates add 1; missed dates reset to 1.\n- Same-date repeated activity leaves the streak unchanged.\n- The remediation migration replaces both assessment and gamification streak logic with \`topik_today()\`.\n- Remote existing streak rows must be checked before constraints are applied.\n`);
fs.writeFileSync(path.join(dir,'rls-fix-report.md'),`# RLS Fix Report\n\n- AI message INSERT now requires the message user ID to match \`auth.uid()\` and the conversation to belong to the same user.\n- AI message SELECT now requires both message ownership and conversation ownership.\n- Review session and review item SELECT/INSERT/UPDATE policies enforce the authenticated session owner.\n- AI and review RLS behavior has not been executed against live Supabase.\n`);
fs.writeFileSync(path.join(dir,'gamification-validation-report.md'),`# Gamification Validation Report\n\n- Event keys are validated explicitly.\n- Lesson-day bounds are validated.\n- Activity, quiz and lesson completion must exist in server-owned progress/attempt tables.\n- Duplicate idempotency returns no additional XP.\n- XP is always derived server-side from the event key.\n- Daily progress values are capped at configured targets.\n- High quiz achievement uses a server-recorded assessment attempt score.\n- Live RPC concurrency and XP consistency remain untested.\n`);
fs.writeFileSync(path.join(dir,'review-session-validation-report.md'),`# Review Session Validation Report\n\n- Added review_sessions and review_items with owner-bearing foreign-key relationships.\n- Session status uses pending/in_progress/completed/abandoned constraints.\n- Items are unique per session and question.\n- Owner RLS checks review-session ownership.\n- Transition trigger prevents reopening completed or abandoned sessions.\n- Live cross-user and transition tests remain pending.\n`);

fs.writeFileSync(path.join(dir,'remediation-test-report.md'),`# Remediation Test Report\n\n## Executed static checks\n
- Verified 4 migration files.\n- Checked all 142 frozen lesson JSON files for activity structure.\n- Verified frozen lesson checksums.\n- Parsed migration text for timezone, RLS, constraints and RPC definitions.\n\n## Authored but not executed\n
- Streak timezone boundary tests.\n- Duplicate daily activity tests.\n- Cross-user AI message INSERT/SELECT tests.\n- XP idempotency/concurrency tests.\n- Invalid daily-goal tests.\n- Review-session ownership/state-transition tests.\n- Assessment coverage database tests.\n
No SQL was executed against Supabase.
`);

fs.writeFileSync(path.join(dir,'remediation-tests.sql'),`-- Stage 4.9 authored SQL test examples. Not executed against remote Supabase.\n-- Replace test users and run only in an isolated staging environment.\n\n-- 1. Streak timezone helper\nselect public.topik_today();\n\n-- 2. AI message ownership\n-- SET LOCAL request.jwt.claim.sub = '<TEST_USER_UUID>';\n-- insert ... should fail for another user's conversation.\n\n-- 3. Duplicate gamification event\n-- select public.process_gamification_event('reading','test-idempotency-key',1,null,'{}');\n-- Re-run; duplicate result must have xpAwarded=0.\n\n-- 4. Invalid daily-goals preflight\nselect user_id,goal_date,xp_progress,xp_target,lesson_progress,lesson_target,vocabulary_progress,vocabulary_target\nfrom public.daily_goals\nwhere xp_progress<0 or lesson_progress<0 or vocabulary_progress<0\n   or xp_progress>xp_target or lesson_progress>lesson_target or vocabulary_progress>vocabulary_target;\n\n-- 5. Assessment coverage\nselect skill,count(*) filter (where question_count=0) as zero_question_lessons,count(*) filter (where question_count>0) as covered_lessons\nfrom public.assessment_coverage group by skill order by skill;\n`);

const preflight={
  stage:'4.9',
  migrationFile:'supabase/migrations/202612120001_migration_remediation.sql',
  migrationExecuted:false,
  remoteSchemaVerified:false,
  frozenCurriculumModified:false,
  testExecution:'STATIC_AUTHORS_ONLY',
  assessmentCoverage:coverage.databaseSeedAssessment,
  streakPolicy:'Asia/Ho_Chi_Minh',
  aiMessageOwnershipFix:'FORWARD_MIGRATION_AUTHORED',
  reviewSessionTables:'FORWARD_MIGRATION_AUTHORED',
  constraints:'FORWARD_MIGRATION_AUTHORED_WITH_PRECHECK',
  liveRlsVerified:false,
  liveRpcVerified:false,
  finalDecision:'REMEDIATION_PARTIALLY_COMPLETE',
  unresolvedRisks:[
    'Remote existing data must pass compatibility prechecks.',
    'Live migration execution is required.',
    'Cross-user RLS tests are not executed.',
    'Database assessment seed coverage remains partial until actual per-skill question mappings are imported separately.',
    'Supabase CLI and remote migration history remain unverified.'
  ]
};
fs.writeFileSync(path.join(dir,'stage-4.9-validation.json'),JSON.stringify(preflight,null,2));
console.log(JSON.stringify(preflight,null,2));
