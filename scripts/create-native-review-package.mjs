import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root=process.cwd();
const out=path.join(root,'content/native-review');
const lessonsDir=path.join(root,'content/lessons');
fs.mkdirSync(out,{recursive:true});

const triageDir=path.join(root,'content/issue-triage');
const issues=JSON.parse(fs.readFileSync(path.join(triageDir,'deduplicated-issues.json'),'utf8'));
const queue=JSON.parse(fs.readFileSync(path.join(triageDir,'human-review-queue.json'),'utf8'));
const lessonFiles=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=lessonFiles.map(f=>JSON.parse(fs.readFileSync(path.join(lessonsDir,f),'utf8')));

const packageItems=[];
for(const issue of issues){
  const examples=[];
  for(const lessonId of issue.lessonIds){
    const lesson=lessons.find(l=>l.id===lessonId);
    if(!lesson) continue;
    if(issue.key==='VOCAB-TEMPLATE'){
      const word=lesson.vocabulary.find(v=>v.example===`「${v.korean}」은 상황을 설명할 때 사용하는 표현입니다.`);
      if(word) examples.push({lessonId,relatedFragment:word.example,koreanWord:word.korean,vietnameseTranslation:word.exampleVietnamese,explanation:'Template vocabulary example; no separate explanation field.',aiConcern:'The same metalinguistic template is used for every target word and may not demonstrate a natural Korean collocation.'});
    } else if(issue.key==='READING-TRANSLATION-NOTE'){
      examples.push({lessonId,relatedFragment:lesson.reading.passageKorean,vietnameseTranslation:lesson.reading.passageVietnamese,explanation:'The reading passageVietnamese field is a production note, not an actual Korean-to-Vietnamese translation.',aiConcern:'Confirm whether the field should contain a translation or another learner-facing summary.'});
    } else if(issue.key==='LISTENING-AUDIO-MISSING'){
      examples.push({lessonId,relatedFragment:lesson.listening.transcriptKorean,vietnameseTranslation:lesson.listening.transcriptVietnamese,explanation:'Listening audio is missing; transcript remains available.',aiConcern:'Verify whether an original or licensed recording can be produced and whether the script is natural spoken Korean.'});
    } else if(issue.key.startsWith('WRITING-')){
      examples.push({lessonId,relatedFragment:lesson.writing.prompt,vietnameseTranslation:'',explanation:`Writing ${lesson.writing.question} rubric: ${(lesson.writing.rubric||[]).join(' | ')}`,aiConcern:'Final-stage writing coverage should be balanced against TOPIK II Q51–Q54 formats; source and examiner evidence is unavailable.'});
    }
  }

  let category='Other';
  if(issue.key==='VOCAB-TEMPLATE')category='Vocabulary';
  else if(issue.key==='READING-TRANSLATION-NOTE')category='Translation / Reading';
  else if(issue.key==='LISTENING-AUDIO-MISSING')category='Listening';
  else if(issue.key.startsWith('WRITING-'))category='Writing / TOPIK exam alignment';

  packageItems.push({
    issueId:issue.issueId,
    key:issue.key,
    category,
    status:'UNREVIEWED',
    nativeReviewed:false,
    sourceVerified:false,
    relatedLessonIds:issue.lessonIds,
    severity:issue.severity,
    aiConcern:issue.severityReason,
    aiProposedAlternative:issue.proposedCorrection,
    whyHumanJudgmentIsRequired:issue.category==='NATIVE_REVIEW_REQUIRED'?'Requires qualified judgment of Korean naturalness, usage, and/or TOPIK writing balance.':issue.category==='CONFIRMED_INTERNAL_INCONSISTENCY'?'Requires Korean/Vietnamese language judgment and an explicit decision about the intended field semantics.':'Requires inspection of external source evidence and/or licensing information.',
    questionsForReviewer:issue.key==='VOCAB-TEMPLATE'?[ 'Is the template sentence natural for all target words?', 'Should each item receive a separate collocation/example?', 'How should the Vietnamese translation be phrased?' ]:issue.key==='READING-TRANSLATION-NOTE'?[ 'Is the passageVietnamese field currently factual learner-facing content or only a production note?', 'Should it be replaced with a complete original Vietnamese translation?', 'Would the change alter the learning objective?' ]:issue.key==='LISTENING-AUDIO-MISSING'?[ 'Is the Korean script natural spoken Korean?', 'What speaker count and speaking speed are appropriate?', 'Can an original/licensed recording be supplied without claiming official TOPIK authenticity?' ]:[ 'Is the selected Writing 51–54 format appropriate for this lesson?', 'What structure and rubric are needed?', 'Should a final-stage lesson use a different mix of writing formats?'],
    suggestedAcceptanceCriteria:issue.key==='VOCAB-TEMPLATE'?[ 'At least one natural target-word context is supplied','Vietnamese meaning is precise','No POS or collocation error remains' ]:issue.key==='READING-TRANSLATION-NOTE'?[ 'The field contains accurate Korean-to-Vietnamese passage meaning','No production/process metadata is presented as translation','The learning objective remains unchanged' ]:issue.key==='LISTENING-AUDIO-MISSING'?[ 'Script is natural spoken Korean','Audio source/license is documented','Audio status never claims official TOPIK status' ]:[ 'Task format and rubric are accurate','Required output length is clear','No generated text is labelled official or authenticated'],
    surroundingExamples:examples,
    unresolvedEvidence:issue.category==='SOURCE_VERIFICATION_REQUIRED'?'Required: Sejong/official source evidence or licensed original audio policy.':issue.category==='CONFIRMED_INTERNAL_INCONSISTENCY'?'Required: reviewer decision and approved Korean/Vietnamese translation.':'Required: native Korean and/or TOPIK examiner review.'
  });
}

const worksheet=packageItems.map(item=>({
  reviewerName:'',reviewDate:'',koreanProficiencyQualification:'',issueId:item.issueId,relatedLessonIds:item.relatedLessonIds,verdict:'',correctedKorean:'',correctedVietnamese:'',explanation:'',reviewerComments:'',sourceEvidenceReference:'',nativeReviewed:false
}));

fs.writeFileSync(path.join(out,'native-review-package.json'),JSON.stringify(packageItems,null,2));
fs.writeFileSync(path.join(out,'native-review-worksheet.json'),JSON.stringify(worksheet,null,2));

const md=['# Native Korean Review Package','',`Generated: ${new Date().toISOString()}`,'','## Freeze status','- Frozen version: curriculum-freeze-20261211','- No lesson content was modified','- No issue is marked reviewed or source-verified','',`## Review groups: ${packageItems.length}`,''];
for(const item of packageItems){
  md.push(`## ${item.issueId} — ${item.category}`, '', `- Key: ${item.key}`,`- Severity: ${item.severity}`,`- Related lessons: ${item.relatedLessonIds.length}`,`- AI concern: ${item.aiConcern}`,`- AI alternative: ${item.aiProposedAlternative||'None'}`,`- Why human judgment is required: ${item.whyHumanJudgmentIsRequired}`,'','### Questions for reviewer',...item.questionsForReviewer.map(q=>`- ${q}`),'','### Acceptance criteria',...item.suggestedAcceptanceCriteria.map(a=>`- ${a}`),'','### Context examples',...item.surroundingExamples.slice(0,5).map((e,i)=>`- **${e.lessonId}**: ${e.relatedFragment||e.koreanWord||''} / ${e.vietnameseTranslation||e.explanation||''}`),'','---','');
}
fs.writeFileSync(path.join(out,'native-review-package.md'),md.join('\n'));

const csvHeader=['Reviewer name','Review date','Korean proficiency / qualification','Issue ID','Related lesson IDs','Verdict','Corrected Korean','Corrected Vietnamese','Explanation','Reviewer comments','Source evidence reference','Native reviewed'];
const csv=[csvHeader.join(',')];
for(const row of worksheet){csv.push([row.reviewerName,row.reviewDate,row.koreanProficiencyQualification,row.issueId,row.relatedLessonIds.join('; '),row.verdict,row.correctedKorean,row.correctedVietnamese,row.explanation,row.reviewerComments,row.sourceEvidenceReference,row.nativeReviewed].map(v=>`"${String(v).replaceAll('"','""')}"`).join(','));}
fs.writeFileSync(path.join(out,'native-review-worksheet.csv'),csv.join('\n'));

// Deliver exact internal inconsistency and source request notes.
const inconsistency=['# Internal Inconsistency Analysis','', '## ISSUE-0002 — Reading Vietnamese field','', '### Conflicting data','- `reading.passageKorean`: original Korean reading passage.','- `reading.passageVietnamese`: a production/process note describing that the passage was compiled by the project.','', '### Assessment','- Factual conflict: the field is not a Vietnamese translation; this is a learner-facing content inconsistency.','- Stylistic conflict: any wording choice remains to the reviewer.','- Affected fields: `reading.passageVietnamese`, potentially the learner UI and reading translation display.','- Learning objective: the passage itself and comprehension questions may remain unchanged; the missing translation is the affected feature.','', '### Evidence required','- A qualified Korean/Vietnamese reviewer to approve an accurate original Vietnamese translation.','- No source reference is required for an original passage, but source ownership/licensing should remain documented.','', '## Recommended status','- Do not modify automatically.','- Preserve the original Korean passage until the reviewer supplies an approved translation.'].join('\n');
fs.writeFileSync(path.join(out,'internal-inconsistency-analysis.md'),inconsistency);

const sourceRequest=['# Source Verification Request','', '## ISSUE-0003 — Missing listening audio','', '### Required source document or production material','- Licensed or original Korean listening script/recording.','- Sejong 3A/3B/4A/4B and/or official TOPIK listening material only if the project has permission and supplied files.','', '### Topic or level','- Lessons 1–142: listening scripts and questions are topic-specific.','- No exact textbook pages are known and must not be inferred.','', '### Evidence needed','- Source title, publisher, unit/page, license, and recording/usage rights.','- Verification of transcript accuracy and question-answer alignment.','- Confirmation that the recording is not being labelled official TOPIK audio unless sourced from an official/licensed file.','', '### Remaining uncertainty','- Listening scripts are AI/algorithmically generated rather than source-verified.','- Audio speaking speed, speaker roles, and accessibility remain unapproved.'].join('\n');
fs.writeFileSync(path.join(out,'source-verification-request.md'),sourceRequest);

// Snapshot checksums.
const checksums=[];
for(const file of lessonFiles){const content=fs.readFileSync(path.join(lessonsDir,file));checksums.push({file:`content/lessons/${file}`,sha256:crypto.createHash('sha256').update(content).digest('hex')});}
const archivePath=path.join(root,'src/data/curriculum.json');
const archiveBytes=fs.readFileSync(archivePath);
const snapshot={
  versionIdentifier:'curriculum-freeze-20261211-v1',snapshotTimestamp:new Date().toISOString(),lessonCount:lessonFiles.length,
  fileChecksums:checksums,archivePath:'src/data/curriculum.json',archiveSha256:crypto.createHash('sha256').update(archiveBytes).digest('hex'),
  schemaVersion:'1.0',unresolvedIssueCount:18,sourceVerifiedLessons:0,nativeReviewedLessons:0,
  reviewStatus:'FROZEN_PENDING_NATIVE_AND_SOURCE_REVIEW',lessonContentModifiedDuringFreeze:false
};
fs.writeFileSync(path.join(out,'curriculum-release-snapshot.json'),JSON.stringify(snapshot,null,2));

console.log(JSON.stringify({reviewGroups:packageItems.length,relatedLessons:[...new Set(packageItems.flatMap(i=>i.relatedLessonIds))].length,worksheetRows:worksheet.length,snapshotVersion:snapshot.versionIdentifier,lessonCount:snapshot.lessonCount},null,2));
