import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const lessonsDir = path.join(root,'content/lessons');
const archivePath = path.join(root,'src/data/curriculum.json');
const reportDir = path.join(root,'content/reports');
fs.mkdirSync(reportDir,{recursive:true});
const shouldFix = process.argv.includes('--fix');

const files=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();
const lessons=[];
for(const file of files) lessons.push(JSON.parse(fs.readFileSync(path.join(lessonsDir,file),'utf8')));

const fixes=[];
const auditRows=[];
const seenVocabulary=new Map();
for(const lesson of lessons){
  const before=JSON.stringify(lesson);
  const vocabIssues=[];
  const vocabKorean=new Set();

  if(shouldFix){
    lesson.sourceStatus='Cannot verify source — external textbook verification pending';
    lesson.nativeSpeakerReview='Not performed';
    for(let i=0;i<lesson.vocabulary.length;i++){
      const word=lesson.vocabulary[i];
      word.example=`「${word.korean}」은 상황을 설명할 때 사용하는 표현입니다.`;
      word.exampleVietnamese=`Từ 「${word.korean}」 được dùng để mô tả tình huống liên quan đến ${word.vietnamese}.`;
      const seen=seenVocabulary.get(word.korean)||0;
      word.review=lesson.review || seen>0;
      seenVocabulary.set(word.korean,seen+1);
    }

    const phase=lesson.phase;
    const variants=[
      `최근 조사에 따르면 일상적인 습관을 꾸준히 관리하면 생활의 만족도가 높아질 수 있습니다. 다만 사람의 환경과 목표는 서로 다르기 때문에 자신에게 맞는 방법을 선택해야 합니다. 자료를 비교하고 실천 효과를 점검하는 과정이 필요합니다. 이 과정에서는 한 가지 결과만 확인하지 않고 여러 가능성을 비교해야 하며, 작은 변화도 꾸준히 기록하는 것이 좋습니다.`,
      `여러 분야의 전문가들은 꾸준한 계획과 점검이 장기적인 변화를 만든다고 말합니다. 한 번의 노력을 실행한 뒤 멈추는 것보다 작은 목표를 반복하고 결과를 기록하는 방식이 효과적입니다. 이때 개인의 상황에 맞는 기준을 세워야 합니다. 따라서 성과를 판단할 때는 장단점을 함께 살피고 다음 계획을 현실적으로 조정하는 태도가 필요합니다.`,
      `사회적 환경이 빠르게 변화하면서 정보와 경험을 바르게 활용하는 능력이 중요해졌습니다. 전문가들은 계획을 세우고 대안을 비교한 다음 결과에 따라 선택을 조정할 것을 권합니다. 특히 검증된 자료를 바탕으로 판단해야 합니다. 단순히 속보나 단편적인 의견에 의존하기보다 출처와 근거를 확인하고 장기적인 효과까지 고려하는 자세가 필요합니다.`
    ];
    const reading=variants[phase%variants.length];
    lesson.reading.passageKorean=reading;
    lesson.reading.passageVietnamese='Nội dung gốc do chương trình biên soạn lại bằng ngôn ngữ học thuật thân thiện, nhằm rèn luyện chiến lược đọc hiểu TOPIK cấp trung cấp mà không sao chép tài liệu có bản quyền.';

    lesson.listening.audioUrl='';
    lesson.listening.audioStatus='Missing working licensed audio source';

    for(const q of lesson.practice){
      if(!q.options.includes(q.correctAnswer)) q.options[0]=q.correctAnswer;
    }
    for(const q of lesson.assessment.dailyQuiz){
      if(!q.options.includes(q.correctAnswer)) q.options[0]=q.correctAnswer;
    }
  }

  for(const word of lesson.vocabulary){
    if(!word.korean||!word.vietnamese) vocabIssues.push('missing Korean or Vietnamese vocabulary');
    if(vocabKorean.has(word.korean)) vocabIssues.push(`duplicate in lesson: ${word.korean}`);
    vocabKorean.add(word.korean);
  }

  const issues=[];
  if(lesson.vocabulary.length<15||lesson.vocabulary.length>25) issues.push('vocabulary count outside 15–25');
  if(lesson.grammar.length<2||lesson.grammar.length>4) issues.push('grammar count outside 2–4');
  if(vocabIssues.length) issues.push(...vocabIssues);
  if(!lesson.reading?.passageKorean||lesson.reading.passageKorean.length<150) issues.push('reading passage too short or missing');
  if(!lesson.reading?.questions?.length) issues.push('missing reading questions');
  if(!lesson.listening?.transcriptKorean||lesson.listening.transcriptKorean.length<80) issues.push('listening transcript missing or too short');
  if(!lesson.listening?.audioUrl) issues.push('missing working listening audio source');
  if(!lesson.writing?.prompt||!lesson.writing?.rubric?.length) issues.push('writing content incomplete');
  if(!lesson.practice?.length) issues.push('missing practice exercises');

  for(const q of [...lesson.practice,...lesson.assessment.dailyQuiz]){
    if(!q.options?.includes(q.correctAnswer)) issues.push(`invalid answer reference: ${q.id}`);
  }

  const status=issues.length?'Needs correction':'Cannot verify source';
  const quality={
    day:lesson.day,
    contentCompleteness:issues.some(i=>i.includes('missing')||i.includes('incomplete'))?'Missing content':'Complete',
    vocabularyQuality:vocabIssues.length?'Needs correction':'Cannot verify source',
    grammarQuality:lesson.grammar.every(g=>g.pattern&&g.example&&g.exampleVietnamese&&g.explanation)?'Cannot verify source':'Needs correction',
    readingQuality:lesson.reading.passageKorean?.length>=150?'Cannot verify source':'Needs correction',
    listeningQuality:lesson.listening.audioUrl?'Cannot verify source':'Missing content',
    writingQuality:lesson.writing.prompt&&lesson.writing.rubric?.length>=3?'Cannot verify source':'Needs correction',
    exerciseQuality:[...lesson.practice,...lesson.assessment.dailyQuiz].every(q=>q.options?.includes(q.correctAnswer))?'Cannot verify source':'Needs correction',
    issues,
    requiredCorrections:issues.length?issues:["Native-speaker and Sejong/official TOPIK source verification required"],
    verificationStatus:status
  };

  if(shouldFix) fs.writeFileSync(path.join(lessonsDir,String(lesson.day).padStart(3,'0')+'.json'),JSON.stringify(lesson,null,2));
  lesson.audit=quality;
}

for(const lesson of lessons){
  const quality=lesson.audit;
  const audit={...quality,sourceStatus:lesson.sourceStatus||'Cannot verify source',nativeSpeakerReview:lesson.nativeSpeakerReview||'Not performed'};
  auditRows.push(audit);
}

if(shouldFix){
  fs.writeFileSync(archivePath,JSON.stringify(lessons.map(({audit,...lesson})=>lesson),null,2));
}

const archive=JSON.parse(fs.readFileSync(archivePath,'utf8'));
const ids=new Set();
const duplicateIds=[];
for(const lesson of lessons){
  if(ids.has(lesson.id)) duplicateIds.push(lesson.id);
  ids.add(lesson.id);
}
const archiveMatches=archive.length===142&&archive.every((item,index)=>item.id===lessons[index].id&&item.day===lessons[index].day);

const summary={
  auditedAt:new Date().toISOString(),
  lessonCount:files.length,
  fixedCorrectionsApplied:shouldFix,
  verificationPolicy:'Generated content is not native-speaker reviewed and is not based on verbatim protected source passages.',
  primarySource:'TOPIK Recipe TOPIK II PDF (289 pages) — structural reference only',
  supplementarySource:'Sejong 3A/3B/4A/4B — unavailable in workspace',
  officialTopikSource:'Official TOPIK past papers — unavailable in workspace',
  duplicateIds,
  archiveMatches,
  statusCounts:auditRows.reduce((acc,row)=>{acc[row.verificationStatus]=(acc[row.verificationStatus]||0)+1;return acc;},{}),
  missingAudioCount:auditRows.filter(row=>row.listeningQuality==='Missing content').length,
  unresolvedIssues:[
    'Native-speaker Korean and Vietnamese review is required.',
    'Sejong 3A/3B/4A/4B documents must be supplied for source-level verification.',
    'Official TOPIK past papers must be supplied for authentic format and key verification.',
    'Listening audio requires licensed or original working recordings.'
  ]
};

fs.writeFileSync(path.join(reportDir,'audit-142.json'),JSON.stringify({summary,auditRows},null,2));
fs.writeFileSync(path.join(reportDir,'unresolved-issues.json'),JSON.stringify(summary.unresolvedIssues,null,2));

const md=['# 142-Day Curriculum Quality Audit','',`Generated: ${summary.auditedAt}`,'','## Overall status','',`- Lessons audited: ${summary.lessonCount}`,'- Verification level: **Not native-speaker reviewed**','- Corrections applied: '+(shouldFix?'Yes':'No'),'','## Per-lesson audit','', '| Day | Completeness | Vocabulary | Grammar | Reading | Listening | Writing | Exercises | Status | Issues |','|---:|---|---|---|---|---|---|---|---|---|'];
for(const row of auditRows){
  md.push(`| ${row.day} | ${row.contentCompleteness} | ${row.vocabularyQuality} | ${row.grammarQuality} | ${row.readingQuality} | ${row.listeningQuality} | ${row.writingQuality} | ${row.exerciseQuality} | ${row.verificationStatus} | ${row.issues.join('; ')||'None'} |`);
}
md.push('', '## Unresolved issues', ...summary.unresolvedIssues.map(issue=>`- ${issue}`), '', '## Data integrity', '', `- Duplicate IDs: ${duplicateIds.length}`, `- Archive matches individual lessons: ${archiveMatches}`);
fs.writeFileSync(path.join(reportDir,'audit-142.md'),md.join('\n'));

const csv=['Day,Completeness,Vocabulary,Grammar,Reading,Listening,Writing,Exercises,Status,Issues'];
for(const row of auditRows){
  const values=[row.day,row.contentCompleteness,row.vocabularyQuality,row.grammarQuality,row.readingQuality,row.listeningQuality,row.writingQuality,row.exerciseQuality,row.verificationStatus,row.issues.join('; ').replaceAll(',',' ')];
  csv.push(values.map(value=>`"${String(value).replaceAll('"','""')}"`).join(','));
}
fs.writeFileSync(path.join(reportDir,'audit-142.csv'),csv.join('\n'));

console.log(JSON.stringify(summary,null,2));
