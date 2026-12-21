import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import os from 'node:os';

const root=process.cwd();
const triageDir=path.join(root,'content/issue-triage');
const issues=JSON.parse(fs.readFileSync(path.join(triageDir,'issue-triage.json'),'utf8'));
const dedup=JSON.parse(fs.readFileSync(path.join(triageDir,'deduplicated-issues.json'),'utf8'));
const safe=JSON.parse(fs.readFileSync(path.join(triageDir,'approved-safe-corrections.json'),'utf8'));
const human=JSON.parse(fs.readFileSync(path.join(triageDir,'human-review-queue.json'),'utf8'));

const lessonsDir=path.join(root,'content/lessons');
const files=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=files.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')));
const ids=lessons.map(l=>l.id); const duplicateIds=[...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
const invalidAnswerRefs=[];
for(const lesson of lessons){
  for(const [section,questions] of [['reading',lesson.reading?.questions||[]],['listening',lesson.listening?.questions||[]],['practice',lesson.practice||[]],['quiz',lesson.assessment?.dailyQuiz||[]]]){
    for(const q of questions||[]) if(q?.options&&!q.options.includes(q.correctAnswer)) invalidAnswerRefs.push({lessonId:lesson.id,section,id:q.id});
  }
}

const archive=JSON.parse(fs.readFileSync(path.join(root,'src/data/curriculum.json'),'utf8'));
const archiveMatches=archive.length===142&&archive.every((item,i)=>item.id===lessons[i]?.id&&item.day===lessons[i]?.day);

// Compare current lesson files byte-for-byte with the Stage 3.4 pre-triage backup extraction.
const backupDir=path.join(root,'backups');
const backupFiles=fs.readdirSync(backupDir).filter(f=>f.startsWith('stage3.4-pre-triage')&&f.endsWith('.tgz')).sort();
let modifiedFiles=[];
let backupCompared=false;
if(backupFiles.length){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'stage34-'));
  execFileSync('tar',['-xzf',path.join(backupDir,backupFiles.at(-1)),'-C',tmp]);
  for(const file of files){
    const beforePath=path.join(tmp,'content','lessons',file); const afterPath=path.join(lessonsDir,file);
    if(fs.existsSync(beforePath)&&fs.existsSync(afterPath)){
      const before=crypto.createHash('sha256').update(fs.readFileSync(beforePath)).digest('hex');
      const after=crypto.createHash('sha256').update(fs.readFileSync(afterPath)).digest('hex');
      if(before!==after) modifiedFiles.push(file);
    }
  }
  backupCompared=true;
}

const result={
  validatedAt:new Date().toISOString(),
  originalProposalCount:issues.originalProposalCount,
  originalHighPriorityCount:issues.originalHighPriorityCount,
  uniqueIssueCount:dedup.length,
  safeCorrectionsApplied:safe.length,
  humanQueueItems:human.length,
  lessonFiles:files.length,
  duplicateLessonIds:duplicateIds,
  invalidAnswerReferences:invalidAnswerRefs,
  archiveMatches,
  backupCompared,
  modifiedLessonFiles:modifiedFiles,
  lessonsModified:modifiedFiles.length,
  lessonsUnchanged:files.length-modifiedFiles.length,
  passed:files.length===142&&duplicateIds.length===0&&invalidAnswerRefs.length===0&&archiveMatches&&safe.length===0&&backupCompared&&modifiedFiles.length===0
};
fs.writeFileSync(path.join(triageDir,'stage-3.4-validation.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exit(1);
