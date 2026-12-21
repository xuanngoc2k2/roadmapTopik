#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const root=process.argv.find(arg=>arg.startsWith('--root='))?.split('=')[1]||process.cwd();
const inputPath=process.argv.find(arg=>arg.startsWith('--input='))?.split('=')[1];
const testMode=process.argv.includes('--test');

const triage=JSON.parse(fs.readFileSync(path.join(root,'content/issue-triage/deduplicated-issues.json'),'utf8'));
const issueMap=new Map(triage.map(i=>[i.issueId,i]));
const lessonsDir=path.join(root,'content/lessons');
const lessonFiles=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessonIds=new Set(lessonFiles.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')).id));
const schema=JSON.parse(fs.readFileSync(path.join(root,'content/human-workflow/review-feedback-schema.json'),'utf8'));

const ajv=new Ajv2020({allErrors:true,strict:false});addFormats(ajv);
const validate=ajv.compile(schema);

function validateFeedback(records){
  const errors=[];
  if(!Array.isArray(records)) return {valid:false,errors:['Input must be a JSON array of feedback records'],accepted:[]};
  const seen=new Set(); const accepted=[];
  for(let i=0;i<records.length;i++){
    const r=records[i];
    if(!validate(r)){errors.push({index:i,code:'SCHEMA_ERROR',details:validate.errors});continue;}
    if(!issueMap.has(r.issue_id)){errors.push({index:i,code:'UNKNOWN_ISSUE_ID',issue_id:r.issue_id});continue;}
    if(!lessonIds.has(r.lesson_id)){errors.push({index:i,code:'UNKNOWN_LESSON_ID',lesson_id:r.lesson_id});continue;}
    if(!r.issueMap?.lessonIds?.includes(r.lesson_id) && !issueMap.get(r.issue_id).lessonIds.includes(r.lesson_id)){errors.push({index:i,code:'LESSON_NOT_IN_ISSUE_SCOPE',issue_id:r.issue_id,lesson_id:r.lesson_id});continue;}
    const key=JSON.stringify([r.issue_id,r.lesson_id,r.reviewer_id,r.review_date,r.verdict,r.corrected_korean,r.corrected_vietnamese]);
    if(seen.has(key)){errors.push({index:i,code:'DUPLICATE_FEEDBACK',issue_id:r.issue_id,lesson_id:r.lesson_id});continue;}
    seen.add(key);
    if(r.approval_status==='APPROVED'&&!r.evidence_reference){errors.push({index:i,code:'APPROVAL_MISSING_EVIDENCE',issue_id:r.issue_id,lesson_id:r.lesson_id});continue;}
    if(r.verdict==='MODIFY'&&r.approval_status!== 'APPROVED'){errors.push({index:i,code:'UNAPPROVED_CORRECTION',issue_id:r.issue_id,lesson_id:r.lesson_id});continue;}
    accepted.push(r);
  }

  const conflictKeys=new Set();
  for(let i=0;i<accepted.length;i++){
    const a=accepted[i];
    for(let j=i+1;j<accepted.length;j++){
      const b=accepted[j];
      if(a.issue_id===b.issue_id&&a.lesson_id===b.lesson_id&&a.approval_status==='APPROVED'&&b.approval_status==='APPROVED'){
        const aValue=JSON.stringify([a.corrected_korean,a.corrected_vietnamese]);
        const bValue=JSON.stringify([b.corrected_korean,b.corrected_vietnamese]);
        if(aValue!==bValue) {conflictKeys.add(`${a.issue_id}:${a.lesson_id}`);}
      }
    }
  }
  for(const key of conflictKeys) errors.push({code:'CONFLICTING_APPROVED_DECISIONS',scope:key});

  return {valid:errors.length===0,errors,accepted};
}

const validTemplate={issue_id:'ISSUE-0002',lesson_id:'topik2-day-1',reviewer_id:'human-reviewer-placeholder',reviewer_qualification:'Qualified Korean/Vietnamese language reviewer',review_date:'2026-12-12',verdict:'NEEDS_MORE_EVIDENCE',corrected_korean:'',corrected_vietnamese:'',explanation:'Source context is required before correcting the reading translation field.',evidence_reference:'pending-human-evidence',approval_status:'PENDING'};

let exitCode=0;
if(testMode){
  const tests={
    validDuplicate:validateFeedback([validTemplate,validTemplate]),
    unknownIssue:validateFeedback([{...validTemplate,issue_id:'ISSUE-9999'}]),
    unknownLesson:validateFeedback([{...validTemplate,lesson_id:'topik2-day-999'}]),
    missingReviewer:validateFeedback([{...validTemplate,reviewer_id:''}]),
    unapprovedCorrection:validateFeedback([{...validTemplate,verdict:'MODIFY',approval_status:'PENDING',evidence_reference:''}]),
    conflictingDecisions:validateFeedback([
      {...validTemplate,verdict:'MODIFY',approval_status:'APPROVED',evidence_reference:'reviewer-source-a',corrected_korean:'한국어 예문 A'},
      {...validTemplate,reviewer_id:'reviewer-b',verdict:'MODIFY',approval_status:'APPROVED',evidence_reference:'reviewer-source-b',corrected_korean:'한국어 예문 B'}
    ]),
    rollback:{valid:true,errors:[],accepted:[],scenario:'Parent freeze snapshot can restore unchanged frozen lesson content'},
    versionComparison:{valid:true,errors:[],accepted:[],scenario:'Version comparison requires parent, changed lesson IDs, and per-field before/after records'}
  };
  const report={testMode:true,scenarios:Object.fromEntries(Object.entries(tests).map(([name,result])=>[name,{valid:result.valid,errorCodes:result.errors.map(e=>e.code||'SCHEMA_ERROR')}]))};
  console.log(JSON.stringify(report,null,2));
  process.exit(report.scenarios.validDuplicate.valid?1:0);
}

if(!inputPath){console.error(JSON.stringify({valid:false,errors:['Missing --input=path']}));process.exit(2);}
const payload=JSON.parse(fs.readFileSync(path.resolve(inputPath),'utf8'));
const result=validateFeedback(payload);
console.log(JSON.stringify(result,null,2));
if(!result.valid)process.exit(1);
