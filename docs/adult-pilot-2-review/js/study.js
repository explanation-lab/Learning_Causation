(() => {
  'use strict';
  const {language, cases, version, cells, design, consent, demographics, DEMOGRAPHIC_FIELDS, reviewParams, openReviewer} = globalThis.CausationPilot;

  const root=document.querySelector('#study');
  const progress=document.createElement('div');
  progress.id='study-progress';
  progress.hidden=true;
  progress.innerHTML='<label for="overall-progress">Study progress</label><progress id="overall-progress" value="0" max="1"></progress><span aria-hidden="true"></span>';
  root.before(progress);
  document.body.classList.add('study-layout');
  const params=reviewParams();
  const review=document.body.hasAttribute('data-reviewer');
  const reviewBlock=review && params.get('block')==='popping';
  const online=!!params.get('study')&&!review;
  const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const page=html=>'<div class="page">'+html+'</div>';
  const button=(label,id,style='btn')=>`<button type="button" class="${style}" id="${id}">${label}</button>`;
  const find=(el,sel)=>el.querySelector(sel);
  let lab, js, plan, seed, active=0, session, storageKey, prior, declined=false;
  function showProgress(completed){
    const total=plan.screens.length;
    const bar=progress.querySelector('progress');
    bar.max=total;bar.value=completed??total;
    progress.querySelector('span').textContent=Math.round(100*bar.position)+'%';
    progress.hidden=false;
  }
  function download(){
    const url=URL.createObjectURL(new Blob([js.data.get().csv()],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='causation-adult-pilot2-'+language+'-'+session+'.csv';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function checkpoint(next,receipt=null){
    if(!online)return;
    try {sessionStorage.setItem(storageKey,JSON.stringify({version,session,seed,next,rows:js.data.get().values(),receipt}));}catch{}
  }
  function showEnd(){
    if(declined){progress.hidden=true;root.innerHTML=page('<h1>Thank you</h1><p>You may now close this window.</p>');return;}
    showProgress();
    root.innerHTML=page('<h1>Study complete</h1>'+
      '<p id="status" role="status"></p><div class="actions">'+button('Download data (CSV)','download','btn secondary')+'<span id="finish"></span></div>');
    document.querySelector('#download').onclick=download;
    const status=document.querySelector('#status'), action=document.querySelector('#finish');
    if(!online){
      if(!review)status.textContent='Download a copy to save this session.';
      return;
    }
    function saved(receipt){
      status.textContent='Your responses were saved. Receipt: '+receipt.id;
      if(receipt.redirectUrl&&lab.launch.mode==='production'){
        const a=document.createElement('a');a.className='button';a.href=receipt.redirectUrl;a.textContent='Finish';action.replaceChildren(a);
        window.location.assign(receipt.redirectUrl);
      }
    }
    async function save(){
      action.replaceChildren();status.textContent='Saving your responses…';
      try{
        const trials=js.data.get().values().map(row=>({
          ...row,trial_type:row.phase,
          trial_role:row.phase==='demographics'?'demographic':row.phase==='test_question'?'response':'procedure',
          ...(row.phase==='test_question'?{item_id:[row.scenario,row.event_type,row.prompt_type].join('_'),measure:row.prompt_type}:{}),
        }));
        const result=await lab.submit(trials,{showRetryScreen:false,metadata:{experimentVersion:version},durationMs:js.getTotalTime()});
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
      let finished=false,localMovie,media;const t0=performance.now();
      this.leave=()=>{
        finished=true;media?.pause();
        if(localMovie){URL.revokeObjectURL(localMovie);localMovie=null;}
      };
      const finish=(data={})=>{
        if(finished)return;
        this.leave();
        this.engine.finishTrial({screen_position:index+1,rt:Math.round(performance.now()-t0),...data});
      };
      function mediaURL(path){
        const variantPath=language==='novel'?path.replace(/^assets\/(audio|video)\//,'assets/$1/novel/'):path;
        const url=new URL(variantPath,document.baseURI);
        if(url.protocol!=='file:')url.searchParams.set('v',version);
        return url;
      }
      function playback(player,status,label){
        media=player;
        function offerPlay(reload){
          if(finished)return;
          status.hidden=false;
          status.innerHTML=button((reload?'Reload ':'Play ')+label,'play','btn secondary');
          find(status,'button').onclick=()=>{if(reload)player.load();play();};
        }
        function play(){
          player.play().catch(error=>{
            if(error.name!=='AbortError'&&!player.error)offerPlay(false);
          });
        }
        player.onerror=()=>offerPlay(true);
        player.onplaying=()=>{status.hidden=true;status.replaceChildren();};
        return play;
      }
      function narrate(name,onEnd){
        if(finished)return;
        const audio=document.createElement('audio'),status=document.createElement('div');
        status.className='media-message';status.setAttribute('role','status');status.hidden=true;
        el.querySelector('section').append(audio,status);
        const play=playback(audio,status,'narration');
        if(onEnd)audio.onended=()=>{if(!finished)onEnd();};
        audio.src=mediaURL('assets/audio/'+name+'.m4a');play();
      }
      if(s.phase==='consent'){
        el.innerHTML='<div class="consent-page"><div class="consent-card">'+consent+'</div><div class="actions">'+button('I agree','agree')+button('I do not agree','decline','btn secondary')+'</div></div>';
        find(el,'#agree').onclick=()=>finish({consent:true});
        find(el,'#decline').onclick=()=>{declined=true;this.engine.abortExperiment('');};
      } else if(s.phase==='instructions'){
        el.innerHTML='<section class="page instructions"><h1>Instructions</h1>'+
          '<p>You’ll meet four different characters and watch several examples of what they do.</p>'+
          '<p>After each scene, you’ll be asked about what you watched.</p>'+
          '<p>When you’re ready to begin, click Start.</p>'+
          '<div class="actions">'+button('Start','next')+'</div></section>';
        find(el,'#next').onclick=()=>{if(!review){try{document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}}finish();};
        narrate('instructions');
      } else if(s.phase==='story_intro'){
        el.innerHTML='<section class="story-intro"><p>Next, you’ll watch four stories.</p>'+button('Start story','start-story')+'</section>';
        find(el,'#start-story').onclick=()=>finish();
        narrate('story-intro');
      } else if(s.media){
        el.innerHTML='<section class="stage" aria-label="'+(s.phase==='training'?'Example':'Story')+'"><div class="frame movie"><video playsinline preload="auto" aria-label="Narrated picture story"></video></div><div class="media-message" role="status" hidden></div></section>';
        const video=find(el,'video'),msg=find(el,'.media-message');
        if(!review){
          video.disablePictureInPicture=true;
          video.oncontextmenu=e=>e.preventDefault();
        }
        video.onended=()=>finish({skipped:false,played_seconds:Number(video.currentTime.toFixed(3)),media_duration:video.duration});
        const play=playback(video,msg,'story');
        const src=mediaURL('assets/video/'+s.media);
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
        const counterfactual=s.prompt_type==='counterfactual';
        if(counterfactual){
          el.innerHTML='<section class="stage outcome-question" aria-labelledby="outcome-prompt">'+
            '<div class="frame outcome-still"><img alt="Final scene from '+esc(c.name)+'’s story" src="assets/img/'+s.final_image+'"></div>'+
            '<h1 id="outcome-prompt">'+esc(s.prompt_text)+'</h1><div class="outcome-answers">'+
            '<button type="button" class="ans" disabled>Yes</button><button type="button" class="ans" disabled>No</button></div></section>';
        }else{
          const options=plan.side==='left'?['person','object']:['object','person'];
          const plate=s.scenario+'_'+plan.side;
          const src='assets/img/'+plate+'.jpg';
          const cards=options.map(entity=>{
            const label=entity==='person'?c.name:'The '+c.item;
            return '<button type="button" class="ans picture-choice" data-entity="'+entity+'" aria-label="'+esc(label)+'" disabled>'+
              '<span class="choice-art"><img src="'+src+'" alt="" draggable="false"></span></button>';
          });
          el.innerHTML='<section class="stage" aria-label="'+esc(s.prompt_text)+'"><div class="picture-answers" data-plate="'+plate+'">'+cards.join('')+'</div></section>';
        }
        const buttons=[...el.querySelectorAll('.ans')], pictures=[...el.querySelectorAll('img')];
        let start, started=false;
        const enable=()=>{
          start=performance.now();
          buttons.forEach(b=>b.disabled=false);
        };
        function picturesReady(){
          if(finished || started || !pictures.every(img=>img.complete && img.naturalWidth))return;
          started=true;
          if(counterfactual)enable();
          else narrate(s.scenario+'-'+s.prompt_type,enable);
        }
        function pictureError(){
          if(finished || el.querySelector('.reload-picture'))return;
          const retry=document.createElement('button');
          retry.type='button';retry.className='linkbtn reload-picture';retry.textContent='Reload picture';
          retry.onclick=()=>{
            retry.remove();
            for(const img of pictures)if(!img.naturalWidth)img.src=img.src;
          };
          el.querySelector('section').append(retry);
        }
        for(const img of pictures){
          img.onload=picturesReady;img.onerror=pictureError;
          if(img.complete && !img.naturalWidth)pictureError();
        }
        picturesReady();
        buttons.forEach((b,i)=>b.onclick=()=>finish({
          skipped:false,response_label:b.getAttribute('aria-label')||b.textContent,
          ...(counterfactual?{response_yes_no:b.textContent.toLowerCase()}:{response_entity:b.dataset.entity}),
          response_side:['left','right'][i],rt:Math.round(performance.now()-start)
        }));
      } else if(s.phase==='demographics'){
        el.innerHTML=page('<form>'+demographics+'<div class="actions"><button class="btn" type="submit">Finish study</button></div></form>');
        const form=find(el,'form');
        form.onsubmit=e=>{
          e.preventDefault();
          const fields=new FormData(form);
          finish({...Object.fromEntries(DEMOGRAPHIC_FIELDS.map(k=>[k,fields.get(k)||null])),skipped:false});
        };
      }
      window.scrollTo(0,0);el.scrollTop=0;
    }
  }
  async function start(){
    if(document.body.hasAttribute('data-console-required')&&!online)
      throw Error('Please use the participant link provided for this study.');
    if(online){
      const {createExplanationLabClient}=await import('../vendor/explanation-lab-client.js');
      lab=await createExplanationLabClient({experimentVersion:version});
      if(lab.study.experimentVersion!==version||lab.study.conditions?.length!==Object.keys(cells).length||
         !lab.study.conditions.every(c=>Object.hasOwn(cells,c))||!Object.hasOwn(cells,lab.launch.condition))
        throw Error('The launch link does not match the adult Pilot 2 study.');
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
    js.data.addProperties({study_version:version,verb_language:language,session_id:session,participant:participant||session,
      run_mode:review?'researcher':online?lab.launch.mode:'standalone',seed,condition:plan.cell,person_side:plan.side,
      lexical_first_cases:plan.lexicalFirst.join('|'),training_order:plan.training.join('|'),event_order:plan.events.map(e=>e.id+'_'+e.kind).join('|')});
    if(prior?.rows)for(const row of prior.rows)js.data.get().push(row);
    if(review){
      let current;
      openReviewer({seed,begin:plan.cell,makePlan:cell=>{
        plan=design(seed,cell);
        if(reviewBlock)plan.screens=plan.screens.filter(s=>!s.scenario||s.scenario==='popping');
        return plan;
      },show:(s,index,next)=>{
        current?.leave();
        declined=false;
        current=new StudyScreen({finishTrial:data=>{
          js.data.get().push({run_mode:'researcher',study_version:version,verb_language:language,session_id:session,seed,condition:plan.cell,...s,...data});
          if(index===plan.screens.length-1)showEnd();else next();
        },abortExperiment:showEnd});
        current.trial(root,{screen:s,index});
        return root.querySelector('video');
      }});
      return;
    }
    if(startAt>=plan.screens.length){showEnd();return;}
    await js.run(plan.screens.slice(startAt).map((s,i)=>({type:StudyScreen,screen:s,index:i+startAt,data:{...s}})));
  }
  start().catch(error=>{root.innerHTML=page('<h1>Unable to open the study</h1><p>'+esc(error.message)+'</p><p>Reopen your study link or contact the researcher.</p>');console.error(error);});
})();
