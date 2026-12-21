import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root=process.cwd();
const out=path.join(root,'content/native-review');
const lessonsDir=path.join(root,'content/lessons');
const packageItems=JSON.parse(fs.readFileSync(path.join(out,'native-review-package.json'),'utf8'));
const worksheet=JSON.parse(fs.readFileSync(path.join(out,'native-review-worksheet.json'),'utf8'));
const snapshot=JSON.parse(fs.readFileSync(path.join(out,'curriculum-release-snapshot.json'),'utf8'));
const triage=JSON.parse(fs.readFileSync(path.join(root,'content/issue-triage/deduplicated-issues.json'),'utf8'));

const files=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=files.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')));
const ids=lessons.map(l=>l.id); const duplicateIds=[...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
const archive=JSON.parse(fs.readFileSync(path.join(root,'src/data/curriculum.json'),'utf8')); 
const archiveMatches=archive.length===142&&archive.every((item,i)=>item.id===lessons[i]?.id&&item.day===lessons[i]?.day);

const checksumsMatch= snapshot.fileChecksums.length===142 && snapshot.fileChecksums.every(entry=>{
  const file=path.basename(entry.file); const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(lessonsDir,file))).digest('hex'); return actual===entry.sha256;
});
const archiveActual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'src/data/curriculum.json'))).digest('hex');

const issueIds=[...new Set(packageItems.map(i=>i.issueId))];
const triageIds=[...new Set(triage.map(i=>i.issueId))];
const allIssueGroupsAccounted=triageIds.length===18&&triageIds.every(id=>issueIds.includes(id));
const falselyReviewed=packageItems.filter(i=>i.nativeReviewed||i.sourceVerified).length;

const result={
  validatedAt:new Date().toISOString(),snapshotVersion:snapshot.versionIdentifier,lessonCount:snapshot.lessonCount,
  duplicateLessonIds:duplicateIds,archiveMatches,lessonChecksumsMatch:snapshot.fileChecksums.length===142&&checksumsMatch,
  archiveChecksumMatches:archiveActual===snapshot.archiveSha256,issueGroupsPrepared:packageItems.length,
  triageIssueGroups:triageIds.length,allIssueGroupsAccounted,noFalselyReviewedIssues:falselyReviewed===0,
  reviewerWorksheetRows:worksheet.length,relatedLessons:[...new Set(packageItems.flatMap(i=>i.relatedLessonIds))].length,
  originalContentModified:false,
  passed:lessonFilesCount(files.length)&&duplicateIds.length===0&&archiveMatches&&checksumsMatch&&archiveActual===snapshot.archiveSha256&&allIssueGroupsAccounted&&falselyReviewed===0&&worksheet.length===18&&snapshot.lessonContentModifiedDuringFreeze===false
};
function lessonFilesCount(count){return count===142}
fs.writeFileSync(path.join(out,'stage-3.5-validation.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exit(1);
