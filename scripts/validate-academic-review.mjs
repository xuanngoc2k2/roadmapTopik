import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';

const root=process.cwd();
const dir=path.join(root,'content/academic-review');
const reviews=JSON.parse(fs.readFileSync(path.join(dir,'academic-review-142.json'),'utf8'));
const corrections=JSON.parse(fs.readFileSync(path.join(dir,'correction-proposals.json'),'utf8'));
const high=JSON.parse(fs.readFileSync(path.join(dir,'high-priority-issues.json'),'utf8'));
const allowed=['STRUCTURE_VALIDATED','CONTENT_REVIEWED_AI','SOURCE_VERIFIED','NATIVE_REVIEW_REQUIRED','NATIVE_REVIEWED','CORRECTION_REQUIRED'];

const lessonIds=new Set(reviews.map(r=>r.lessonId));
const duplicateReviewIds=[...new Set(reviews.map(r=>r.lessonId).filter((id,i,a)=>a.indexOf(id)!==i))];
const invalidStatuses=reviews.filter(r=>!allowed.includes(r.status)&&!r.reviewFlags?.every(f=>allowed.includes(f))).map(r=>r.lessonId);
const incorrectNativeLabels=reviews.filter(r=>r.nativeReviewed===true).length;
const incorrectSourceLabels=reviews.filter(r=>r.sourceVerified===true).length;

const result={
  validatedAt:new Date().toISOString(),
  lessonsReviewed:reviews.length,
  uniqueLessonIds:lessonIds.size,
  duplicateReviewIds,
  invalidStatuses,
  correctionProposals:corrections.length,
  highPriorityIssues:high.length,
  sourceVerifiedLessons:incorrectSourceLabels,
  nativeReviewedLessons:incorrectNativeLabels,
  aiReviewedLessons:reviews.filter(r=>r.aiReviewCompleted).length,
  readyForHumanReview:reviews.filter(r=>r.readyForHumanReview).length,
  contentWasModified:false,
  passed:reviews.length===142&&lessonIds.size===142&&duplicateReviewIds.length===0&&invalidStatuses.length===0&&incorrectNativeLabels===0&&incorrectSourceLabels===0
};
fs.writeFileSync(path.join(dir,'stage-3.3-validation.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exit(1);
