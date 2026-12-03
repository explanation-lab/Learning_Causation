import {cases,upper} from './stories.js';
import {version,cells,design} from './design.js';
import {consent,demographics,DEMOGRAPHIC_FIELDS} from './forms.js';
const root=document.querySelector('#study');
const params=new URLSearchParams(location.search);
const review=params.get('researcher')==='1';
const online=!!params.get('study')&&!review;
const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const page=html=>'<div class="page">'+html+'</div>';
const button=(label,id,style='btn')=>`<button type="button" class="${style}" id="${id}">${label}</button>`;
const skip=label=>button(label,'skip','linkbtn');
const find=(el,sel)=>el.querySelector(sel);
let lab, js, plan, seed, active=0, session, storageKey, prior, declined=false;
function header(s){
  const item=s.scenario?upper(s.scenario)+' · ':'';
  if(s.phase==='training')return item+'training ('+s.first_causative+' first)';
  if(s.phase==='test_question')return item+s.event_type+' · '+s.prompt_type+' question';
  if(s.phase==='test_story')return item+s.event_type+' story';
  return upper(s.phase.replaceAll('_',' '));
}
function download(){
  const url=URL.createObjectURL(new Blob([js.data.get().csv()],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='causation-adult-v2-'+session+'.csv';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function checkpoint(next,receipt=null){
  if(!online)return;
  try {sessionStorage.setItem(storageKey,JSON.stringify({version,session,seed,next,rows:js.data.get().values(),receipt}));}catch{}
}
function showEnd(){
  if(declined){root.innerHTML=page('<h1>Thank you</h1><p>You may now close this window.</p>');return;}
  root.innerHTML=page('<h1>Thank you for taking part</h1><p>We are studying how English speakers use different ways of describing the same event. For example, do people give the same answer to “Which one toppled the tower?” and “Which one caused the tower to topple?”</p>'+
    '<p>In the examples, each person acted directly on an object. In the later stories, the person set something in motion, watched an event happen without intervening, or was busy doing something else. We will compare choices across these situations. This helps us design a study about how children learn causal verbs.</p>'+
    '<p>If you have questions about the study, please contact the Explanation Lab at <a href="mailto:sbn44@cornell.edu">sbn44@cornell.edu</a>.</p>'+
    '<p id="status" role="status"></p><div class="actions">'+button('Download data (CSV)','download','btn secondary')+'<span id="finish"></span></div>');
  document.querySelector('#download').onclick=download;
  const status=document.querySelector('#status'), action=document.querySelector('#finish');
  if(!online){status.textContent=review?'Researcher preview. You can download the preview data.':'You can download a copy of this session. This standalone link saves data by download.';return;}
  function saved(receipt){
    status.textContent='Your responses were saved. Receipt: '+receipt.id;
    if(receipt.redirectUrl&&lab.launch.mode==='production'){
      const a=document.createElement('a');a.className='button';a.href=receipt.redirectUrl;a.textContent='Finish';action.replaceChildren(a);
    }
  }
  async function save(){
    action.replaceChildren();status.textContent='Saving your responses…';
    try{
      const result=await lab.submit(js.data.get(),{showRetryScreen:false,metadata:{experimentVersion:version},durationMs:js.getTotalTime()});
      checkpoint(plan.screens.length,result);saved(result);
    }catch{
      status.textContent='Your responses could not be saved. Retry the save or download a copy.';
      action.innerHTML=button('Retry save','retry');find(action,'button').onclick=save;
    }
  }
  if(prior?.receipt)saved(prior.receipt);else save();
}
class StudyScreen {
  static info={name:'causation-screen',version:'2.0.0',parameters:{},data:{}};
  constructor(engine){this.engine=engine;}
  trial(el,t){
    const {screen:s,index}=t;active=index;
    let finished=false,timer;const t0=performance.now();
    const finish=(data={})=>{
      if(finished)return;finished=true;clearTimeout(timer);
      el.querySelector('video')?.pause();
      this.engine.finishTrial({screen_position:index+1,rt:Math.round(performance.now()-t0),...data});
    };
    if(review)document.querySelector('#jump').value=String(index);
    if(s.phase==='consent'){
      el.innerHTML=page(consent+'<label class="eligibility"><input type="checkbox" id="adult"> I am 18 years old or older.</label><div class="actions">'+button('I agree','agree')+button('I do not agree','decline','btn secondary')+'</div>');
      const agree=find(el,'#agree');agree.disabled=true;
      find(el,'#adult').onchange=e=>{agree.disabled=!e.target.checked;};
      agree.onclick=()=>finish({consent:true,adult_eligible:true});
      find(el,'#decline').onclick=()=>{declined=true;this.engine.abortExperiment('');};
    } else if(['instructions','test_instructions'].includes(s.phase)){
      const first=s.phase==='instructions';
      el.innerHTML=page('<h1>'+ (first?'Picture stories':'The next stories')+'</h1><p>'+
        (first?'First, watch four short examples. Read the sentences that appear with each picture. After the examples, you’ll watch twelve new stories.':'After each story, you will see two questions, one at a time. Choose the person or object you think each question asks about.')+'</p><p>You can skip any story or question.</p><div class="actions">'+button(first?'Start':'Continue','next')+'</div>');
      find(el,'#next').onclick=()=>{if(first&&!review){try{document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}}finish();};
    } else if(s.media){
      el.innerHTML='<section class="stage" aria-label="'+(s.phase==='training'?'Example':'Story')+'"><div class="frame movie"><video muted playsinline preload="auto" aria-label="Captioned picture story"></video></div><div class="media-message" role="status"></div>'+skip('Skip this story')+'</section>';
      const video=find(el,'video'),msg=find(el,'.media-message');
      const result=skipped=>finish({skipped,played_seconds:Number(video.currentTime.toFixed(3)),media_duration:Number.isFinite(video.duration)?video.duration:null});
      find(el,'#skip').onclick=()=>result(true);video.onended=()=>result(false);
      function retry(message,reload){
        if(finished)return;
        msg.innerHTML=message+' '+button(reload?'Reload story':'Play story','play','btn secondary');
        find(msg,'button').onclick=()=>{msg.replaceChildren();if(reload)video.load();play();};
      }
      function play(){video.play().catch(()=>{if(!video.error&&!finished)retry('',false);});}
      video.onerror=()=>retry('The story could not load.',true);
      video.src='assets/video/'+s.media;play();
    } else if(s.phase==='test_question'){
      const c=cases[s.scenario];
      const options=plan.side==='left'?['person','object']:['object','person'];
      const label=e=>e==='person'?c.name:'The '+c.item;
      el.innerHTML='<section class="stage"><h1>'+s.prompt_text+'</h1><div class="answers"><div class="frame"><img alt="'+options.map(label).join(' and ')+'" src="assets/img/'+s.scenario+'_'+plan.side+'.jpg"></div><div class="btnrow">'+
        options.map(e=>'<button disabled class="ans" data-entity="'+e+'">'+label(e)+'</button>').join('')+'</div></div>'+skip('Skip this question')+'</section>';
      const buttons=[...el.querySelectorAll('.ans')],image=el.querySelector('img');
      let start;const respond=(e,i)=>finish({skipped:!e,response_entity:e,response_label:e?label(e):null,response_side:e?['left','right'][i]:null,rt:start===undefined?null:Math.round(performance.now()-start)});
      const ready=()=>{timer=setTimeout(()=>{start=performance.now();buttons.forEach(b=>b.disabled=false);},600);};
      if(image.complete&&image.naturalWidth)ready();else image.onload=ready;
      image.onerror=()=>{image.alt='The response picture could not load.';const retry=document.createElement('button');retry.className='linkbtn';retry.textContent='Reload picture';retry.onclick=()=>{retry.remove();image.src=image.src;};image.parentElement.after(retry);};
      buttons.forEach((b,i)=>b.onclick=()=>respond(b.dataset.entity,i));
      find(el,'#skip').onclick=()=>respond(null);
    } else if(s.phase==='demographics'){
      el.innerHTML=page('<form>'+demographics+'<div class="actions"><button class="btn" type="submit">Finish study</button>'+skip('Skip demographics')+'</div></form>');
      const form=find(el,'form');
      const complete=skipped=>{const fields=new FormData(form);
        finish({...Object.fromEntries(DEMOGRAPHIC_FIELDS.map(k=>[k,skipped?null:(fields.get(k)||null)])),skipped});};
      form.onsubmit=e=>{e.preventDefault();complete(false);};find(el,'#skip').onclick=()=>complete(true);
    }
    window.scrollTo(0,0);el.scrollTop=0;
  }
}
function previewBar(){
  const bar=document.createElement('details');bar.id='review';
  bar.innerHTML='<summary>Researcher preview</summary><label>Jump to screen <select id="jump">'+plan.screens.map((s,i)=>'<option value="'+i+'">'+(i+1)+'. '+header(s)+'</option>').join('')+'</select></label> '+button('Go','go','linkbtn')+' <a href="index.html">Setup</a>';
  document.body.append(bar);
  bar.querySelector('#go').onclick=()=>{
    const url=new URL(location.href);url.searchParams.set('start',bar.querySelector('#jump').value);
    url.searchParams.set('seed',seed);url.searchParams.set('condition',plan.cell);location.assign(url);
  };
}
async function start(){
  if(online){
    const {createExplanationLabClient}=await import('../vendor/explanation-lab-client.js');
    lab=await createExplanationLabClient({experimentVersion:version});
    if(lab.study.experimentVersion!==version||lab.study.conditions?.length!==Object.keys(cells).length||
       !lab.study.conditions.every(c=>Object.hasOwn(cells,c))||!Object.hasOwn(cells,lab.launch.condition))
      throw Error('The launch link does not match the adult version-two study.');
    storageKey='causation-v2:'+JSON.stringify([lab.study.key,lab.launch.mode,lab.launch.participant,lab.launch.condition]);
    try {prior=JSON.parse(sessionStorage.getItem(storageKey));}catch{}
  }
  const requested=review&&params.get('seed');
  seed=prior?.seed??(requested!==false&&requested!==null&&/^\d{1,10}$/.test(requested)?Number(requested)>>>0:crypto.getRandomValues(new Uint32Array(1))[0]);
  session=prior?.session||crypto.randomUUID();
  plan=design(seed,online?lab.launch.condition:review?params.get('condition'):null);
  const startAt=prior?.next??(review?Math.max(0,Math.min(plan.screens.length-1,Number.parseInt(params.get('start'),10)||0)):0);
  js=initJsPsych({display_element:root,on_finish:showEnd,on_trial_finish:()=>{if(!declined&&online)checkpoint(active+1);}});
  const participant=online?lab.launch.participant.prolificPid:params.get('PROLIFIC_PID')||params.get('pid');
  js.data.addProperties({study_version:version,session_id:session,participant:participant||session,
    run_mode:review?'researcher':online?lab.launch.mode:'standalone',seed,condition:plan.cell,person_side:plan.side,
    lexical_first_cases:plan.lexicalFirst.join('|'),training_order:plan.training.join('|'),event_order:plan.events.map(e=>e.id+'_'+e.kind).join('|')});
  if(prior?.rows)for(const row of prior.rows)js.data.get().push(row);
  if(review)previewBar();
  if(startAt>=plan.screens.length){showEnd();return;}
  await js.run(plan.screens.slice(startAt).map((s,i)=>({type:StudyScreen,screen:s,index:i+startAt,data:{...s}})));
}
start().catch(error=>{root.innerHTML=page('<h1>Unable to open the study</h1><p>'+esc(error.message)+'</p><p>Reopen your study link or contact the researcher.</p>');console.error(error);});
