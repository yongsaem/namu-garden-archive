// 저장소 루트에서: npm test   (또는 node tests/run.mjs)
import { runScenarios } from './scenarios.mjs';
import { sweepCharacters } from './sweep-characters.mjs';
import { sweepGear } from './sweep-gear.mjs';

const results = [];
console.log('■ 규칙 검사'); results.push(runScenarios());
console.log('■ 캐릭터 전체 스윕'); results.push(sweepCharacters());
console.log('■ 광추·유물 스윕'); results.push(sweepGear());

console.log('\n결과');
let failed = 0;
for (const r of results) { console.log(`  ${r.fails ? '✘' : '✔'} ${r.name}: ${r.runs}건 중 실패 ${r.fails}`); failed += r.fails; }
if (failed) process.exitCode = 1;
