(() => {
  'use strict';
  const {language, cases, kinds, question, sentences} = globalThis.CausationPilot;

  const version=language==='novel'?'learning-causation-adult-pilot2-novel-1.1.3':'learning-causation-adult-pilot2-1.1.3';
  const ids=Object.keys(cases);
  const cells={};
  for(const [i,a] of ids.entries())for(const b of ids.slice(i+1))for(const side of ['left','right']){
    cells[[a,b,side].join('_')]={lexicalFirst:[a,b],side};
  }
  function design(seed,assigned){
    let state=seed>>>0;
    function random(){
      state=(state+0x6D2B79F5)>>>0;
      let t=Math.imul(state^(state>>>15),state|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    }
    function shuffle(rows){
      const result=rows.slice();
      for(let i=result.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];
      }
      return result;
    }
    const randomCell=shuffle(Object.keys(cells))[0], cell=assigned||randomCell;
    if(!Object.hasOwn(cells,cell))throw Error('Unrecognized counterbalance assignment.');
    const {lexicalFirst,side}=cells[cell];
    const training=shuffle(ids);
    const events=[];
    const screens=[{phase:'consent'},{phase:'instructions'}];
    for(const [index,id] of training.entries()){
      const first=lexicalFirst.includes(id)?'lexical':'periphrastic';
      const other=first==='lexical'?'periphrastic':'lexical';
      const forms=[first,'inchoative',other];
      screens.push({phase:'training',scenario:id,training_position:index+1,first_causative:first,
        sentence_order:forms.join('|'),sentences:forms.map((k,i)=>(i===0?'Look! ':'')+sentences(cases[id])[k]).join('|'),
        media:id+'_training_'+first+'.mp4'});
      screens.push({phase:'story_intro',scenario:id,block_position:index+1});
      for(const [within,kind] of shuffle(kinds).entries()){
        events.push({id,kind});
        const base={scenario:id,event_type:kind,event_position:events.length,
          block_position:index+1,within_block_position:within+1};
        screens.push({...base,phase:'test_story',media:id+'_'+kind+'.mp4'});
        const prompts=shuffle(['lexical','periphrastic']);
        prompts.forEach((form,i)=>screens.push({...base,phase:'test_question',prompt_type:form,
          prompt_position:i+1,prompt_text:question(cases[id],form)}));
        screens.push({...base,phase:'test_question',prompt_type:'counterfactual',prompt_position:3,
          prompt_text:question(cases[id],'counterfactual'),final_image:id+'_'+kind+'_end.jpg'});
      }
    }
    screens.push({phase:'demographics'});
    return {cell,side,training,events,lexicalFirst,screens};
  }

  Object.assign(globalThis.CausationPilot, {version, cells, design});
})();
