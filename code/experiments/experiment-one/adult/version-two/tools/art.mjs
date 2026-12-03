// Scene geometry is shared by the slide decks, movies and response illustrations.
import fs from 'node:fs';
const art = new URL('../assets/art/', import.meta.url);
const heads = Object.fromEntries(['john','ike','nina','rebecca'].map(name =>
  [name, 'data:image/png;base64,' + fs.readFileSync(new URL(name + '.png', art)).toString('base64')]));
const ink = '#493323';
const skin = {breaking:'#f3c797', cracking:'#edb681', falling:'#e5a06a', popping:'#ffcca1'};
const shirt = {breaking:'#526b9b', cracking:'#798563', falling:'#e88c88', popping:'#f39749'};
const names = {breaking:'john',cracking:'ike',falling:'nina',popping:'rebecca'};
const tube=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const path=(d,c,stroke=ink,w=3)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ellipse=(x,y,rx,ry,c,stroke='none',w=3)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
const rect=(x,y,w,h,c,r=0,stroke='none',sw=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
const group=(t,s)=>`<g transform="${t}">${s}</g>`;
export function background(id) {
  const outdoor=id==='breaking';
  let s=rect(0,0,1000,560,outdoor?'#e5f1ef':'#faf2e8');
  if(outdoor){
    s+=path('M0 357 Q180 323 335 343 T690 345 T1000 333 V560 H0Z','#cadac1','none');
    s+=path('M0 397 Q170 382 336 398 T644 394 T1000 381 V560 H0Z','#e0dfbb','none');
  } else {
    s+=rect(0,389,1000,171,'#f2deca')+rect(0,381,1000,9,'#e6d1bb')+rect(0,390,1000,2,'#d9c1ac');
  }
  return s;
}
export function tabletop(){
  return path('M0 368 H1000 V459 H0Z','#edd1a6','#a77f58',2)+rect(0,459,1000,14,'#cd9e6c',0,'#986f4d',2)+rect(54,474,24,86,'#d7ab7e',0,'#986f4d',2)+rect(924,474,24,86,'#d7ab7e',0,'#986f4d',2);
}
function book(){
  return path('M-43 -22 Q-18 -23 0 -11 Q20 -20 44 -15 L39 22 Q17 17 -1 28 Q-20 16 -43 15Z','#a74e44')+
    path('M-39 -24 Q-17 -26 0 -13 Q21 -23 40 -20 L37 16 Q16 14 -1 24 Q-20 11 -39 11Z','#fff1ce')+tube('M0 -12 L-1 22',2,'#957252')+tube('M-31 -12 L-10 -5 M10 -6 L30 -11',2,'#c5a882');
}
function paper(){
  return path('M-45 0 L14 -8 L52 7 L-9 19Z','#fff9ec','#9f8c72',2)+tube('M-22 7 Q-13 1 -6 6 T10 5',3,'#6b9c91')+tube('M3 4 L16 -18',6,'#b15e51');
}
export function person(id, pose, cx, hands, table=false){
  const reading=pose==='read'||pose==='color';
  const kneel=(!table && (pose==='push'||pose==='ready'||pose==='released'||reading));
  const dy=kneel?25:0;
  const shoulder=306+dy;
  const faceX=cx+(reading?-16:0), faceY=258+dy;
  let s='';
  if(!table){
    const foot=449;
    for(const sign of [-1,1]){
      let lx=cx+sign*15;
      let leg=kneel?`M${lx} 382 Q${lx+sign*5} 398 ${lx+sign*8} 410 L${lx+sign*14} 437`:`M${lx} 373 L${lx+sign*6} 434`;
      s+=tube(leg,25,ink)+tube(leg,20,id==='falling'?skin[id]:'#ccaa83')+
          ellipse(lx+(kneel?sign*14:sign*6)+4,foot-8,16,8,id==='breaking'?'#f5f1df':'#9c6351',ink,3);
    }
  }
  s+=path(`M${cx-13} ${shoulder-22} Q${cx-32} ${shoulder-17} ${cx-37} ${shoulder+2} L${cx-34} ${table?368:386} Q${cx} ${table?368:394} ${cx+34} ${table?368:386} L${cx+34} ${shoulder} Q${cx+25} ${shoulder-19} ${cx+11} ${shoulder-22}Z`,shirt[id]);
  s+=rect(cx-10,shoulder-41,20,26,skin[id],8,ink,2.5);
  if(id==='breaking')s+=path(`M${cx-18} ${shoulder-22} l18 15 16 -15 -10 2 -6 7 -9 -9Z`,'#cbdbec',ink,2);
  const headw = id==='popping'?126:119;
  const head = `<image href="${heads[names[id]]}" x="${faceX-headw/2}" y="${faceY-83}" width="${headw}" height="106" preserveAspectRatio="xMidYMax meet"/>`;
  s+=reading?group(`translate(${faceX} ${faceY}) rotate(-10) scale(-1 1) translate(${-faceX} ${-faceY})`,head):head;
  function arm(sign,point){
    let [x,y]=point; const sx=cx+sign*28, sy=shoulder;
    const elbowX=(sx+x)/2 + (x<sx?-8:0), elbowY=Math.min(Math.max(sy+25,y-4),sy+75);
    const d=`M${sx} ${sy} Q${elbowX} ${elbowY+8} ${x} ${y}`;
    return tube(d,22,ink)+tube(d,16,shirt[id])+ellipse(x,y,10,8,skin[id],ink,2.6)+
      tube(`M${x+2} ${y+2} l4 2`,1.6,'#ab784f');
  }
  s+=arm(-1,hands[0])+arm(1,hands[1]);
  if(reading){
    const x=hands[0][0]+20,y=hands[0][1]-4;
    s+=group(`translate(${x} ${y})`,pose==='read'?book():paper());
    s+=ellipse(hands[0][0]-3,hands[0][1]+1,8,6,skin[id],ink,2);
  }
  return s;
}
export function portrait(id){
  return group('translate(0 -270)',person(id,'portrait',0,[[-27,359],[31,359]],true));
}
const shadow=(x,y,w)=>ellipse(x,y,w,5,'#755f4930');
export function mover(id,x,y,rotation=0){
  let s='';
  if(id==='breaking'){
    s=path('M-66 -64 H-8 V-33 H4 V-88 H32 Q38 -88 40 -80 L53 -52 L66 -47 Q70 -46 70 -40 V-20 H-67Z','#418b90')+
      path('M10 -80 H29 L43 -54 H10Z','#c6e6e9')+rect(-67,-67,62,7,'#76acac',2,ink,2.5)+rect(62,-37,12,10,'#e6c484',2,ink,2)+rect(-65,-25,135,7,'#586169',2,ink,2);
    for(const k of [-41,42])s+=ellipse(k,-17,17,17,'#484a4a',ink)+ellipse(k,-17,8,8,'#e8deca',ink,2)+group(`rotate(${rotation} ${k} -17)`,tube(`M${k} -23 v4`,2,'#807666'));
  } else if(id==='falling'){
    s=ellipse(0,-24,24,24,'#c85f52',ink,3)+group(`rotate(${rotation} 0 -24)`,path('M-14 -37 Q-4 -49 8 -41 Q0 -35 -9 -32Z','#df9080','none'));
  } else if(id==='cracking'){
    s=group('rotate(25)', rect(-60,-4,119,9,'#cb8a4d',4,ink,2.5)+rect(-40,-15,80,30,'#ddaa6c',10,ink,3)+tube(`M-29 ${-8*Math.cos(rotation*Math.PI/180)} H20`,3,'#eac79a'));
  } else {
    s=group('rotate(25)',path('M-60 -5 H40 L59 0 40 5 H-60Z','#f2b543')+rect(-61,-5,13,10,'#db8376',2,ink,2)+rect(-48,-5,6,10,'#d5c7af',0,ink,1.6)+path('M40 -5 L59 0 40 5Z','#ebc692',ink,1.6)+path('M52 -2 L59 0 52 2Z',ink,ink,1)+tube(`M-40 ${2.7*Math.sin(rotation*Math.PI/180)} H38`,1.7,'#ce8e31'));
  }
  return group(`translate(${x} ${y})`,s);
}
function limb(d){return tube(d,12,ink)+tube(d,7,'#9d6c43');}
export function log(){return path('M781 437 Q803 410 837 420 L930 435 Q943 439 940 453 Q937 467 919 469 L797 465 Q777 463 781 437Z','#aa8058')+ellipse(800,448,20,18,'#d0a572',ink,3)+ellipse(799,449,11,9,'none','#aa8058',2)+tube('M837 435 L903 447 M831 449 L879 456',3,'#8d6545');}
export function target(id,x,y,state=0,angle=0,training=false){
  let s='';
  if(id==='breaking'){
    if(training){
      const left=limb('M-66 -3 Q-47 -1 -9 1 L0 0')+limb('M-41 -2 l-20 -16');
      const right=limb('M0 0 Q31 1 67 -8');
      s=state===1?group('translate(-14 6) rotate(-15)',left)+group('translate(14 6) rotate(18)',right):state===-1?group('rotate(-9)',left)+group('rotate(9)',right):left+right;
    } else {
      const tip=limb('M0 0 L-58 -69')+limb('M-31 -36 L-58 -44');
      s=limb('M42 46 L0 0')+(state===0?tip:group(state===1?'rotate(-30)':'translate(-5 86) rotate(132)',tip));
    }
  } else if(id==='cracking'){
    s=path('M0 -41 C-15 -43 -30 -14 -26 0 C-23 21 22 23 26 0 C30 -15 14 -40 0 -41Z','#f5dbad')+ellipse(-10,-18,5,8,'#fff0d6');
    if(state)s+=path('M-25 -3 l9 -6 6 9 9 -11 6 10 10 -9 10 6','none',ink,3.4);
  } else if(id==='falling'){
    const colors=['#b9814e','#83a5b6','#e3978a','#f3d8ac'];
    for(let i=0;i<4;i++){const dx=state===2?[5,60,111,158][i]:0,dy=state===2?0:-i*44;
      s+=group(`translate(${dx} ${dy}) rotate(${state===2?[0,4,-8,3][i]:0})`,rect(-22,-44,44,44,colors[i],3,ink,3)+tube('M-16 -37 h26',2,'#fff5df91'));}
    if(state===1)s=group('translate(22 0) rotate(22) translate(-22 0)',s);
  } else {
    if(!state)s=path('M0 -92 C-33 -97 -53 -71 -48 -43 C-45 -17 -22 -1 -1 0 C27 2 49 -28 48 -53 C48 -76 28 -94 0 -92Z','#6aaed6')+path('M0 -1 l-9 9 15 1Z','#629dc0')+path('M-29 -68 Q-22 -86 -10 -84 Q-8 -77 -23 -67Z','#cde9ed','none');
    else s=path('M-43 -6 Q-32 -15 -21 -12 l-3 6 8 -2 -2 7 Q-28 -2 -43 0Z','#6aaed6')+path('M6 -6 l7 -7 4 5 10 -2 9 9 Q17 0 6 -6Z','#6aaed6')+path('M-6 -1 l4 -6 6 8Z','#629dc0');
  }
  return group(`translate(${x} ${y}) rotate(${angle})`,s);
}
export {group,rect,shadow};
