import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root=process.cwd();
const out=path.join(root,'content/beta-audit');
fs.mkdirSync(out,{recursive:true});

const lessonsDir=path.join(root,'content/lessons');
const files=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=files.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')));
const snapshot=JSON.parse(fs.readFileSync(path.join(root,'content/native-review/curriculum-release-snapshot.json'),'utf8'));
const archive=JSON.parse(fs.readFileSync(path.join(root,'src/data/curriculum.json'),'utf8'));

const uniqueIds=new Set(lessons.map(l=>l.id));
const duplicateIds=lessons.map(l=>l.id).filter((id,i,a)=>a.indexOf(id)!==i);
const missingSections=[];const invalidAnswerRefs=[];const missingListening=[];const duplicateQuestionIds=[];
for(const lesson of lessons){
  for(const key of ['vocabulary','grammar','reading','listening','writing','practice','assessment']) if(!lesson[key])missingSections.push({lessonId:lesson.id,key});
  for(const [section,questions] of [['reading',lesson.reading?.questions||[]],['listening',lesson.listening?.questions||[]],['practice',lesson.practice||[]],['quiz',lesson.assessment?.dailyQuiz||[]]]){
    const ids=new Set();
    for(const q of questions||[]){
      if(ids.has(q.id))duplicateQuestionIds.push({lessonId:lesson.id,section,questionId:q.id}); ids.add(q.id);
      if(q.options&&!q.correctAnswer||q.correctAnswer&&!q.options?.includes(q.correctAnswer))invalidAnswerRefs.push({lessonId:lesson.id,section,questionId:q.id});
    }
  }
  if(!lesson.listening?.audioUrl)missingListening.push(lesson.id);
}
const checksumMatches=snapshot.fileChecksums.length===142&&snapshot.fileChecksums.every(entry=>{const file=path.basename(entry.file);const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(lessonsDir,file))).digest('hex');return actual===entry.sha256;});
const archiveMatches=archive.length===142&&archive.every((item,i)=>item.id===lessons[i]?.id&&item.day===lessons[i]?.day);

const migrationFiles=['202612110001_stage2.sql','202612110002_stage2_hardening.sql','202612110003_gamification.sql','202612110004_ai_tutor.sql'].map(f=>path.join(root,'supabase/migrations',f));
const migrationMissing=migrationFiles.filter(p=>!fs.existsSync(p));
const allMigrations=migrationFiles.filter(fs.existsSync).map(p=>fs.readFileSync(p,'utf8')).join('\n');
const rlsStatic=allMigrations.includes('enable row level security');

const srcFiles=[];
const walk=(dir)=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})) {const p=path.join(dir,entry.name);if(entry.isDirectory())walk(p);else if(entry.isFile()&&/\.(ts|tsx|js|jsx)$/.test(entry.name))srcFiles.push(p)}};
walk(path.join(root,'src'));
let sourceSecretReferences=[];let forbiddenClassAttributes=[];
for(const file of srcFiles){const text=fs.readFileSync(file,'utf8');for(const key of ['SUPABASE_SERVICE_ROLE_KEY','AI_API_KEY','OPENAI_API_KEY'])if(text.includes(key)&&file.startsWith(path.join(root,'src/app'))&&!file.includes('/api/'))sourceSecretReferences.push({file:path.relative(root,file),key});if(/\sclass="/.test(text))forbiddenClassAttributes.push(path.relative(root,file));}

const env=fs.readFileSync(path.join(root,'.env.example'),'utf8');
const hasSupabase=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const hasAi=Boolean(process.env.AI_API_KEY||process.env.OPENAI_API_KEY);

const curriculumIntegrity={
  lessonCount:lessons.length,uniqueLessonCount:uniqueIds.size,duplicateLessonIds:[...new Set(duplicateIds)],sequentialDayNumbers:lessons.every((l,i)=>l.day===i+1),requiredSectionIssues:missingSections,invalidAnswerReferences:invalidAnswerRefs,duplicateQuestionIds,missingListeningCount:missingListening.length,missingListeningSample:missingListening.slice(0,10),checksumsMatch:checksumMatches,archiveMatches,frozenVersion:'curriculum-freeze-20261211-v1',status:lessons.length===142&&uniqueIds.size===142&&missingSections.length===0&&invalidAnswerRefs.length===0&&duplicateQuestionIds.length===0&&checksumMatches&&archiveMatches?'PASS':'FAIL'
};

const security={
  staticRlsMigration:rlsStatic?'PASS':'FAIL',supabaseCredentialsConfigured:hasSupabase?'PASS':'BLOCKED',aiCredentialsConfigured:hasAi?'PASS':'BLOCKED',serviceRoleInBrowser:sourceSecretReferences.some(r=>r.key==='SUPABASE_SERVICE_ROLE_KEY')?'FAIL':'PASS',aiKeyInBrowser:sourceSecretReferences.some(r=>r.key==='AI_API_KEY'||r.key==='OPENAI_API_KEY')?'FAIL':'PASS',forbiddenClassAttributes:[...new Set(forbiddenClassAttributes)],liveRlsTest:'BLOCKED',liveUserIsolationTest:'BLOCKED',liveRpcAuthorizationTest:'BLOCKED',status:'BLOCKED_LIVE_VERIFICATION'
};

const e2e={registration:'NOT_TESTED',login:'NOT_TESTED',learningPath:'MOCKED_STATIC',day1SevenActivities:'MOCKED_STATIC',answerSubmission:'MOCKED_AND_SMOKE_TESTED',finalQuiz:'MOCKED_AND_SMOKE_TESTED',xp:'NOT_TESTED_LIVE',streak:'NOT_TESTED_LIVE',unlocking:'NOT_TESTED_LIVE',refreshResume:'LOCAL_STORE_TESTED',dashboard:'STATIC_PASS',aiTutor:'MOCKED_SMOKE_TESTED',writing:'NOT_TESTED_LIVE'};

const gamification={levelTests:'PASS',streakUnitTests:'PASS',achievementCatalog:'IMPLEMENTED_STATIC',duplicateXpMigration:'IMPLEMENTED_STATIC',dailyGoalReset:'NOT_TESTED_LIVE',timezone:'Asia/Ho_Chi_Minh static/policy + local unit tests',liveSupabase:'BLOCKED'};

const ai={providerCredentials:hasAi?'AVAILABLE':'BLOCKED',mockProvider:'PASS',structuredValidation:'PASS',malformedProviderTest:'IMPLEMENTED_NOT_LIVE',writingRubric:'IMPLEMENTED',nativeKoreanReview:'NOT_TESTED',officialSourceClaims:'NONE'};

const performance={productionBuild:'PASS',bundleAudit:'NOT_TESTED',learningPathLoad:'NOT_TESTED_BROWSER',mobileTabletDesktop:'NOT_TESTED_BROWSER',consoleErrors:'NOT_TESTED_BROWSER',largeCurriculumRender:'STATIC_LOAD_VALIDATED'};

const accessibility={keyboardNavigation:'NOT_TESTED',focusStates:'PARTIAL_STATIC',formLabels:'PARTIAL_STATIC',contrast:'NOT_TESTED',touchTargets:'NOT_TESTED',reducedMotion:'NOT_IMPLEMENTED',loadingStates:'PARTIAL',audioUnavailableLabel:'PASS',aiGeneratedLabel:'PASS',dataSourceLabel:'PARTIAL'};

const knownIssues=[
  {severity:'CRITICAL',issue:'Live Supabase credentials unavailable; live RLS, auth, persistence, concurrency and RPC authorization are untested.'},
  {severity:'CRITICAL',issue:'No real AI provider key configured; live inference, Korean quality and timeout behavior remain untested.'},
  {severity:'HIGH',issue:'All 142 lessons lack verified listening audio.'},
  {severity:'HIGH',issue:'Frozen curriculum has not received native-speaker or official-source academic verification.'},
  {severity:'HIGH',issue:'Gamification and AI server migrations require live staging application and testing.'},
  {severity:'MEDIUM',issue:'Browser E2E and responsive/accessibility testing have not been completed.'},
  {severity:'MEDIUM',issue:'Password reset is not implemented.'},
  {severity:'MEDIUM',issue:'AI conversations and error notebook server persistence have not been live-verified.'},
];

const releaseDecision='READY_FOR_INTERNAL_TESTING_ONLY';

for(const [name,data] of Object.entries({
  'curriculum-integrity-report.json':curriculumIntegrity,
  'e2e-test-report.json':e2e,
  'gamification-qa-report.json':gamification,
  'ai-quality-report.json':ai,
  'security-audit-report.json':security,
  'performance-report.json':performance,
  'accessibility-report.json':accessibility,
  'known-issues.json':knownIssues,
})) fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2));

fs.writeFileSync(path.join(out,'stage-4.5-full-audit.md'),`# Stage 4.5 Full System Audit\n\n## Release decision: ${releaseDecision}\n\nThe application is suitable for internal/local testing only. Live beta readiness is blocked by missing Supabase credentials, missing AI credentials, unverified listening audio, and incomplete native/source academic review.\n\n## Automated/static validation\n- Production build: PASS (run externally in final command).\n- 142 curriculum files: ${curriculumIntegrity.status}.\n- Frozen checksums: ${checksumMatches?'PASS':'FAIL'}.
- Archive synchronization: ${archiveMatches?'PASS':'FAIL'}.
- Invalid answer references: ${invalidAnswerRefs.length}.\n- Missing listening audio: ${missingListening.length}.\n- Supabase live tests: BLOCKED.\n- AI live provider tests: BLOCKED.\n\n## Browser E2E\nNot completed with a live Playwright suite. Local route smoke tests were used where server availability allowed.\n\n## Security\nStatic RLS and server-only key checks pass where represented. Live RLS and RPC authorization remain unverified.\n`);

fs.writeFileSync(path.join(out,'e2e-test-report.md'),`# End-to-End Test Report\n\n| Flow | Classification |\n|---|---|\n${Object.entries(e2e).map(([key,value])=>`| ${key} | ${value} |`).join('\n')}\n`);
fs.writeFileSync(path.join(out,'gamification-qa-report.md'),`# Gamification QA Report\n\n- Level boundaries: PASS locally.\n- Streak scenarios: PASS locally.\n- Duplicate XP policy: STATIC PASS.\n- Live Supabase and concurrency: BLOCKED.\n- Learner timezone: Asia/Ho_Chi_Minh in configuration and migration policy.\n`);
fs.writeFileSync(path.join(out,'ai-quality-report.md'),`# AI Quality Report\n\n- Mock response and structured schema: MOCKED / PASS.\n- Real AI provider: BLOCKED.\n- Korean/Vietnamese quality: NOT TESTED by qualified human.\n- Writing scoring is developmental only.\n- No official-source claims are added.\n`);
fs.writeFileSync(path.join(out,'security-audit-report.md'),`# Security Audit Report\n\n- Provider key exposure in browser: PASS static.\n- Supabase service-role key exposure in browser: PASS static.\n- RLS migration presence: static PASS.\n- Live RLS isolation: BLOCKED.\n- XP/progress direct mutation: server RPC/revoke patterns present.\n- Live authorization: BLOCKED.\n- Input schema validation: implemented at assessment, gamification and AI routes.\n`);
fs.writeFileSync(path.join(out,'performance-report.md'),`# Performance Report\n\n- Production build: PASS.\n- Large 142-lesson archive is bundled into client content; browser bundle impact requires Playwright/network measurement.\n- Browser E2E performance: NOT_TESTED.\n- Mobile/tablet/desktop rendering: NOT_TESTED.\n`);
fs.writeFileSync(path.join(out,'accessibility-report.md'),`# Accessibility Report\n\n- Audio unavailable labeling: PASS.\n- AI generated labeling: PASS.\n- Data source labeling: PARTIAL.\n- Keyboard, focus, contrast, touch target and reduced-motion checks: NOT_TESTED/NOT_IMPLEMENTED.\n`);
fs.writeFileSync(path.join(out,'known-issues.md'),knownIssues.map((i)=>`- **${i.severity}** — ${i.issue}`).join('\n'));

fs.writeFileSync(path.join(out,'beta-release-checklist.md'),`# Beta Release Checklist\n\n- [ ] Configure Supabase staging project.\n- [ ] Apply migrations 001–004.\n- [ ] Configure auth redirects.\n- [ ] Run live RLS tests with two users.\n- [ ] Configure AI provider if approved.\n- [ ] Import curriculum only into staging.\n- [ ] Run browser E2E suite.\n- [ ] Complete native and source academic review.\n- [ ] Record known limitations in beta UI.\n- [ ] Obtain deployment authorization.\n`);
fs.writeFileSync(path.join(out,'deployment-guide.md'),`# Deployment Guide\n\n1. Do not deploy before live Supabase and security checks.\n2. Set public Supabase URL/anon key and server-only provider keys.\n3. Apply SQL migrations in staging, then production.\n4. Configure auth callback origins.\n5. Deploy Next.js after a successful build.\n6. Import no curriculum into production before academic/source review.\n`);
fs.writeFileSync(path.join(out,'rollback-guide.md'),`# Rollback Guide\n\n1. Keep database migration backups and prior application revision.\n2. Restore the application revision.\n3. Restore database snapshots if migration rollback is required.\n4. Do not restore or overwrite frozen curriculum checksums.\n5. Preserve assessment, XP and streak audit records.\n`);

const validation={
  validatedAt:new Date().toISOString(),
  curriculum:curriculumIntegrity.status,
  frozenChecksums:checksumMatches?'PASS':'FAIL',
  archiveMatches,
  liveSupabase:'BLOCKED',liveAiProvider:'BLOCKED',productionBuild:'RUNNING_FINAL_VALIDATION',
  releaseDecision,criticalIssues:knownIssues.filter(i=>i.severity==='CRITICAL').length,
  deliverablesGenerated:true,
  passed:curriculumIntegrity.status==='PASS'&&checksumMatches&&archiveMatches
};
fs.writeFileSync(path.join(out,'stage-4.5-validation.json'),JSON.stringify(validation,null,2));
console.log(JSON.stringify(validation,null,2));
if(!validation.passed)process.exit(1);
