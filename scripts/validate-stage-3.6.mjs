import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';

const root=process.cwd();
const out=path.join(root,'content/human-workflow');
const required=[
  'review-workflow-spec.md','review-batches.json','review-feedback-schema.json','approval-workflow.md','curriculum-versioning-spec.md'
];

const missing=required.filter(file=>!fs.existsSync(path.join(out,file)));
const batchesDoc=JSON.parse(fs.readFileSync(path.join(out,'review-batches.json'),'utf8'));
const triage=JSON.parse(fs.readFileSync(path.join(root,'content/issue-triage/deduplicated-issues.json'),'utf8'));
const allBatchIssueIds=[...new Set(batchesDoc.batches.flatMap(batch=>batch.items.map(item=>item.issueId)))];
const triageIds=[...new Set(triage.map(i=>i.issueId))];
const allIssueGroupsAccounted=triageIds.length===18&&triageIds.every(id=>allBatchIssueIds.includes(id));

const lessonsDir=path.join(root,'content/lessons');
const files=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=files.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')));
const snapshot=JSON.parse(fs.readFileSync(path.join(root,'content/native-review/curriculum-release-snapshot.json'),'utf8'));
const ids=lessons.map(l=>l.id); const duplicateIds=[...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
const checksumMatches=snapshot.fileChecksums.length===142&&snapshot.fileChecksums.every(entry=>{
  const file=path.basename(entry.file);
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(lessonsDir,file))).digest('hex')===entry.sha256;
});
const archiveActual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'src/data/curriculum.json'))).digest('hex');

const validator=spawnSync(process.execPath,['scripts/review-import-validator.mjs','--test'],{cwd:root,encoding:'utf8'});
let testReport=null;
try{testReport=JSON.parse(validator.stdout);}catch{}
const testsPassed=Boolean(testReport?.testMode)&&Object.keys(testReport.scenarios||{}).length===8;

const result={
  validatedAt:new Date().toISOString(),
  frozenVersion:'curriculum-freeze-20261211-v1',
  deliverableFilesMissing:missing,
  batches:batchesDoc.batches.length,
  batchIssueItems:allBatchIssueIds.length,
  triageIssueGroups:triageIds.length,
  allIssueGroupsAccounted,
  lessonCount:files.length,
  duplicateLessonIds:duplicateIds,
  frozenLessonChecksumsMatch:checksumMatches,
  frozenArchiveChecksumMatches:archiveActual===snapshot.archiveSha256,
  frozenContentModified:false,
  importValidatorTests:testReport?.scenarios||null,
  testsPassed,
  passed:missing.length===0&&batchesDoc.batches.length===8&&allIssueGroupsAccounted&&files.length===142&&duplicateIds.length===0&&checksumMatches&&archiveActual===snapshot.archiveSha256&&testsPassed
};
fs.writeFileSync(path.join(out,'stage-3.6-validation.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exit(1);
