import {cases} from './stories.js';
import {version,cells,design} from './design.js';
import {consent,demographics,DEMOGRAPHIC_FIELDS} from './forms.js';
import {openReviewer,reviewParams} from './reviewer.js';
const root=document.querySelector('#study');
const progress=document.createElement('div');
progress.id='study-progress';
progress.hidden=true;
progress.innerHTML='<label for="overall-progress">Study progress</label><progress id="overall-progress" value="0" max="1"></progress><span aria-hidden="true"></span>';
root.before(progress);
document.body.classList.add('study-layout');
const params=reviewParams();
const review=!params.has('study')&&(document.body.hasAttribute('data-reviewer')||params.get('researcher')==='1');
const reviewBlock=review && params.get('block')==='popping';
const online=!!params.get('study')&&!review;
const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const page=html=>'<div class="page">'+html+'</div>';
const button=(label,id,style='btn')=>`<button type="button" class="${style}" id="${id}">${label}</button>`;
const skip=label=>button(label,'skip','linkbtn');
const find=(el,sel)=>el.querySelector(sel);
let lab, js, plan, seed, active=0, session, storageKey, prior, declined=false;
function showProgress(completed){
  const total=plan.screens.length-(plan.screens.at(-1).phase==='debrief'?1:0);
  const bar=progress.querySelector('progress');
  bar.max=total;bar.value=completed??total;
  progress.querySelector('span').textContent=Math.round(100*bar.position)+'%';
  progress.hidden=false;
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
  if(declined){progress.hidden=true;root.innerHTML=page('<h1>Thank you</h1><p>You may now close this window.</p>');return;}
  showProgress();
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
    showProgress(index);
    let finished=false,timer,localMovie;const t0=performance.now();
    this.leave=()=>{
      finished=true;clearTimeout(timer);el.querySelector('video')?.pause();
      if(localMovie)URL.revokeObjectURL(localMovie);
    };
    const finish=(data={})=>{
      if(finished)return;finished=true;clearTimeout(timer);
      el.querySelector('video')?.pause();
      this.engine.finishTrial({screen_position:index+1,rt:Math.round(performance.now()-t0),...data});
    };
    if(s.phase==='consent'){
      el.innerHTML='<div class="consent-page"><div class="consent-card">'+consent+'</div><div class="actions">'+button('I agree','agree')+button('I do not agree','decline','btn secondary')+'</div></div>';
      find(el,'#agree').onclick=()=>finish({consent:true});
      find(el,'#decline').onclick=()=>{declined=true;this.engine.abortExperiment('');};
    } else if(s.phase==='instructions'){
      el.innerHTML=page('<h1>Picture stories</h1><p>You will meet four characters. For each character, watch one example and read the sentences on screen. Then watch three more stories about that character.</p><p>After each of those three stories, answer two questions. For each question, choose the person or the object you think it asks about.</p><p>You can skip any story or question.</p><div class="actions">'+button('Start','next')+'</div>');
      find(el,'#next').onclick=()=>{if(!review){try{document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}}finish();};
    } else if(s.phase==='story_intro'){
      el.innerHTML='<section class="story-intro"><p>Next, you’ll watch three short stories. After each story, you’ll answer two questions.</p>'+button('Start story','start-story')+'</section>';
      find(el,'#start-story').onclick=()=>finish();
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
      function play(){video.play().catch(error=>{if(error.name!=='AbortError'&&!video.error&&!finished)retry('',false);});}
      video.onerror=()=>retry('The story could not load.',true);
      const src='assets/video/'+s.media;
      async function load(){
        if(review && location.protocol!=='file:'){
          // Local preview servers often omit byte ranges. A short clip in memory
          // stays seekable for the reviewer's slider and saved timestamps.
          try{
            const response=await fetch(src);
            if(!response.ok)throw Error(response.statusText);
            const blob=await response.blob();
            if(finished)return;
            localMovie=URL.createObjectURL(blob);
          }catch{ /* The player's reload control also works with the direct URL. */ }
        }
        if(finished)return;
        video.src=localMovie||src;play();
      }
      load();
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
async function start(){
  if(online){
    const {createExplanationLabClient}=await import('../vendor/explanation-lab-client.js');
    lab=await createExplanationLabClient({experimentVersion:version});
    if(lab.study.experimentVersion!==version||lab.study.conditions?.length!==Object.keys(cells).length||
       !lab.study.conditions.every(c=>Object.hasOwn(cells,c))||!Object.hasOwn(cells,lab.launch.condition))
      throw Error('The launch link does not match the adult version-two study.');
    storageKey=version+':'+JSON.stringify([lab.study.key,lab.launch.mode,lab.launch.participant,lab.launch.condition]);
    try {prior=JSON.parse(sessionStorage.getItem(storageKey));}catch{}
  }
  const requested=review&&params.get('seed');
  seed=prior?.seed??(requested!==false&&requested!==null&&/^\d{1,10}$/.test(requested)?Number(requested)>>>0:crypto.getRandomValues(new Uint32Array(1))[0]);
  session=prior?.session||crypto.randomUUID();
  plan=design(seed,online?lab.launch.condition:review?params.get('condition'):null);
  if(reviewBlock){
    plan.screens=plan.screens.filter(s=>!s.scenario||s.scenario==='popping');
  }
  const startAt=prior?.next??(review?Math.max(0,Math.min(plan.screens.length-1,Number.parseInt(params.get('start'),10)||0)):0);
  js=initJsPsych({display_element:root,on_finish:showEnd,on_trial_finish:()=>{if(!declined&&online)checkpoint(active+1);}});
  const participant=online?lab.launch.participant.prolificPid:params.get('PROLIFIC_PID')||params.get('pid');
  js.data.addProperties({study_version:version,session_id:session,participant:participant||session,
    run_mode:review?'researcher':online?lab.launch.mode:'standalone',seed,condition:plan.cell,person_side:plan.side,
    lexical_first_cases:plan.lexicalFirst.join('|'),training_order:plan.training.join('|'),event_order:plan.events.map(e=>e.id+'_'+e.kind).join('|')});
  if(prior?.rows)for(const row of prior.rows)js.data.get().push(row);
  if(review){
    let current;
    openReviewer({seed,begin:plan.cell,makePlan:cell=>{
      plan=design(seed,cell);
      if(reviewBlock)plan.screens=plan.screens.filter(s=>!s.scenario||s.scenario==='popping');
      plan.screens.push({phase:'debrief'});
      return plan;
    },show:(s,index,next,end)=>{
      current?.leave();
      current=null;
      if(s.phase==='debrief'){showEnd();return null;}
      declined=false;
      current=new StudyScreen({finishTrial:data=>{
        js.data.get().push({run_mode:'researcher',study_version:version,session_id:session,seed,condition:plan.cell,...s,...data});
        next();
      },abortExperiment:end});
      current.trial(root,{screen:s,index});
      return root.querySelector('video');
    }});
    return;
  }
  if(startAt>=plan.screens.length){showEnd();return;}
  await js.run(plan.screens.slice(startAt).map((s,i)=>({type:StudyScreen,screen:s,index:i+startAt,data:{...s}})));
}
start().catch(error=>{root.innerHTML=page('<h1>Unable to open the study</h1><p>'+esc(error.message)+'</p><p>Reopen your study link or contact the researcher.</p>');console.error(error);});
