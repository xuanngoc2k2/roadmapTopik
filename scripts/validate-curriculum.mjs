import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const root = process.cwd();
const schema = JSON.parse(fs.readFileSync(path.join(root,'content/schemas/lesson.schema.json'),'utf8'));
const ajv = new Ajv2020({allErrors:true,strict:false}); addFormats(ajv);
const validate = ajv.compile(schema);
const files = fs.readdirSync(path.join(root,'content/lessons')).filter((name)=>name.endsWith('.json')).sort();
let invalid = 0;
const issues=[];
for (const file of files) {
  const lesson=JSON.parse(fs.readFileSync(path.join(root,'content/lessons',file),'utf8'));
  if (!validate(lesson)) { invalid++; issues.push({file,errors:validate.errors}); }
  if (!lesson.assessment?.passingCriteria) issues.push({file,errors:['missing passing criteria']});
}
if (files.length!==142) issues.push({errors:[`expected 142 lessons, found ${files.length}`]});
const archive=JSON.parse(fs.readFileSync(path.join(root,'src/data/curriculum.json'),'utf8'));
const days=[...new Set(archive.map((x)=>x.day))].sort((a,b)=>a-b);
if (days.length!==142 || days[0]!==1 || days[141]!==142) issues.push({errors:['archive day sequence is incomplete']});
console.log(JSON.stringify({schemaValidFiles:files.length-invalid,invalidFiles:invalid,lessonFiles:files.length,uniqueArchiveDays:days.length,issues:issues.slice(0,20)},null,2));
process.exit(issues.length?1:0);
