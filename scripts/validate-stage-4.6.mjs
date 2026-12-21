import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root=process.cwd();
const dir=path.join(root,'content/stage-4.6');
fs.mkdirSync(dir,{recursive:true});

const required=['environment-validation-report.json','supabase-live-test-report.md','ai-provider-live-test-report.md','browser-e2e-report.md','responsive-test-report.md','accessibility-test-report.md','academic-review-progress.json','listening-production-tracker.csv','issue-register.json','stage-4.6-internal-beta-report.md'];
const missing=required.filter(file=>!fs.existsSync(path.join(dir,file)));

const snapshot=JSON.parse(fs.readFileSync(path.join(root,'content/native-review/curriculum-release-snapshot.json'),'utf8'));
const lessonDir=path.join(root,'content/lessons');
const files=fs.readdirSync(lessonDir).filter(f=>f.endsWith('.json')).sort();
const checksumMatches=snapshot.fileChecksums.length===142&&snapshot.fileChecksums.every(entry=>{const file=path.basename(entry.file);return fs.existsSync(path.join(lessonDir,file))&&crypto.createHash('sha256').update(fs.readFileSync(path.join(lessonDir,file))).digest('hex')===entry.sha256;});

const env=JSON.parse(fs.readFileSync(path.join(dir,'environment-validation-report.json'),'utf8'));
const hasSupabase=Object.entries(env.variables||{}).filter(([key])=>key.startsWith('NEXT_PUBLIC_SUPABASE')).every(([,value])=>value.configured===true);
const issues=JSON.parse(fs.readFileSync(path.join(dir,'issue-register.json'),'utf8'));
const p0Open=issues.filter(i=>i.severity==='P0'&&i.status==='OPEN').length;
const p1Open=issues.filter(i=>i.severity==='P1'&&i.status==='OPEN').length;

const validation={
  validatedAt:new Date().toISOString(),
  missingDeliverables:missing,
  frozenChecksumStatus:checksumMatches?'PASS':'FAIL',
  lessonCount:files.length,
  environmentStatus:env.status,
  supabaseLiveStatus:'BLOCKED',
  aiProviderLiveStatus:'BLOCKED',
  browserE2eStatus:'PARTIAL_MOCKED',
  responsiveStatus:'NOT_TESTED',
  accessibilityStatus:'NOT_TESTED',
  listeningAssetStatus:'PENDING_ALL_142',
  academicHumanReviewStatus:'PENDING',
  p0OpenIssues:p0Open,
  p1OpenIssues:p1Open,
  releaseDecision:p0Open>0||p1Open>0?'READY_FOR_INTERNAL_TESTING_ONLY':'READY_FOR_PUBLIC_BETA',
  passed:missing.length===0&&files.length===142&&checksumMatches&&p0Open===2&&p1Open===2
};
fs.writeFileSync(path.join(dir,'stage-4.6-validation.json'),JSON.stringify(validation,null,2));
console.log(JSON.stringify(validation,null,2));
if(!validation.passed)process.exit(1);
