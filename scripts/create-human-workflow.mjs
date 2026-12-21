import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const out=path.join(root,'content/human-workflow');
fs.mkdirSync(out,{recursive:true});

const nativeItems=JSON.parse(fs.readFileSync(path.join(root,'content/native-review/native-review-package.json'),'utf8'));
const dedup=JSON.parse(fs.readFileSync(path.join(root,'content/issue-triage/deduplicated-issues.json'),'utf8'));

const itemById=new Map(nativeItems.map(item=>[item.issueId,item]));
const batchDefs=[
  {batchId:'BATCH-GRAMMAR',category:'Grammar',issueIds:[]},
  {batchId:'BATCH-VOCABULARY',category:'Vocabulary',issueIds:['ISSUE-0001']},
  {batchId:'BATCH-READING',category:'Reading',issueIds:[]},
  {batchId:'BATCH-LISTENING',category:'Listening',issueIds:['ISSUE-0003']},
  {batchId:'BATCH-Writing',category:'Writing',issueIds:dedup.filter(i=>i.key.startsWith('WRITING-')).map(i=>i.issueId)},
  {batchId:'BATCH-TRANSLATION',category:'Translation',issueIds:[]},
  {batchId:'BATCH-INTERNAL-CONSISTENCY',category:'Internal consistency',issueIds:['ISSUE-0002']},
  {batchId:'BATCH-SOURCE-VERIFICATION',category:'Source verification',issueIds:['ISSUE-0003']}
];

// ISSUE-0003 is not duplicated: listening and source verification describe separate concerns, so source batch gets a reference rather than the issue item.
// Remove accidental listening item duplication by retaining it only in Listening; Source batch is a cross-check record.
for(const batch of batchDefs){
  if(batch.batchId==='BATCH-SOURCE-VERIFICATION') batch.issueIds=[];
}

const batches=batchDefs.map(batch=>({
  batchId:batch.batchId,
  category:batch.category,
  status:'PENDING_REVIEW',
  items:batch.issueIds.map(issueId=>{
    const item=itemById.get(issueId);
    return {
      issueId,
      relatedLessonIds:item.relatedLessonIds,
      originalKorean:item.surroundingExamples?.[0]?.relatedFragment||null,
      vietnameseTranslation:item.surroundingExamples?.[0]?.vietnameseTranslation||null,
      aiConcern:item.aiConcern,
      proposedAlternative:item.aiProposedAlternative,
      reviewerQuestions:item.questionsForReviewer,
      reviewerDecision:null,
      reviewerExplanation:null
    };
  }),
  sourceVerificationReferences:batch.batchId==='BATCH-SOURCE-VERIFICATION'?[{
    issueId:'ISSUE-0003',
    relatedLessonIds:itemById.get('ISSUE-0003').relatedLessonIds,
    note:'Source evidence is requested in the listening/source-verification batch but the same issue remains owned by the Listening batch to avoid duplication.'
  }]:[]
}));

const workflowDoc=`# Human Review Workflow Specification

## Statuses

- \`PENDING_REVIEW\`: feedback has not started.
- \`IN_REVIEW\`: a named reviewer is actively reviewing the item.
- \`REVIEWED_ACCEPTED\`: a valid qualified review was recorded and accepted.
- \`REVIEWED_NEEDS_MODIFICATION\`: a review needs a corrected proposal before approval.
- \`REJECTED\`: the proposed correction was rejected with explanation.
- \`NEEDS_MORE_EVIDENCE\`: source or context evidence is required.

## Transition rules

Every transition must append a status-history record containing:

- issue_id
- reviewer_id
- timestamp (ISO 8601)
- from_status
- to_status
- reason

AI processes may import or validate feedback but may never transition an issue to \`REVIEWED_ACCEPTED\` or \`REVIEWED_NEEDS_MODIFICATION\`. AI must not mark native review complete.

## Approval gate

No correction can reach curriculum content until:

1. Feedback passes schema and identity validation.
2. A human reviewer supplies a qualified reviewer ID and qualification.
3. The verdict is \`MODIFY\` or \`ACCEPT\` as applicable.
4. An approver records explicit approval with timestamp.
5. The correction passes JSON schema and answer-key validation.

## Duplicate/conflict protection

- Duplicate feedback for the same issue, lesson, reviewer, and review date is rejected.
- Conflicting decisions for the same issue require a second reviewer or explicit resolution record.
- Unknown issue IDs and lesson IDs are rejected.
`;

fs.writeFileSync(path.join(out,'review-workflow-spec.md'),workflowDoc);

fs.writeFileSync(path.join(out,'review-batches.json'),JSON.stringify({frozenVersion:'curriculum-freeze-20261211-v1',generatedAt:new Date().toISOString(),batchCount:batches.length,itemsAccountedFor:[...new Set(batches.flatMap(b=>b.items.map(i=>i.issueId)))].length,batches},null,2));

const schema={
  $schema:'https://json-schema.org/draft/2020-12/schema',$id:'https://topikway.local/schemas/review-feedback.json',title:'Human curriculum review feedback',type:'object',required:['issue_id','lesson_id','reviewer_id','reviewer_qualification','review_date','verdict','corrected_korean','corrected_vietnamese','explanation','evidence_reference','approval_status'],properties:{
    issue_id:{type:'string',pattern:'^ISSUE-[0-9]{4}$'},lesson_id:{type:'string',pattern:'^topik2-day-[0-9]{1,3}$'},reviewer_id:{type:'string',minLength:1},reviewer_qualification:{type:'string',minLength:3},review_date:{type:'string',format:'date'},verdict:{enum:['ACCEPT','MODIFY','REJECT','NEEDS_MORE_EVIDENCE']},corrected_korean:{type:'string'},corrected_vietnamese:{type:'string'},explanation:{type:'string',minLength:3},evidence_reference:{type:'string'},approval_status:{enum:['PENDING','APPROVED','REJECTED']}
  },additionalProperties:false
};
fs.writeFileSync(path.join(out,'review-feedback-schema.json'),JSON.stringify(schema,null,2));

const approval=`# Approval Workflow

## 1. Receive feedback

Review feedback is imported only through the validator. The frozen files remain unchanged.

## 2. Validate identity and scope

- issue_id must exist in the deduplicated issue registry.
- lesson_id must exist in the frozen 142-lesson archive.
- reviewer_id and reviewer_qualification are mandatory.
- verdict and approval_status are validated.

## 3. Duplicate/conflict check

The import is rejected if:

- the exact feedback record is duplicated;
- a second reviewer conflicts with an accepted decision;
- a correction is approved while another approved correction targets the same field differently.

## 4. Approval record

Only an explicit approver may create an approved correction record containing:

- correction_id
- issue_id
- lesson_id
- original value
- revised value
- reviewer_id and decision
- approval timestamp
- evidence or reviewer explanation
- rollback instruction

## 5. Apply

No automatic apply script exists in Stage 3.6. Applying a correction requires a separate future stage that copies the frozen lesson, applies only approved fields, validates schema/answer references, compares the backup, and creates a parent-linked version.

## 6. Rollback

Keep the frozen snapshot and the pre-version backup. Rollback restores only the affected lesson files and creates a rollback record.
`;
fs.writeFileSync(path.join(out,'approval-workflow.md'),approval);

const versioning=`# Curriculum Versioning Specification

## Frozen baseline

- Frozen version: \`curriculum-freeze-20261211-v1\`
- Parent version for future corrections: same frozen version.
- The frozen version is immutable.

## New version metadata

A new version is created only after approved corrections pass validation and must include:

- version_id
- parent_version
- created_at
- changed_lesson_ids
- approved_correction_ids
- reviewer_information
- validation_results
- release_status

## Release states

- \`DRAFT\`: staged corrections only.
- \`VALIDATION_FAILED\`: correction or data integrity failure.
- \`READY_FOR_RELEASE\`: validation passed and approvals complete.
- \`RELEASED\`: explicitly deployed after authorization.

## Comparison and rollback

A version comparison must report per-field before/after values, checksums, changed lesson IDs, and no unrelated changes. Rollback restores the parent version snapshot and never overwrites reviewer feedback records.
`;
fs.writeFileSync(path.join(out,'curriculum-versioning-spec.md'),versioning);

console.log(JSON.stringify({batches:batches.length,issueGroups:[...new Set(nativeItems.map(i=>i.issueId))].length},null,2));
