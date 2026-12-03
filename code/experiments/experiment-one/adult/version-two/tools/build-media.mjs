// Run from any directory. NODE_PATH may point to a shared installation.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {keyframes, scene, response, movement} from './boards.mjs';
import {cases, kinds, question} from '../js/stories.js';
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const {Presentation,PresentationFile}=await import(pathToFileURL(require.resolve('@oai/artifact-tool')));
const root=fileURLToPath(new URL('../',import.meta.url));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'causation-media-'));
const out=(kind,name)=>path.join(root,'assets',kind,name);
const svg=inner=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="560" viewBox="0 0 1000 560">'+inner+'</svg>');
const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function captionSvg(c){
  return c?`<text x="500" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="#292c2d">${xml(c)}</text>`:'';
}
const pictures=new Map();
async function editableLayer(content){
  const key=createHash('sha256').update(content).digest('hex');
  if(pictures.has(key))return pictures.get(key);
  const raw=await sharp(svg(content)).ensureAlpha().raw().toBuffer();
  let left=1000,top=560,right=0,bottom=0;
  for(let y=0;y<560;y++)for(let x=0;x<1000;x++){
    if(!raw[(y*1000+x)*4+3])continue;
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  if(left>right)throw Error('Empty scene layer');
  const position={left,top,width:right-left+1,height:bottom-top+1};
  const blob=await sharp(raw,{raw:{width:1000,height:560,channels:4}}).extract(position).png().toBuffer();
  const result={blob,position};pictures.set(key,result);return result;
}
async function slide(deck,layers,caption,notes){
  const s=deck.slides.add();s.background.fill='#ffffff';
  for(const [name,art] of layers){
    const {blob,position}=await editableLayer(art);
    s.images.add({name,alt:name,blob:new Uint8Array(blob),contentType:'image/png',position,fit:'contain'});
  }
  if(caption){
    const box=s.shapes.add({name:'Caption',geometry:'textbox',position:{left:12,top:53,width:976,height:64},fill:'none',line:{fill:'none',width:0}});
    box.text=caption;box.text.style={typeface:'Arial',fontSize:30,bold:true,color:'#292c2d',alignment:'center',verticalAlignment:'middle',autoFit:'none',insets:0};
  }
  s.speakerNotes.text=notes;
}
async function render(layers,caption,file){
  await sharp(svg('<rect width="1000" height="560" fill="white"/>'+layers.map(x=>x[1]).join('')+captionSvg(caption))).jpeg({quality:92}).toFile(file);
}
async function movie(id,variant,deck){
  const frames=keyframes(id,variant),entries=[];
  const dir=path.join(temp,id+'_'+variant);await fs.mkdir(dir);
  for(const [i,f] of frames.entries()){
    const layers=scene(id,variant,f.state);
    await slide(deck,layers,f.caption,`${id} / ${variant} / ${f.state}. ${f.seconds} seconds. ${f.caption}`);
    const next=frames[i+1];
    const moving=next && movement(id,variant,f.state,next.state,0);
    const ticks=Math.round(24*f.seconds), n=moving?Math.min(ticks,Math.ceil(10*f.seconds)):1;
    for(let j=0;j<n;j++){
      const name=i+'-'+j+'.jpg',duration=(Math.round((j+1)*ticks/n)-Math.round(j*ticks/n))/24;
      const interp=moving&&movement(id,variant,f.state,next.state,j/n);
      await render(interp?scene(id,variant,f.state,interp):layers,f.caption,path.join(dir,name));
      entries.push("file '"+name+"'","duration "+duration);
    }
  }
  entries.push(entries[entries.length-2]);
  await fs.writeFile(path.join(dir,'frames.txt'),entries.join('\n'));
  execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',path.join(dir,'frames.txt'),'-vf','fps=24','-c:v','libx264','-threads','2','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',out('video',id+'_'+variant+'.mp4')]);
}
try {
  for(const id of (process.argv[2]?[process.argv[2]]:Object.keys(cases))){
    const deck=Presentation.create({slideSize:{width:1000,height:560}});
    for(const variant of ['training_lexical','training_periphrastic',...kinds])await movie(id,variant,deck);
    for(const side of ['left','right']){
      const layers=response(id,side);
      await render(layers,'',out('img',id+'_'+side+'.jpg'));
      for(const form of ['lexical','periphrastic'])
        await slide(deck,layers,question(cases[id],form),'Response screen. Person on the '+side+'. The study displays labeled buttons beneath the corresponding pictures.');
    }
    const book=await PresentationFile.exportPptx(deck);
    await book.save(out('slides',id+'.pptx'));
    await fs.rm(out('slides',id+'.pptx.inspect.ndjson'),{force:true});
    pictures.clear();console.log(id+' complete');
  }
} finally {await fs.rm(temp,{recursive:true,force:true});}
