import test from 'node:test';
import assert from 'node:assert/strict';
import {ACADEMY,pathwayProgress,academyPrompt} from '../src/data/pathway.js';
import {QUEST_LIBRARY,questFromTemplate} from '../src/data/library.js';
test('six sequential, bilingual, independently tracked milestones in library',()=>{
 assert.equal(ACADEMY.length,6);
 for(const e of ACADEMY){assert.equal(e.ko.steps.length,e.en.steps.length);assert.ok(QUEST_LIBRARY.includes(e));}
 assert.equal(pathwayProgress([]).filter(p=>p.done).length,0);
 const a=questFromTemplate(ACADEMY[0],'ko',()=> 'q1');
 a.completedAt='2026-12-28';a.learned='evidence evidence evidence';assert.equal(pathwayProgress([a])[0].done,false);
 a.steps.forEach(s=>s.done=true);assert.equal(pathwayProgress([a])[0].done,true);
 a.learned='short';assert.equal(pathwayProgress([a])[0].done,false);
 assert.match(academyPrompt('en'),/never supply finished assignments/);
});
