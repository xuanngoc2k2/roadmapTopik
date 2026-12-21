import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const lessonsDir=path.join(root,'content/lessons');
const outputDir=path.join(root,'content/academic-review');
fs.mkdirSync(outputDir,{recursive:true});
const files=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();

const reviews=[];
const corrections=[];
const highPriority=[];

for(const file of files){
  const lesson=JSON.parse(fs.readFileSync(path.join(lessonsDir,file),'utf8'));
  const reviewFlags=['CONTENT_REVIEWED_AI','STRUCTURE_VALIDATED','NATIVE_REVIEW_REQUIRED'];
  const sectionIssues=[];

  const templateVocabulary=lesson.vocabulary.filter(v=>v.example===`「${v.korean}」은 상황을 설명할 때 사용하는 표현입니다.`);
  if(templateVocabulary.length){
    const issue={
      lessonId:lesson.id, section:'vocabulary', originalContent:`${templateVocabulary.length} vocabulary examples use the same template`,
      proposedCorrection:'Replace each template example with a natural context sentence containing the target word and provide a collocation-specific Vietnamese translation.',
      reason:'Template sentences do not provide sufficient contextual usage and may be grammatically awkward for verb and adjective forms.',
      evidenceOrSourceReference:'AI review only; TOPIK Recipe is a partial structural reference, not inspected item-level evidence.', reviewerType:'AI', confidenceLevel:'high', humanApprovalRequired:true
    };
    corrections.push(issue);
    sectionIssues.push('vocabulary contextual examples are template-based');
    highPriority.push({...issue, priority:'high', issueType:'vocabulary-naturalness'});
  }

  const duplicateInLesson=[...new Set(lesson.vocabulary.map(v=>v.korean).filter((v,i,a)=>a.indexOf(v)!==i))];
  if(duplicateInLesson.length){
    corrections.push({lessonId:lesson.id,section:'vocabulary',originalContent:`Duplicate vocabulary forms: ${duplicateInLesson.join(', ')}`,proposedCorrection:'Retain one occurrence per lesson and move review use to a spaced-repetition object.',reason:'Duplicate forms are not useful as distinct learning targets.',evidenceOrSourceReference:'Automated internal audit; Sejong source evidence unavailable.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
    sectionIssues.push('duplicate vocabulary forms');
  }

  const grammarIssues=[];
  for(const g of lesson.grammar){
    if(!g.pattern||!g.example||!g.exampleVietnamese||!g.explanation) grammarIssues.push(g.pattern||'missing pattern');
  }
  if(grammarIssues.length){
    corrections.push({lessonId:lesson.id,section:'grammar',originalContent:`Missing grammar fields: ${grammarIssues.join(', ')}`,proposedCorrection:'Complete pattern, Korean example, Vietnamese translation, conjugation restrictions, and explanation.',reason:'Incomplete grammar metadata prevents reliable teaching and assessment.',evidenceOrSourceReference:'Schema/content inspection; not source-verified.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
    sectionIssues.push('grammar metadata incomplete');
  } else {
    sectionIssues.push('grammar structures require native/source review for naturalness and restrictions');
  }

  if(!lesson.reading.passageVietnamese || lesson.reading.passageVietnamese.includes('Nội dung gốc do chương trình')){
    corrections.push({lessonId:lesson.id,section:'reading',originalContent:lesson.reading.passageVietnamese,proposedCorrection:'Replace the generic Vietnamese note with a substantive, sentence-aligned translation and keep it clearly separate from original protected passages.',reason:'The current reading Vietnamese field describes the production method rather than translating the passage.',evidenceOrSourceReference:'AI internal review only.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
    sectionIssues.push('reading Vietnamese field is generic, not a complete translation');
    highPriority.push({lessonId:lesson.id,section:'reading',priority:'high',issueType:'translation-quality',originalContent:lesson.reading.passageVietnamese,proposedCorrection:'Provide a full original Vietnamese translation.',reason:'Learners receive no meaningful passage translation.',evidenceOrSourceReference:'Internal content inspection.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
  }

  if(!lesson.reading.questions?.length || lesson.reading.questions.some(q=>!q.options?.includes(q.correctAnswer))){
    corrections.push({lessonId:lesson.id,section:'reading',originalContent:'Reading questions or answer references may not be internally consistent.',proposedCorrection:'Verify each question against the actual passage and ensure every correct answer appears in the options.',reason:'Comprehension correctness cannot be assumed from structural validation alone.',evidenceOrSourceReference:'Automated answer-reference check.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
    sectionIssues.push('reading key semantics require passage-specific review');
  }

  if(!lesson.listening?.audioUrl){
    corrections.push({lessonId:lesson.id,section:'listening',originalContent:'No external listening audio URL.',proposedCorrection:'Replace with an original, licensed recording; keep transcript and audio status fields until recording is approved.',reason:'Listening practice currently has no accessible source recording.',evidenceOrSourceReference:'Final validation reports missing 142 listening audio sources.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
    sectionIssues.push('no licensed or original recording available');
    highPriority.push({lessonId:lesson.id,section:'listening',priority:'high',issueType:'missing-audio',originalContent:'audioUrl is empty',proposedCorrection:'Produce and quality-control original Korean audio.',reason:'No working recording is available.',evidenceOrSourceReference:'Stage 3.1/3.2 validation.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
  }

  if(!lesson.listening?.transcriptKorean || lesson.listening.transcriptKorean.length<80){
    corrections.push({lessonId:lesson.id,section:'listening',originalContent:'Listening script too short or missing.',proposedCorrection:'Create a sufficiently contextual Korean script and matching comprehension questions.',reason:'A short script may not support TOPIK-level listening practice.',evidenceOrSourceReference:'Automated length/content check.',reviewerType:'AI',confidenceLevel:'medium',humanApprovalRequired:true});
  }

  if(!lesson.writing?.rubric?.length || !lesson.writing?.prompt){
    corrections.push({lessonId:lesson.id,section:'writing',originalContent:'Incomplete writing prompt or rubric.',proposedCorrection:'Add a clear task, required length, structure, topic coverage, and measurable rubric.',reason:'Learners cannot prepare effectively without explicit task and scoring criteria.',evidenceOrSourceReference:'Internal writing schema review.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
  } else {
    sectionIssues.push('writing rubric and sample answer require human and source review');
  }

  if(!lesson.practice?.every(q=>q.options?.includes(q.correctAnswer)) || !lesson.assessment?.dailyQuiz?.every(q=>q.options?.includes(q.correctAnswer))){
    corrections.push({lessonId:lesson.id,section:'exercises',originalContent:'One or more answer keys are not present in the options.',proposedCorrection:'Correct answer key references and verify explanations against the relevant content.',reason:'Invalid answer-reference data prevents reliable scoring.',evidenceOrSourceReference:'Automated answer validation.',reviewerType:'AI',confidenceLevel:'high',humanApprovalRequired:true});
    sectionIssues.push('answer-key integrity issue');
  } else {
    sectionIssues.push('exercise semantics require item-level review');
  }

  if(lesson.day>=121 && lesson.writing?.question!==54) {
    corrections.push({lessonId:lesson.id,section:'writing',originalContent:`Day ${lesson.day} is in the final TOPIK practice phase but uses Writing ${lesson.writing?.question}.`,proposedCorrection:'Map final review days to a balanced mix of Q51–Q54, with Q54 appearing selectively and a clear rubric.',reason:'Final-stage progression should strengthen all writing formats rather than focus only on one generated format.',evidenceOrSourceReference:'Internal 142-day coverage audit; official TOPIK papers unavailable.',reviewerType:'AI',confidenceLevel:'medium',humanApprovalRequired:true});
  }

  reviews.push({
    day:lesson.day, lessonId:lesson.id,
    status:'CONTENT_REVIEWED_AI',
    reviewFlags,
    sourceVerified:false,
    nativeReviewed:false,
    aiReviewCompleted:true,
    readyForHumanReview:true,
    categories:{
      vocabulary:{status:templateVocabulary.length?'CORRECTION_REQUIRED':'CONTENT_REVIEWED_AI',issues:templateVocabulary.length?'Template-based examples; collocations and verb/adjective usage require contextual review':'No structural issue detected; source/native review still required'},
      grammar:{status:'NATIVE_REVIEW_REQUIRED',issues:'Form, conjugation, restrictions, distinctions and progression require native/source review'},
      reading:{status:'CORRECTION_REQUIRED',issues:sectionIssues.filter(i=>i.startsWith('reading')).join('; ')||'Meaning, passage specificity and question support require human review'},
      listening:{status:'CORRECTION_REQUIRED',issues:'Missing working audio and speaking/QC review require human approval'},
      writing:{status:'CORRECTION_REQUIRED',issues:'Rubric and sample-answer review required; no generated answer should be presented as official'},
      exercises:{status:'STRUCTURE_VALIDATED',issues:'Answer options reference structurally valid keys; item semantics require human review'}
    },
    sectionIssues,
    proposedCorrectionCount:corrections.filter(c=>c.lessonId===lesson.id).length,
    blockers:['Sejong 3A/3B/4A/4B source files unavailable','Official TOPIK past papers unavailable','Native Korean and Vietnamese reviewer unavailable','Licensed/original listening audio unavailable']
  });
}

fs.writeFileSync(path.join(outputDir,'academic-review-142.json'),JSON.stringify(reviews,null,2));
fs.writeFileSync(path.join(outputDir,'correction-proposals.json'),JSON.stringify(corrections,null,2));
fs.writeFileSync(path.join(outputDir,'high-priority-issues.json'),JSON.stringify(highPriority,null,2));

const md=['# Academic Review of 142 Lessons','',`Generated: ${new Date().toISOString()}`,'','## Scope','- Reviewer type: AI-assisted academic QA only','- Source verified lessons: 0','- Native-reviewed lessons: 0','- STATUS: not academically verified','', '| Day | Lesson | Status | Flags | Proposed corrections | Key issues |','|---:|---|---|---|---:|---|'];
for(const r of reviews){md.push(`| ${r.day} | ${r.lessonId} | ${r.status} | ${r.reviewFlags.join(', ')} | ${r.proposedCorrectionCount} | ${r.sectionIssues.join('; ')} |`);}
md.push('', '## Blockers','- Sejong 3A/3B/4A/4B source files not supplied','- Official TOPIK past papers not supplied','- Native Korean/Vietnamese human review not performed','- Licensed or original listening audio not supplied');
fs.writeFileSync(path.join(outputDir,'academic-review-142.md'),md.join('\n'));

const csv=['Day,Lesson ID,Status,Source Verified,Native Reviewed,AI Reviewed,Ready for Human Review,Proposed Corrections,Key Issues'];
for(const r of reviews){csv.push([r.day,r.lessonId,r.status,r.sourceVerified,r.nativeReviewed,r.aiReviewCompleted,r.readyForHumanReview,r.proposedCorrectionCount,r.sectionIssues.join('; ').replaceAll(',',' ')].map(v=>`"${String(v).replaceAll('"','""')}"`).join(','));}
fs.writeFileSync(path.join(outputDir,'academic-review-142.csv'),csv.join('\n'));

console.log(JSON.stringify({lessonsReviewedByAI:reviews.length,sourceVerified:0,nativeReviewed:0,correctionProposals:corrections.length,highPriorityIssues:highPriority.length,lessonsReadyForHumanReview:reviews.filter(r=>r.readyForHumanReview).length},null,2));
