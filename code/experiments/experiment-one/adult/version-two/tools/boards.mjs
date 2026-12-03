import {cases, sentences} from '../js/stories.js';
import {background,tabletop,person,portrait,mover,target,log,shadow,group} from './art.mjs';
const positions = {
  breaking:{end:689, y:449, tx:761, ty:407},
  cracking:{end:688, y:392, tx:762, ty:422},
  falling:{end:715, y:449, tx:760, ty:449},
  popping:{end:665, y:387, tx:760, ty:447}
};
export const keyframes = (id, variant) => {
  const c=cases[id], t=sentences(c), f=(state,caption,seconds)=>({state,caption,seconds});
  if(variant.startsWith('training')){
    const first=variant.split('_')[1], second=first==='lexical'?'periphrastic':'lexical';
    return [f('direct-ready','This is '+c.name+'.',1.8), f('direct-touch','',0.55),
      ...(id==='falling'?[f('direct-transition','',0.45)]:[]),
      f('direct-result',t.inchoative,2.55),f('direct-result',t[first],2.85),f('direct-result',t[second],2.85)];
  }
  const move='The '+c.item+' rolls toward the '+c.target+'.';
  const notice=c.name+' notices the '+c.item+' rolling toward the '+c.target+'.';
  const intro=variant==='indirect'?'This is '+c.name+'.':variant==='omission'?notice:c.other;
  const middle=variant==='indirect'?c.action:variant==='omission'?
    (['Nina','Rebecca'].includes(c.name)?'She':'He')+' does not stop the '+c.item+'.':(id==='breaking'?'He keeps reading.':(['falling','popping'].includes(id)?'She':'He')+' keeps coloring.');
  return [f('start',intro,variant==='omission'?3.1:2.25),f('move',middle,2.55),
    f('released',move,1.6), f('approach','',0.36), f('contact','',0.42),
    ...(['breaking','falling'].includes(id)?[f('transition','',0.42)]:[]),
    f('result','Look at the '+c.target+' now.',2.45)];
};
function trainingArt(id,state){
  const table=['cracking','popping'].includes(id), end=state==='direct-result', touching=state!=='direct-ready';
  let cx=500, tx=500, ty=349, hands, phase=end?1:0, angle=0;
  if(id==='breaking') {
    phase=end?1:touching?-1:0;
    hands=end?[[445,365],[555,368]]:touching?[[456,356],[545,354]]:[[456,349],[545,347]];
  } else if(id==='cracking'){
    ty=touching?420:354; tx=545; hands=[[468,359],[535,ty-25]]; angle=touching?12:0;
  } else if(id==='falling'){
    cx=487; tx=590; ty=449; phase=end?2:state==='direct-transition'?1:0;
    hands=[[455,367],[touching?571:535,touching?299:318]];
  } else {
    tx=506; ty=touching?398:395;
    hands=end?[[469,361],[543,361]]:touching?[[468,353],[545,353]]:[[456,346],[556,346]];
  }
  const handsFront=(id==='popping'&&!end)||(id==='cracking')||id==='breaking';
  const art=[['Setting',background(id)]];
  if(table)art.push(['Table',tabletop(id)]);
  art.push(['Character',person(id,'direct',cx,hands,table)]);
  // The table covers the torso below its back edge. The task-relevant hand and
  // the object are in front of that edge during the egg tap and balloon squeeze.
  art.push(['Target',target(id,tx,ty,phase,angle,true)]);
  if(handsFront){
    const color={breaking:'#f3c797',cracking:'#edb681',popping:'#ffcca1'}[id];
    const selected=id==='cracking'?[hands[1]]:hands;
    art.push(['Fingers',selected.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="9" ry="7" fill="${color}" stroke="#493323" stroke-width="2.4"/>`).join('')]);
    if(id==='cracking'&&touching)art.splice(art.length-2,0,['Forearm',`<path d="M528 355 Q531 377 535 395" fill="none" stroke="#493323" stroke-width="20" stroke-linecap="round"/><path d="M528 355 Q531 377 535 395" fill="none" stroke="#798563" stroke-width="15" stroke-linecap="round"/>`]);
  }
  return art.map(([name,draw])=>[name,group('translate(500 340) scale(1.32) translate(-500 -340)',draw)]);
}
export function scene(id,variant,state,fraction) {
  if(variant.startsWith('training'))return trainingArt(id,state);
  const p=positions[id], table=id==='cracking'||id==='popping';
  const distant=variant==='uninvolved', indirect=variant==='indirect', omit=variant==='omission';
  const start=indirect?345:346, pushed=indirect?392:409;
  const stops={start,move:pushed,released:482,approach:p.end-37,contact:p.end,transition:p.end,result:p.end};
  const x=fraction?.x??stops[state];
  const depth=table?16*Math.max(0,(p.end-x)/(p.end-start)):0;
  const objectY=p.y+depth;
  const near=indirect&&['start','move'].includes(state);
  const shift=indirect?Math.min(Math.max(0,x-start),pushed-start)*0.76:0;
  const cx=(distant?188:omit?(id==='breaking'?212:237):272)+shift;
  let hands=[[cx-30,table?351:372],[cx+43,table?353:382]];
  if(distant)hands=id==='breaking'?[[cx-43,337],[cx-6,346]]:[[cx-48,table?359:385],[cx-12,table?357:380]];
  if(near){
    // Touch the back of the truck or the upper surface of the rolling object;
    // release is followed by a growing gap before the impact.
    const back={breaking:[-65,-58],falling:[-17,-39],cracking:[-12,-14],popping:[-14,-9]}[id];
    const release=Math.max(0,(x-pushed)/(482-pushed));
    const grip=[Math.min(x,pushed)+back[0],objectY+back[1]];
    hands[1]=grip.map((v,i)=>v+(hands[1][i]-v)*release);
  }
  let pose=distant?(id==='breaking'?'read':'color'):indirect?(near?'push':'released'):'ready';
  const art=[['Setting',background(id)]];
  if(!table)art.push(['Ground shadows',shadow(cx,450,43)+shadow(p.tx+10,451,39)]);
  // Render the tabletop behind the cropped character and foreground hands.
  if(table)art.push(['Table',tabletop(id)]);
  let body=person(id,pose,cx,hands,table);
  art.push(['Character',body]);
  if(id==='breaking')art.push(['Log',log()]);
  let phase=state==='result'?(id==='falling'||id==='breaking'?2:1):state==='transition'?1:0;
  art.push(['Target',target(id,p.tx,p.ty,phase)],['Moving object',mover(id,x,objectY,(x-start)*1.35)]);
  return art.map(([name,draw])=>[name,group('translate(500 340) scale(1.11) translate(-500 -340)',draw)]);
}
export function response(id,side){
  const px=side==='left'?270:730, ox=1000-px;
  const dy={popping:293,cracking:293,falling:326,breaking:333}[id];
  return [['Character',group(`translate(${px} 289) scale(1.08)`,portrait(id))],
    ['Object',group(`translate(${ox} ${dy}) scale(${id==='falling'?2.45:1.6})`,mover(id,0,0))]];
}
export function movement(id,variant,current,next,ratio){
  if(variant.startsWith('training')||!['start','move','released','approach'].includes(current))return null;
  const p=positions[id], middle=variant==='indirect'?392:409;
  const x={start:variant==='indirect'?345:346,move:middle,released:482,approach:p.end-37,contact:p.end};
  return {x:x[current]+(x[next]-x[current])*ratio};
}
