import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../js/stories.js';
import '../js/design.js';

const {cells, design, version, cases, kinds, question, sentences} = globalThis.CausationPilot;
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
  assert.deepEqual(p.screens.filter((s,i)=>i>=2&&(i-2)%11===0&&i<46),training);
  assert.deepEqual(new Set(training.map(s=>s.scenario)),new Set(ids));
  assert.equal(training.filter(s=>s.first_causative==='lexical').length,2);
  assert.equal(p.screens.filter(s=>s.phase==='story_intro').length,4);
  for(const s of training){
    const pause=p.screens[p.screens.indexOf(s)+1];
    assert.equal(pause.phase,'story_intro');
    assert.equal(pause.scenario,s.scenario);
    const lines=s.sentences.split('|');
    assert.equal(lines[0],sentences(cases[s.scenario]).inchoative);
    assert.equal(lines[1],sentences(cases[s.scenario])[s.first_causative]);
  }
  assert.deepEqual(new Set(p.events.map(e=>e.id+'_'+e.kind)),new Set(ids.flatMap(id=>kinds.map(k=>id+'_'+k))));
  assert.equal(p.screens.length,47);
  for(const [i,event] of p.events.entries()){
    const block=Math.floor(i/3), start=4+block*11+(i%3)*3;
    const [story,a,b]=p.screens.slice(start,start+3);
    assert.equal(event.id,p.training[block]);
    assert.equal(story.within_block_position,i%3+1);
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
