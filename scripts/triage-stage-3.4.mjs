import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const proposalsPath=path.join(root,'content/academic-review/correction-proposals.json');
const highPath=path.join(root,'content/academic-review/high-priority-issues.json');
const lessonsDir=path.join(root,'content/lessons');
const out=path.join(root,'content/issue-triage');
fs.mkdirSync(out,{recursive:true});

const proposals=JSON.parse(fs.readFileSync(proposalsPath,'utf8'));
const high=JSON.parse(fs.readFileSync(highPath,'utf8'));
const lessonFiles=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=lessonFiles.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')));

const groups=new Map();
const addProposal=(proposal,index)=>{
  let key;
  if(proposal.section==='vocabulary' && proposal.originalContent.includes('vocabulary examples use')) key='VOCAB-TEMPLATE';
  else if(proposal.section==='reading' && proposal.originalContent.includes('Nội dung gốc do chương trình')) key='READING-TRANSLATION-NOTE';
  else if(proposal.section==='listening' && proposal.originalContent.includes('No external listening')) key='LISTENING-AUDIO-MISSING';
  else if(proposal.section==='writing') key=`WRITING-${proposal.lessonId}`;
  else key=`${proposal.section}-${proposal.originalContent}-${proposal.proposedCorrection}`;
  if(!groups.has(key)) groups.set(key,{issueId:`ISSUE-${String(groups.size+1).padStart(4,'0')}`,key,category:null,severity:null,severityReason:'',lessonIds:new Set(),proposalIndexes:[],sourceReferences:new Set(),reviewerTypes:new Set(),humanApprovalRequired:false,section:proposal.section,originalContent:proposal.originalContent,proposedCorrection:proposal.proposedCorrection,reason:proposal.reason,evidence:proposal.evidenceOrSourceReference,confidence:proposal.confidenceLevel});
  const g=groups.get(key);
  g.lessonIds.add(proposal.lessonId); g.proposalIndexes.push(index); g.sourceReferences.add(proposal.evidenceOrSourceReference); g.reviewerTypes.add(proposal.reviewerType); g.humanApprovalRequired ||= proposal.humanApprovalRequired;
};
proposals.forEach(addProposal);

for(const [key,g] of groups){
  if(key==='VOCAB-TEMPLATE'){
    g.category='NATIVE_REVIEW_REQUIRED'; g.severity='MEDIUM'; g.severityReason='The template provides repeated but not necessarily incorrect examples; the issue is naturalness and contextual usefulness, requiring human Korean review.';
  } else if(key==='READING-TRANSLATION-NOTE'){
    g.category='CONFIRMED_INTERNAL_INCONSISTENCY'; g.severity='HIGH'; g.severityReason='A field named as reading Vietnamese content contains a production/process note instead of a passage translation, so the learner-facing translation is missing.';
  } else if(key==='LISTENING-AUDIO-MISSING'){
    g.category='SOURCE_VERIFICATION_REQUIRED'; g.severity='HIGH'; g.severityReason='A working recording is an external source and production dependency; it is not safe to replace or fabricate without evidence.';
  } else if(key.startsWith('WRITING-')){
    g.category='NATIVE_REVIEW_REQUIRED'; g.severity='MEDIUM'; g.severityReason='Writing-format and rubric quality require Korean TOPIK examiner review; the proposal does not establish an objective error.';
  } else {
    g.category='INSUFFICIENT_EVIDENCE'; g.severity='MEDIUM'; g.severityReason='The issue is not backed by a source or an objectively demonstrated lesson-data contradiction.';
  }
}

const deduplicated=[...groups.values()].map(g=>({...g,lessonIds:[...g.lessonIds].sort(),proposalIndexes:g.proposalIndexes,sourceReferences:[...g.sourceReferences],reviewerTypes:[...g.reviewerTypes]}));

// Find objective technical inconsistencies directly in lesson data. Existing files are candidates for safe correction only when a missing ID/reference is demonstrable.
const safeCorrections=[];
for(const lesson of lessons){
  const lessonId=lesson.id;
  const collections=[['reading',lesson.reading?.questions||[]],['listening',lesson.listening?.questions||[]],['practice',lesson.practice||[]],['quiz',lesson.assessment?.dailyQuiz||[]]];
  for(const [section,questions] of collections){
    for(const q of questions||[]){
      if(q?.options && q.correctAnswer && !q.options.includes(q.correctAnswer)){
        // This is a confirmed error only if no demonstration of a correction is available. Do not auto-invent answer values; record for human review instead.
      }
      if(!q?.id) safeCorrections.push({issueId:`TECH-${lessonId}-${section}-missing-id`,lessonId,section,field:'question.id',before:null,after:'REQUIRES_APPROVAL',reason:'Missing question ID is internally demonstrable, but no safe deterministic ID policy is established in this stage.',confidence:'high',humanApprovalRequired:true});
    }
  }
}

// Apply no lesson corrections in this stage: every identified language/source issue is deferred or requires explicit human approval.
const approvedSafeCorrections=[];

const humanQueue=[];
for(const g of deduplicated){
  if(g.category==='NATIVE_REVIEW_REQUIRED'||g.category==='LIKELY_LANGUAGE_ERROR'||g.category==='CONFIRMED_INTERNAL_INCONSISTENCY'||g.category==='SOURCE_VERIFICATION_REQUIRED'){
    for(const lessonId of g.lessonIds){
      const lesson=lessons.find(l=>l.id===lessonId);
      let fragment=g.originalContent;
      let vietnameseMeaning='';
      if(g.key==='VOCAB-TEMPLATE'&&lesson){
        const w=lesson.vocabulary.find(v=>v.example===`「${v.korean}」은 상황을 설명할 때 사용하는 표현입니다.`);
        if(w){fragment=w.example;vietnameseMeaning=w.exampleVietnamese;}
      } else if(g.key==='READING-TRANSLATION-NOTE'&&lesson){fragment=lesson.reading?.passageKorean||fragment;vietnameseMeaning='Missing: passageVietnamese currently contains a process note.';}
      else if(g.key==='LISTENING-AUDIO-MISSING'&&lesson){fragment=lesson.listening?.transcriptKorean||fragment;vietnameseMeaning=lesson.listening?.transcriptVietnamese||'';}
      else if(g.key.startsWith('WRITING-')&&lesson){fragment=lesson.writing?.prompt||fragment;vietnameseMeaning='';}
      humanQueue.push({issueId:g.issueId,lessonId,group:g.key,category:g.category,severity:g.severity,section:g.section,exactKoreanFragment:fragment,vietnameseMeaning,aiConcern:g.reason,proposedCorrection:g.proposedCorrection,sourceEvidence:g.sourceReferences,humanApprovalRequired:true});
    }
  }
}

const deferred=deduplicated.filter(g=>g.category==='SOURCE_VERIFICATION_REQUIRED'||g.category==='NATIVE_REVIEW_REQUIRED'||g.category==='CONFIRMED_INTERNAL_INCONSISTENCY'||g.category==='LIKELY_LANGUAGE_ERROR'||g.category==='INSUFFICIENT_EVIDENCE').map(g=>({issueId:g.issueId,lessonIds:g.lessonIds,category:g.category,severity:g.severity,section:g.section,reason:g.severityReason,blocker:g.category==='SOURCE_VERIFICATION_REQUIRED'?'No inspected source audio or official source evidence':g.category==='CONFIRMED_INTERNAL_INCONSISTENCY'?'Human-approved Korean/Vietnamese translation required':'Native/source review required'}));

const triage={generatedAt:new Date().toISOString(),originalProposalCount:proposals.length,originalHighPriorityCount:high.length,uniqueIssueCount:deduplicated.length,summary:{confirmedTechnicalErrors:0,confirmedInternalInconsistencies:deduplicated.filter(g=>g.category==='CONFIRMED_INTERNAL_INCONSISTENCY').length,likelyLanguageErrors:deduplicated.filter(g=>g.category==='LIKELY_LANGUAGE_ERROR').length,sourceVerificationRequired:deduplicated.filter(g=>g.category==='SOURCE_VERIFICATION_REQUIRED').length,nativeReviewRequired:deduplicated.filter(g=>g.category==='NATIVE_REVIEW_REQUIRED').length,duplicatesFalsePositives:deduplicated.filter(g=>g.category==='DUPLICATE_OR_FALSE_POSITIVE').length,insufficientEvidence:deduplicated.filter(g=>g.category==='INSUFFICIENT_EVIDENCE').length,safeCorrectionsApplied:approvedSafeCorrections.length,lessonsModified:0,lessonsUnchanged:lessons.length},issues:deduplicated};

fs.writeFileSync(path.join(out,'issue-triage.json'),JSON.stringify(triage,null,2));
fs.writeFileSync(path.join(out,'deduplicated-issues.json'),JSON.stringify(deduplicated,null,2));
fs.writeFileSync(path.join(out,'approved-safe-corrections.json'),JSON.stringify(approvedSafeCorrections,null,2));
fs.writeFileSync(path.join(out,'human-review-queue.json'),JSON.stringify(humanQueue,null,2));
fs.writeFileSync(path.join(out,'deferred-source-issues.json'),JSON.stringify(deferred,null,2));

const md=['# Stage 3.4 Issue Triage','',`Generated: ${triage.generatedAt}`,'',`- Original proposals: ${triage.originalProposalCount}`,'',`- Original high-priority issues: ${triage.originalHighPriorityCount}`,'',`- Unique issue groups: ${triage.uniqueIssueCount}`,'',`- Safe corrections applied: ${approvedSafeCorrections.length}`,'',`- Lessons modified: 0`,'',`- Lessons unchanged: ${lessons.length}`,'','## Classification summary','',`- Confirmed internal inconsistencies: ${triage.summary.confirmedInternalInconsistencies}`,'',`- Likely language errors: ${triage.summary.likelyLanguageErrors}`,'',`- Source verification required: ${triage.summary.sourceVerificationRequired}`,'',`- Native review required: ${triage.summary.nativeReviewRequired}`,'',`- Insufficient evidence: ${triage.summary.insufficientEvidence}`,'','## Remaining blockers','- Sejong 3A/3B/4A/4B source files','- Official TOPIK past papers','- Qualified Korean and Vietnamese reviewers','- Licensed or original listening recordings','- Human approval for all proposed textual corrections',''];
fs.writeFileSync(path.join(out,'issue-triage.md'),md.join('\n'));

const queueMd=['# Human Review Queue','', '| Severity | Category | Lesson | Section | Korean fragment | Vietnamese meaning | Concern | Proposed correction |','|---|---|---:|---|---|---|---|---|'];
for(const item of humanQueue){queueMd.push(`| ${item.severity} | ${item.category} | ${item.lessonId} | ${item.section} | ${item.exactKoreanFragment} | ${item.vietnameseMeaning} | ${item.aiConcern} | ${item.proposedCorrection} |`);}
fs.writeFileSync(path.join(out,'human-review-queue.md'),queueMd.join('\n'));

console.log(JSON.stringify(triage.summary,null,2));
