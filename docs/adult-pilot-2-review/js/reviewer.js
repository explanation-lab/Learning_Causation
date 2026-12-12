(() => {
  'use strict';
  const {language, cases, upper, cells} = globalThis.CausationPilot;

  function reviewParams(){
    return new URLSearchParams(location.protocol==='file:' && location.hash ? location.hash.slice(1) : location.search);
  }

  function group(screen){
    return screen.scenario || (['consent','instructions'].includes(screen.phase)?'start':'end');
  }
  function label(s){
    if(s.phase==='story_intro')return 'Start story · after training';
    if(s.phase==='training')return 'Training · '+(s.first_causative==='lexical'?'lexical':language==='novel'?'two-verb form':'caused to')+' first';
    if(s.phase==='test_story')return upper(s.event_type.replaceAll('_',' '))+' · story';
    if(s.phase==='test_question')return upper(s.event_type.replaceAll('_',' '))+' · '+s.prompt_text;
    return upper(s.phase);
  }
  const clock=value=>Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0');

  function openReviewer({seed,makePlan,show,begin}){
    const panel=document.createElement('aside');
    panel.id='review-panel';
    panel.setAttribute('aria-label','Reviewer navigation');
    panel.innerHTML=`<header><strong>Adult Pilot 2 reviewer · ${language==='novel'?'Novel':'English'} verbs</strong>
      <div id="review-playback" hidden><button type="button" id="review-play">Pause</button><input id="review-time" type="range" min="0" max="1" step=".04" value="0" aria-label="Movie position"><output id="review-clock" for="review-time">0:00</output></div>
      <div class="review-view-controls"><button id="review-fs" type="button">Full screen</button><button id="review-toggle" type="button" aria-expanded="true" aria-controls="review-tools review-playback">Hide controls</button></div></header>
    <div id="review-tools">
      <label>Case<select id="review-case"></select></label>
      <label>Version<select id="review-version"></select></label>
      <label>Screen<select id="review-screen"></select></label>
      <div class="review-actions"><button type="button" id="previous">Previous</button><button type="button" id="replay">Replay</button><button type="button" id="forward">Next</button></div>
    </div>`;
    document.body.classList.add('reviewing');
    document.body.prepend(panel);
    const get=id=>panel.querySelector('#'+id);
    const area=get('review-case'), version=get('review-version'), screen=get('review-screen');
    const controls=get('review-tools'),toggle=get('review-toggle'),seek=get('review-time'),play=get('review-play');
    const full=get('review-fs');
    full.hidden=!document.fullscreenEnabled;
    full.onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();};
    document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'Exit full screen':'Full screen';});
    toggle.onclick=()=>{
      controls.hidden=!controls.hidden;
      toggle.setAttribute('aria-expanded',String(!controls.hidden));
      toggle.textContent=controls.hidden?'Show controls':'Hide controls';
      document.body.classList.toggle('controls-hidden',controls.hidden);
    };
    for(const [id,cell] of Object.entries(cells)){
      const names=cell.lexicalFirst.map(key=>cases[key].name).join(' and ');
      version.add(new Option(names+' lexical first · person on '+cell.side,id));
    }
    let plan, current, movie, revision=0;
    function assign(cell){
      plan=makePlan(cell);
      const groups=[...new Set(plan.screens.map(group))];
      area.replaceChildren(...groups.map(id=>new Option(cases[id]?cases[id].name+' · '+upper(id):id==='start'?'Introduction':'Finish',id)));
      version.value=plan.cell;
    }
    function save(method,at,paused){
      const url=new URL(location.href),p=reviewParams();
      p.set('condition',plan.cell);p.set('seed',seed);p.set('start',current);
      p.delete('at');p.delete('paused');
      if(at>0)p.set('at',at.toFixed(2));
      if(paused)p.set('paused','1');
      if(url.protocol==='file:')url.hash=p.toString();else url.search=p.toString();
      if(url.href!==location.href)history[method](null,'',url);
    }
    function updateClock(){
      const ready=movie && Number.isFinite(movie.duration);
      seek.disabled=play.disabled=!ready;
      seek.max=ready?movie.duration:1;seek.value=ready?movie.currentTime:0;
      get('review-clock').textContent=ready?clock(movie.currentTime)+' / '+clock(movie.duration):'0:00';
      play.textContent=movie?.paused?'Play':'Pause';
    }
    function go(index,method='pushState',at=0,paused=false){
      const ticket=++revision;
      current=Math.max(0,Math.min(plan.screens.length-1,index));
      const s=plan.screens[current];
      area.value=group(s);
      screen.replaceChildren(...plan.screens.flatMap((item,i)=>group(item)===area.value?[new Option(label(item),i)]:[]));
      screen.value=current;
      get('previous').disabled=current===0;
      get('forward').disabled=current===plan.screens.length-1;
      get('review-playback').hidden=!s.media;
      if(method)save(method,at,paused);
      movie=show(s,current,()=>{if(ticket===revision)go(current+1);});
      if(movie){
        const video=movie;
        const restore=()=>{
          if(ticket!==revision)return;
          if(Number.isFinite(at)&&at>0)video.currentTime=Math.min(at,Math.max(0,video.duration-.04));
          if(paused)video.pause();
        };
        if(video.readyState>=1)restore();else video.addEventListener('loadedmetadata',restore,{once:true});
        for(const event of ['loadedmetadata','timeupdate','play','pause','seeked'])video.addEventListener(event,()=>{if(ticket===revision)updateClock();});
      }
      updateClock();
    }
    area.onchange=()=>go(plan.screens.findIndex(s=>group(s)===area.value));
    version.onchange=()=>{
      const before=plan.screens[current];
      assign(version.value);
      const i=plan.screens.findIndex(s=>s.phase===before.phase&&s.scenario===before.scenario&&s.event_type===before.event_type&&s.prompt_type===before.prompt_type);
      go(i);
    };
    screen.onchange=()=>go(Number(screen.value));
    get('previous').onclick=()=>go(current-1);
    get('forward').onclick=()=>go(current+1);
    get('replay').onclick=()=>go(current,'replaceState');
    play.onclick=async()=>{
      const v=movie;if(!v)return;
      if(v.paused)await v.play();else v.pause();
      if(v===movie)save('replaceState',v.currentTime,v.paused);
    };
    seek.oninput=()=>{if(movie){movie.pause();movie.currentTime=Number(seek.value);}};
    seek.onchange=()=>{if(movie)save('replaceState',Number(seek.value),true);};
    function restore(){
      const p=reviewParams();
      assign(p.get('condition')||begin);
      go(parseInt(p.get('start'),10)||0,'replaceState',Number(p.get('at')),p.get('paused')==='1');
    }
    addEventListener('popstate',restore);
    restore();
  }

  Object.assign(globalThis.CausationPilot, {reviewParams, openReviewer});
})();
