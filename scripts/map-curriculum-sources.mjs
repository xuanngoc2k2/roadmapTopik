import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const lessonsDir=path.join(root,'content/lessons');
const outputDir=path.join(root,'content/source-mapping');
fs.mkdirSync(outputDir,{recursive:true});
const lessonFiles=fs.readdirSync(lessonsDir).filter(f=>f.endsWith('.json')).sort();

const mappings=[];
const listeningPlan=[];
const recommendedChanges=[];

const phases={
  1:{name:'Khởi động',objective:'Củng cố nền tảng, xây thói quen và nhận diện câu đơn/câu cơ bản'},
  2:{name:'Ngữ pháp nền tảng',objective:'Mở rộng cấu trúc trung cấp và quan hệ nguyên nhân-kết quả'},
  3:{name:'Mở rộng đọc hiểu',objective:'Tăng dần khả năng đọc quảng cáo, bài báo, so sánh và nội dung tin tức'},
  4:{name:'Nghe–viết thực chiến',objective:'Luyện chiến thuật nghe và kỹ năng viết 51–53'},
  5:{name:'Phản xạ TOPIK',objective:'Tăng tốc luyện đề, suy luận và kiểm soát thời gian'},
  6:{name:'Đích đến Level 3–4',objective:'Tổng ôn, mô phỏng mức độ TOPIK II và luyện writing 54'}
};

for(const file of lessonFiles){
  const lesson=JSON.parse(fs.readFileSync(path.join(lessonsDir,file),'utf8'));
  const day=lesson.day;
  const phase=lesson.phase;
  const reviewDay=lesson.review;
  const writingTask=lesson.writing?.question ?? (day>=121?54:day>=96?53:day>=71?52:51);
  const readingSkill=phase<=2?'Thông tin tường minh và ý chính ngắn':phase<=4?'So sánh, luận điểm và thông tin chi tiết':'Thông tin tổng hợp, suy luận và cấu trúc lập luận';
  const listeningSkill=phase<=2?'Nghe sự kiện, hướng dẫn và bối cảnh':phase<=4?'Nghe đối thoại công chúng, phỏng vấn và ý kiến':'Nghe phỏng vấn, giải thích, tranh luận và ghi chi tiết';
  const grammarTopics=lesson.grammar.map(g=>g.pattern);
  const vocabularyTopics=[...new Set(lesson.vocabulary.map(v=>v.vietnamese))].slice(0,8);
  const topicTypes=['일치','중심 생각','순서 배열','빈칸 채우기','그래프','소셜 상황과 반응','쓰기 51','쓰기 52','쓰기 53','쓰기 54'];
  const relevantTypes=[];
  if(phase>=1) relevantTypes.push('읽기: 내용 일치');
  if(phase>=2) relevantTypes.push('문법·어휘');
  if(phase>=3) relevantTypes.push('읽기: 중심 생각','읽기: 빈칸 채우기');
  if(phase>=4) relevantTypes.push('듣기: 상황과 반응','듣기: 대화와 인터뷰');
  if(phase>=5) relevantTypes.push('읽기: 순서 배열','읽기: 그래프');
  relevantTypes.push(`쓰기 ${writingTask}번`);

  const mapping={
    dayId:lesson.id,
    day,
    learningPhase:{phaseId:phase,phaseName:phases[phase].name},
    mainLearningObjective:phases[phase].objective,
    vocabularyTopics,
    grammarTopics,
    readingSkill,
    listeningSkill,
    writingSkill:`TOPIK II writing question ${writingTask}: ${lesson.writing.type}`,
    relevantTopikQuestionTypes:[...new Set(relevantTypes)],
    topikRecipeReferences:{verificationStatus:'PARTIALLY_VERIFIED',references:['Chapter 1 문법·어휘','Chapter 2 상황과 그에 따른 반응','Chapter 5 순서 배열','Chapter 6 빈칸 채우기','Chapter 7 그래프','Writing 51–54 chapters'],exactPageOrItemReferences:null,missingEvidence:'OCR-derived exact page/item references require manual verification.'},
    sejongReferences:{verificationStatus:'NEEDS_SOURCE',references:[],exactPageOrUnitReferences:null,missingEvidence:'Sejong Korean 3A/3B/4A/4B source files are not available.'},
    officialTopikReferences:{verificationStatus:'NEEDS_SOURCE',references:[],exactPaperOrQuestionReferences:null,missingEvidence:'Official TOPIK past papers and answer keys are not available.'},
    missingSourceEvidence:['Native-speaker review','Sejong source units','Official TOPIK past-paper evidence','Licensed/original listening recording'],
    reviewStatus:reviewDay?'NEEDS_NATIVE_REVIEW':'NEEDS_NATIVE_REVIEW'
  };
  mappings.push(mapping);

  const speakingSpeed=phase<=2?'80–100 syllables/minute':phase<=4?'100–130 syllables/minute':'130–150 syllables/minute';
  listeningPlan.push({
    dayId:lesson.id,
    day,
    scriptAvailable:Boolean(lesson.listening?.transcriptKorean),
    scriptLanguage:'Korean original generated during audit; Vietnamese translation available',
    requiredSpeakerCount:phase>=4?2:1,
    approximateDurationSeconds:phase<=2?25:phase<=4?35:45,
    difficulty:'TOPIK II '+(phase<=2?'Level 3 foundation':phase<=5?'Level 3–4':'Level 4'),
    speakingSpeed,
    contentStatus:'PENDING',
    audioSourceType:'ORIGINAL_PENDING_LICENSED_RECORDING',
    recordingGenerationStatus:'NOT_STARTED',
    externalAudioUrl:lesson.listening?.audioUrl||null,
    note:'No browser speech or synthetic link should be labelled official TOPIK audio.'
  });

  if(!lesson.listening?.audioUrl){
    recommendedChanges.push({
      day,
      originalContent:'Listening section has no external audio source.',
      proposedChange:'Record or license an original Korean listening file matching the existing transcript and add the URL only after QC.',
      reason:'Listening content cannot currently be completed through a reliable accessible recording.',
      supportingSource:'Missing source evidence; no source-level listening claim.',
      confidenceLevel:'High for missing-content status; low for final audio format until a source is supplied.'
    });
  }
}

fs.writeFileSync(path.join(outputDir,'curriculum-source-mapping.json'),JSON.stringify(mappings,null,2));
fs.writeFileSync(path.join(outputDir,'listening-production-plan.json'),JSON.stringify(listeningPlan,null,2));
fs.writeFileSync(path.join(outputDir,'recommended-source-changes.json'),JSON.stringify(recommendedChanges,null,2));

const md=['# 142-Lesson Curriculum Source Mapping','',`Generated: ${new Date().toISOString()}`,'','Status rule: no lesson is labelled `VERIFIED_SOURCE` until source evidence is inspected.','', '| Day | Phase | Objective | Main grammar | Reading | Listening | Writing | Status | Missing evidence |','|---:|---|---|---|---|---|---|---|---|'];
for(const m of mappings){md.push(`| ${m.day} | ${m.learningPhase.phaseName} | ${m.mainLearningObjective} | ${m.grammarTopics.slice(0,3).join(', ')} | ${m.readingSkill} | ${m.listeningSkill} | ${m.writingSkill} | ${m.reviewStatus} | ${m.missingSourceEvidence.join('; ')} |`);}
fs.writeFileSync(path.join(outputDir,'curriculum-source-mapping.md'),md.join('\n'));

const listeningMd=['# Listening Production Plan','', '| Day | Script | Speakers | Duration | Speed | Source status | Recording status |','|---:|---|---:|---:|---|---|---|'];
for(const item of listeningPlan){listeningMd.push(`| ${item.day} | ${item.scriptAvailable?'Yes':'No'} | ${item.requiredSpeakerCount} | ${item.approximateDurationSeconds}s | ${item.speakingSpeed} | ${item.audioSourceType} | ${item.recordingGenerationStatus} |`);}
fs.writeFileSync(path.join(outputDir,'listening-production-plan.md'),listeningMd.join('\n'));

const summary={lessonMappings:mappings.length,listeningPlans:listeningPlan.length,recommendedChanges:recommendedChanges.length,verifiedSourceMappings:mappings.filter(m=>m.reviewStatus==='VERIFIED_SOURCE').length,generatedAt:new Date().toISOString()};
console.log(JSON.stringify(summary,null,2));
