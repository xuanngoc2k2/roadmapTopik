import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const root=process.cwd();
const dir=path.join(root,'content/lessons');
const archivePath=path.join(root,'src/data/curriculum.json');
const schema=JSON.parse(fs.readFileSync(path.join(root,'content/schemas/lesson.schema.json'),'utf8'));
const ajv=new Ajv2020({allErrors:true,strict:false});addFormats(ajv);
const validate=ajv.compile(schema);
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort();
const lessons=[];const errors=[];
for(const file of files){
  const lesson=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')); lessons.push(lesson);
  if(!validate(lesson)) errors.push({day:lesson.day,file,errors:validate.errors?.map(e=>e.message)});
}
const ids=lessons.map(l=>l.id);const duplicateIds=[...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
const missingFields=[];const invalidAnswers=[];
for(const lesson of lessons){
  if(!lesson.vocabulary?.length||!lesson.grammar?.length||!lesson.reading?.passageKorean||!lesson.listening?.transcriptKorean||!lesson.writing?.prompt||!lesson.practice?.length||!lesson.assessment?.dailyQuiz) missingFields.push(lesson.day);
  for(const q of [...lesson.practice,...lesson.assessment.dailyQuiz]){
    if(!q.options?.includes(q.correctAnswer)) invalidAnswers.push({day:lesson.day,id:q.id,correctAnswer:q.correctAnswer});
  }
}
const archive=JSON.parse(fs.readFileSync(archivePath,'utf8')); 
const archiveMatches=archive.length===142&&archive.every((item,i)=>item.id===lessons[i]?.id&&item.day===lessons[i]?.day);
const missingAudio=lessons.filter(l=>!l.listening?.audioUrl).length;
const result={validatedAt:new Date().toISOString(),lessonFiles:files.length,uniqueIds:ids.length===new Set(ids).size,schemaInvalid:errors.length,duplicateIds,missingFields,invalidAnswers,archiveLessonCount:archive.length,archiveMatches,missingAudioCount:missingAudio,passed:errors.length===0&&duplicateIds.length===0&&missingFields.length===0&&invalidAnswers.length===0&&archiveMatches&&files.length===142&&archive.length===142};
fs.writeFileSync(path.join(root,'content/reports/final-validation.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(!result.passed) process.exit(1);
