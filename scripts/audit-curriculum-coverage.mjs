import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const dir=path.join(root,'content/lessons');
const out=path.join(root,'content/source-mapping');
fs.mkdirSync(out,{recursive:true});
const lessons=fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));

const duplicateWithin=[];
const duplicateAcross=[];
const seen=new Map();
for(const lesson of lessons){
  const words=[...new Set(lesson.vocabulary.map(v=>v.korean))];
  if(words.length!==lesson.vocabulary.length) duplicateWithin.push({day:lesson.day,duplicateWords:lesson.vocabulary.map(v=>v.korean).filter((w,i,a)=>a.indexOf(w)!==i)});
  for(const word of words){seen.set(word,(seen.get(word)||0)+1);}
}
for(const [word,count] of seen){if(count>1) duplicateAcross.push({word,count});}

const reviewDays=lessons.filter(l=>l.review).length;
const writing={51:0,52:0,53:0,54:0};
for(const lesson of lessons){const q=lesson.writing?.question||51;if(writing[q]!==undefined)writing[q]++;}

const phaseCounts={};
for(const lesson of lessons)phaseCounts[lesson.phase]=(phaseCounts[lesson.phase]||0)+1;

const issues=[];
if(lessons.length!==142)issues.push('Lesson count is not 142');
if(reviewDays<12)issues.push('Review-day distribution is low');
if(writing[51]<20)issues.push('Q51 practice coverage is concentrated too narrowly');
if(writing[54]<8)issues.push('Q54 practice coverage may be insufficient');
if(duplicateWithin.length)issues.push('Some lessons contain duplicate Korean vocabulary entries');
if(duplicateAcross.filter(x=>x.count>8).length)issues.push('Several vocabulary items recur excessively without explicit source-verified spaced repetition rules');

const coverage={
  generatedAt:new Date().toISOString(),
  lessonCount:lessons.length,
  vocabulary:{
    averageItems:Number((lessons.reduce((sum,l)=>sum+l.vocabulary.length,0)/lessons.length).toFixed(2)),
    uniqueWords:seen.size,
    repeatedUniqueWords:duplicateAcross.length,
    duplicatesWithinLessons:duplicateWithin.length,
    spacedRepetitionSamples:duplicateAcross.slice(0,30),
    assessment:'NEEDS_SOURCE — repetition patterns are mechanically generated and must be checked against a source-based prerequisite map.'
  },
  grammar:{
    averageItems:Number((lessons.reduce((sum,l)=>sum+l.grammar.length,0)/lessons.length).toFixed(2)),
    phaseDistribution:[1,2,3,4,5,6].map(phase=>({phase,averageGrammarItems:Number((lessons.filter(l=>l.phase===phase).reduce((sum,l)=>sum+l.grammar.length,0)/(phaseCounts[phase]||1)).toFixed(2))})),
    assessment:'NEEDS_NATIVE_REVIEW — grammar order and prerequisites are not source-verified.'
  },
  reading:{assessment:'PARTIAL — passages are original but limited and generated in one repeating pattern; difficulty progression is not verified.'},
  listening:{assessment:'MISSING — no 142 lessons have a working external recording; only transcript text is available.'},
  writing:{distribution:writing,assessment:'STRUCTURALLY PRESENT but source authenticity and rubrics require native/official review.'},
  reviewDays:{count:reviewDays,lessonNumbers:lessons.filter(l=>l.review).map(l=>l.day)},
  phaseCounts,
  issues,
  statuses:{
    verification:'NEEDS_SOURCE',
    nativeReview:'NOT_PERFORMED',
    curriculumImport:'NOT_RECOMMENDED_BEFORE_SOURCE_INTEGRATION'
  }
};

fs.writeFileSync(path.join(out,'coverage-audit.json'),JSON.stringify(coverage,null,2));

const md=['# Curriculum Coverage Audit','',`Generated: ${coverage.generatedAt}`,'',`- Lessons: ${coverage.lessonCount}`,'- Verification: NEEDS_SOURCE','- Native review: NOT_PERFORMED','- Import: NOT_RECOMMENDED_BEFORE SOURCE INTEGRATION','', '## Progression','',`- Average vocabulary items: ${coverage.vocabulary.averageItems}`,'',`- Unique vocabulary forms: ${coverage.vocabulary.uniqueWords}`,'',`- Review days: ${reviewDays}`,'',`- Writing distribution: Q51 ${writing[51]}, Q52 ${writing[52]}, Q53 ${writing[53]}, Q54 ${writing[54]}`,'','## Issues','',...coverage.issues.map(i=>`- ${i}`),'','## Source-related limitations','- Sejong 3A/3B/4A/4B units are unavailable.','- Official TOPIK past-paper question and answer evidence is unavailable.','- Listening audio is unavailable.'];
fs.writeFileSync(path.join(out,'coverage-audit.md'),md.join('\n'));
console.log(JSON.stringify(coverage,null,2));
