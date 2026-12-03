import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cells,design,version} from '../js/design.js';
import {cases,kinds,question,sentences} from '../js/stories.js';
import {keyframes} from './boards.mjs';

const ids=Object.keys(cases);
const manifest=JSON.parse(fs.readFileSync(new URL('../explanation-lab.config.json',import.meta.url)));
assert.equal(manifest.experimentVersion,version);
assert.deepEqual(manifest.conditions.sort(),Object.keys(cells).sort());
assert.equal(Object.keys(cells).length,12);
for(const id of ids)for(const side of ['left','right']){
  assert.equal(Object.values(cells).filter(c=>c.side===side&&c.lexicalFirst.includes(id)).length,3);
}
for(const cell of Object.keys(cells))for(let seed=0;seed<32;seed++){
  const p=design(seed,cell),training=p.screens.filter(s=>s.phase==='training');
  assert.deepEqual(p,design(seed,cell));
  assert.deepEqual(p.screens.slice(2,6),training);
  assert.deepEqual(new Set(training.map(s=>s.scenario)),new Set(ids));
  assert.equal(training.filter(s=>s.first_causative==='lexical').length,2);
  for(const s of training){
    const frames=keyframes(s.scenario,'training_'+s.first_causative);
    assert.deepEqual(frames.slice(-3).map(f=>f.caption),s.sentences.split('|'));
    assert.equal(frames.at(-3).caption,sentences(cases[s.scenario]).inchoative);
  }
  assert.deepEqual(new Set(p.events.map(e=>e.id+'_'+e.kind)),new Set(ids.flatMap(id=>kinds.map(k=>id+'_'+k))));
  assert.equal(p.screens.length,44);
  for(const [i,event] of p.events.entries()){
    const [story,a,b]=p.screens.slice(7+i*3,10+i*3);
    assert.equal(story.phase,'test_story');
    assert.deepEqual(new Set([a.prompt_type,b.prompt_type]),new Set(['lexical','periphrastic']));
    for(const [n,s] of [a,b].entries()){
      assert.equal(s.phase,'test_question');
      assert.equal(s.scenario,event.id);
      assert.equal(s.event_type,event.kind);
      assert.equal(s.prompt_position,n+1);
      assert.equal(s.prompt_text,question(cases[event.id],s.prompt_type));
    }
  }
}
console.log('Verified all 12 counterbalance cells across 32 seeds each.');
