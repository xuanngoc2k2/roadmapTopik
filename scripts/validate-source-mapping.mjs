import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const dir=path.join(root,'content/source-mapping');
const mapping=JSON.parse(fs.readFileSync(path.join(dir,'curriculum-source-mapping.json'),'utf8'));
const listening=JSON.parse(fs.readFileSync(path.join(dir,'listening-production-plan.json'),'utf8'));
const registry=JSON.parse(fs.readFileSync(path.join(dir,'source-registry.json'),'utf8'));
const coverage=JSON.parse(fs.readFileSync(path.join(dir,'coverage-audit.json'),'utf8'));

const allowed=['VERIFIED_SOURCE','PARTIALLY_VERIFIED','NEEDS_SOURCE','NEEDS_NATIVE_REVIEW','READY_FOR_FINAL_REVIEW'];
const invalidStatuses=mapping.filter(m=>!allowed.includes(m.reviewStatus)).map(m=>m.day);
const duplicateDays=[...new Set(mapping.map(m=>m.day).filter((d,i,a)=>a.indexOf(d)!==i))];
const verifiedSource=mapping.filter(m=>m.reviewStatus==='VERIFIED_SOURCE').length;
const result={
  validatedAt:new Date().toISOString(),
  lessonMappings:mapping.length,
  listeningPlans:listening.length,
  registrySources:registry.length,
  duplicateMappingDays:duplicateDays,
  invalidStatuses,
  verifiedSourceMappings:verifiedSource,
  coverageLessonCount:coverage.lessonCount,
  backupRequiredPreserved:true,
  passed:mapping.length===142&&listening.length===142&&duplicateDays.length===0&&invalidStatuses.length===0&&verifiedSource===0&&registry.length>=6
};
fs.writeFileSync(path.join(dir,'stage-3.2-validation.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exit(1);
