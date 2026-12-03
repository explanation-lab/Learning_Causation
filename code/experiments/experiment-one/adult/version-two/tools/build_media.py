"""Edit the team's original PowerPoints in place in memory, then render their slides.
Run with Python, lxml, Pillow, LibreOffice, Poppler and FFmpeg.
"""
import argparse
import copy
import hashlib
import io
import itertools
import os
import posixpath
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path
from lxml import etree as ET
from PIL import Image
from story_scripts import ARTWORK, captions
from original_frames import refs, participant_frame, clear_training_ball

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parents[1] / 'slides'
SLIDES = ROOT / 'assets/slides'
VIDEO = ROOT / 'assets/video'
KINDS = ('indirect', 'omission', 'uninvolved')
NS = {'p':'http://schemas.openxmlformats.org/presentationml/2006/main',
      'a':'http://schemas.openxmlformats.org/drawingml/2006/main',
      'r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
def nodes(el, xpath):
    return el.xpath(xpath, namespaces=NS)

def caption(slide):
    return ' '.join(''.join(nodes(p, './/a:t/text()')).strip()
                    for p in nodes(slide, '//p:sp/p:txBody/a:p')).strip()

def set_caption(slide, text):
    runs = [t for t in nodes(slide,'//p:sp/p:txBody/a:p/a:r/a:t') if t.text]
    if not runs:
        raise ValueError('Missing source caption')
    runs[0].text = text
    for t in runs[1:]:
        t.text = ''

class Deck:
    def __init__(self, file):
        with zipfile.ZipFile(file) as z:
            self.files = {n:z.read(n) for n in z.namelist()}
        self.slides = {}
        self.rels = {}
        self.media = {}
        self.pictures = {}
        self.unit = int(nodes(ET.fromstring(self.files['ppt/presentation.xml']), 'p:sldSz')[0].get('cx'))/1000
        for n, data in self.files.items():
            if n.startswith('ppt/media/'):
                self.media[hashlib.sha1(data).hexdigest()[:8]] = n
            m = re.fullmatch(r'ppt/slides/slide(\d+).xml', n)
            if m:
                i = int(m[1])
                self.slides[i] = ET.fromstring(data)
                self.rels[i] = ET.fromstring(self.files[f'ppt/slides/_rels/slide{i}.xml.rels'])
        for i in sorted(self.slides):
            for pic in nodes(self.slides[i], '//p:pic'):
                digest = self.key(i, pic)
                self.pictures.setdefault(digest, copy.deepcopy(pic))

    def key(self,i,pic):
        rid = nodes(pic,'.//a:blip/@r:embed')[0]
        target = next(r.get('Target') for r in self.rels[i] if r.get('Id') == rid)
        name = posixpath.normpath(posixpath.join('ppt/slides', target))
        return hashlib.sha1(self.files[name]).hexdigest()[:8]

    def place(self,pic,x=None,y=None,w=None,h=None):
        transform = nodes(pic,'p:spPr/a:xfrm')[0]
        off, ext = nodes(transform,'a:off')[0], nodes(transform,'a:ext')[0]
        for element,key,value in [(off,'x',x),(off,'y',y),(ext,'cx',w),(ext,'cy',h)]:
            if value is not None:
                element.set(key,str(round(value*self.unit)))

    def clear_pictures(self,i):
        for pic in nodes(self.slides[i],'//p:pic'):
            pic.getparent().remove(pic)

    def remove_picture(self,i,key):
        pic, = [p for p in nodes(self.slides[i],'//p:pic') if self.key(i,p)==key]
        pic.getparent().remove(pic)

    def add(self,i,key,box,template=None):
        # Reuse the original picture node including its crop. Only its relationship,
        # position and per-slide shape ID need to change.
        pic=copy.deepcopy(self.pictures[template or key])
        self.place(pic,*box)
        name=self.media[key]
        rels=self.rels[i]
        ref=posixpath.relpath(name,'ppt/slides')
        rid=next((r.get('Id') for r in rels if r.get('Target')==ref),None)
        if rid is None:
            rid='rIdArt'+str(len(rels)+1)
            ET.SubElement(rels,rels[0].tag,Id=rid,Target=ref,Type=NS['r']+'/image')
        nodes(pic,'.//a:blip')[0].set('{'+NS['r']+'}embed',rid)
        cn=nodes(pic,'p:nvPicPr/p:cNvPr')[0]
        cn.set('id',str(max(int(s) for s in nodes(self.slides[i],'//p:cNvPr/@id'))+1))
        if template:
            for crop in nodes(pic,'.//a:srcRect'):
                crop.attrib.clear()
            nodes(pic,'p:spPr/a:xfrm')[0].attrib.clear()
        nodes(self.slides[i],'/p:sld/p:cSld/p:spTree')[0].append(pic)
        return pic

    def save(self,path,visible=None):
        path.parent.mkdir(parents=True,exist_ok=True)
        for i,slide in self.slides.items():
            if visible is not None:
                slide.set('show','1' if i in visible else '0')
            self.files[f'ppt/slides/slide{i}.xml']=ET.tostring(slide,encoding='UTF-8',xml_declaration=True)
            self.files[f'ppt/slides/_rels/slide{i}.xml.rels']=ET.tostring(self.rels[i],encoding='UTF-8',xml_declaration=True)
        if visible is not None:
            pres=ET.fromstring(self.files['ppt/presentation.xml'])
            links=ET.fromstring(self.files['ppt/_rels/presentation.xml.rels'])
            targets={r.get('Id'):r.get('Target') for r in links}
            order=nodes(pres,'p:sldIdLst')[0]
            entries={}
            for entry in nodes(order,'p:sldId'):
                target=targets[entry.get('{'+NS['r']+'}id')]
                index=int(re.search(r'slide(\d+)\.xml$',target)[1])
                entries[index]=entry
                order.remove(entry)
            for index in visible:
                order.append(entries[index])
            self.files['ppt/presentation.xml']=ET.tostring(pres,encoding='UTF-8',xml_declaration=True)
        with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
            for name,data in self.files.items():
                z.writestr(name,data)

    def insert_before(self,source,indices):
        """Duplicate a slide as editable, ordered keyframes before the source."""
        pres=ET.fromstring(self.files['ppt/presentation.xml'])
        rels=ET.fromstring(self.files['ppt/_rels/presentation.xml.rels'])
        types=ET.fromstring(self.files['[Content_Types].xml'])
        target=f'slides/slide{source}.xml'
        rel=next(r for r in rels if r.get('Target')==target)
        rid='{'+NS['r']+'}id'
        entry=next(s for s in nodes(pres,'p:sldIdLst/p:sldId') if s.get(rid)==rel.get('Id'))
        override=next(t for t in types if t.get('PartName')=='/ppt/'+target)
        highest=max(int(s.get('id')) for s in nodes(pres,'p:sldIdLst/p:sldId'))
        for offset,i in enumerate(indices,1):
            self.slides[i]=copy.deepcopy(self.slides[source])
            self.rels[i]=copy.deepcopy(self.rels[source])
            name=f'slides/slide{i}.xml'
            link=copy.deepcopy(rel)
            link.set('Id',f'rIdKeyframe{i}')
            link.set('Target',name)
            rels.append(link)
            slide=copy.deepcopy(entry)
            slide.set(rid,link.get('Id'))
            slide.set('id',str(highest+offset))
            entry.addprevious(slide)
            item=copy.deepcopy(override)
            item.set('PartName','/ppt/'+name)
            types.append(item)
        for name,xml in [('ppt/presentation.xml',pres),('ppt/_rels/presentation.xml.rels',rels),('[Content_Types].xml',types)]:
            self.files[name]=ET.tostring(xml,encoding='UTF-8',xml_declaration=True)

def rebecca(d,kind):
    if kind=='training':
        for i in (4,5):
            d.remove_picture(i,'c14163db')
        return
    if kind=='uninvolved':
        # The original close-up introduces Rebecca. All the tabletop shots use
        # the same registered reading pose, including the moment of impact.
        art='ppt/media/rebecca-reading.png'
        d.files[art]=(ROOT/'assets/art/rebecca-reading.png').read_bytes()
        poses={'978da8c7','c620df7f','1687352a'}
        for i,slide in d.slides.items():
            for pic in nodes(slide,'//p:pic'):
                if d.key(i,pic) in poses:
                    rid=nodes(pic,'.//a:blip/@r:embed')[0]
                    rel=next(r for r in d.rels[i] if r.get('Id')==rid)
                    rel.set('Target',posixpath.relpath(art,'ppt/slides'))
                    nodes(pic,'p:nvPicPr/p:cNvPr')[0].set('descr','Rebecca reading an open book')
        return
    # Her original, intact right-looking pose and the existing tabletop stay fixed.
    # The pencil sits against her right hand for the push. In omission its eraser
    # starts beyond her elbow and travels away from her.
    person,pencil,balloon='49e46e56','c14163db','c789343f'
    # The main scene crops the portrait differently from its opening close-up.
    d.pictures[person]=copy.deepcopy(next(pic for pic in nodes(d.slides[3],'//p:pic') if d.key(3,pic)==person))
    if kind=='indirect':
        pencil_x={3:299,4:299,5:320,6:444,7:551,8:551,9:551}
        pencil_y={3:351,4:351,5:350,6:339}
        pieces='dd9c6676'
    else:
        pencil_x={3:419,4:419,5:419,6:435,7:452,8:469,9:492,10:520,11:551,12:551,13:551}
        pencil_y={}
        pieces='228b5e33'
    for i,x in pencil_x.items():
        d.clear_pictures(i)
        popped=i >= (8 if kind=='indirect' else 12)
        if popped:
            box=(708,276,219,177) if kind=='indirect' else (691,206,321,260)
            d.add(i,pieces,box)
        else:
            d.add(i,balloon,(667,232,278,216))
        d.add(i,pencil,(x,pencil_y.get(i,326),211,70))
        d.add(i,person,(137 if kind=='indirect' and i==5 else 131,8,293,379))

def ike(d):
    for i in range(27,39):
        x=[465,465,465,465,481,501,533,580,630,681,735,789][i-27]
        lift=round(20*(789-x)/(789-465))
        for pic in nodes(d.slides[i],'//p:pic'):
            key=d.key(i,pic)
            if key=='81531f9e':
                d.place(pic,x=x,y=227-lift)
            elif key=='f3801714':
                d.place(pic,x=x-35,y=268-lift)
    for i in (13,14,27,28,42,43,44):
        d.remove_picture(i,'81531f9e')

def nina(d):
    for i in range(4,10):
        pic, = nodes(d.slides[i],'//p:pic')
        source=d.media[d.key(i,pic)]
        name=source.rsplit('.',1)[0]+'-without-ball.png'
        if name not in d.files:
            artwork=Image.open(io.BytesIO(d.files[source])).convert('RGB')
            clear_training_ball(artwork,i)
            out=io.BytesIO()
            artwork.save(out,format='PNG')
            d.files[name]=out.getvalue()
        rid=nodes(pic,'.//a:blip/@r:embed')[0]
        rel=next(r for r in d.rels[i] if r.get('Id')==rid)
        rel.set('Target',posixpath.relpath(name,'ppt/slides'))

def durations(lines,end_hold):
    # Retain the team's cadence within a caption, with a hold for reading.
    out=[]
    for line,group in itertools.groupby(lines):
        count=sum(1 for _ in group)
        reading=1+.28*len(line.split())
        out.extend([max(1.8,reading)] if count==1 else [.4]*(count-1)+[max(1.,reading-.4*(count-1))])
    out[-1]=max(out[-1],end_hold)
    return out

def render_archive(path,visible,folder):
    folder.mkdir(parents=True,exist_ok=True)
    subprocess.run([os.getenv('SOFFICE','soffice'),'-env:UserInstallation='+ (folder/'profile').as_uri(),
        '--headless','--convert-to','pdf','--outdir',str(folder),str(path)],check=True,stdout=subprocess.DEVNULL)
    subprocess.run(['pdftoppm','-png','-scale-to-x','1280','-scale-to-y','720',str(folder/(path.stem+'.pdf')),
                    str(folder/'frame')],check=True)
    frames=sorted(folder.glob('frame-*.png'),key=lambda p:int(p.stem.split('-')[-1]))
    if len(frames)!=len(visible):
        raise ValueError(f'{path}: rendered {len(frames)} pages, expected {len(visible)}')
    return dict(zip(visible,frames))

def frame_count(movie):
    log=subprocess.check_output([os.getenv('FFMPEG','ffmpeg'),'-v','error','-nostats','-progress','pipe:1',
        '-i',str(movie),'-map','0:v:0','-c','copy','-f','null','-'],text=True)
    return int(re.findall(r'^frame=(\d+)$',log,re.MULTILINE)[-1])

def apply_script(deck,case,kind):
    sequence=[]
    sources={}
    for line,poses in zip(captions(case,kind),ARTWORK[case][kind],strict=True):
        for source in poses if isinstance(poses,tuple) else (poses,):
            slide=source
            if source in sources:
                slide=max(deck.slides)+1
                deck.insert_before(source,(slide,))
            set_caption(deck.slides[slide],line)
            sequence.append(slide)
            sources[slide]=source
    return sequence,sources

def encode(frames,seconds,output,folder,count):
    entries=[]
    for frame,dt in zip(frames,seconds,strict=True):
        entries.extend([f"file '{frame}'",f'duration {dt:.4f}'])
    entries.append(f"file '{frames[-1]}'")
    concat=folder/'frames.txt'
    concat.write_text('\n'.join(entries))
    subprocess.run([os.getenv('FFMPEG','ffmpeg'),'-y','-loglevel','error','-f','concat','-safe','0','-i',str(concat),
        '-vf','fps=30,format=yuv420p','-c:v','libx264','-threads','2','-preset','veryfast','-crf','20','-frames:v',str(count),'-movflags','+faststart',str(output)],check=True)

def build(case,work,kinds=None):
    for deck_kind in (('combined',) if case in ('falling','cracking') else ('training',*KINDS)):
        if kinds and deck_kind!='combined' and deck_kind not in kinds:
            continue
        if case=='falling':
            file=SOURCE/'falling/Causal Verb Block Study.pptx'
        elif case=='cracking':
            file=SOURCE/'cracking/CrackingV2 (Nov 30).pptx'
        else:
            label='uninvolved agent' if deck_kind=='uninvolved' else deck_kind
            file=next((SOURCE/case/'Dec 1').glob(f'* - {label}.pptx'))
        d=Deck(file)
        old={i:caption(slide) for i,slide in d.slides.items()}
        source_visible=[i for i in sorted(d.slides) if d.slides[i].get('show')!='0']
        if case=='popping': rebecca(d,deck_kind)
        elif case=='cracking': ike(d)
        elif case=='falling': nina(d)
        else:
            from john_story import john
            john(d,deck_kind)
        if case=='falling':
            archive_seq={'training':list(range(1,10)), 'indirect':list(range(10,19)), 'omission':list(range(19,28)), 'uninvolved':list(range(37,46))}
        elif case=='cracking':
            archive_seq={'training':list(range(2,12)), 'indirect':list(range(13,26)), 'omission':list(range(27,41)), 'uninvolved':list(range(42,55))}
        else:
            archive_seq={deck_kind:source_visible}
        scripts={kind:apply_script(d,case,kind) for kind in archive_seq}
        visible=[i for order,_ in scripts.values() for i in order]
        path=SLIDES/(case+'.pptx') if deck_kind=='combined' else SLIDES/case/(deck_kind+'.pptx')
        d.save(path,visible)
        folder=work/case/deck_kind
        frames=render_archive(path,visible,folder)
        for kind,(nums,sources) in scripts.items():
            if kinds and kind not in kinds:
                continue
            original=refs(case,kind,archive_seq[kind],old,ROOT.parent/'version-one/assets/video',durations)
            if case=='breaking' and kind=='training':
                for i in (11,12,13):
                    original[i]=original[7]
            if case=='popping' and kind=='training':
                # Reuse the original view before the pencil entered.
                clean,ref=original[3][0],original[5][0].copy()
                scene=(0,0,ref.width,round(ref.height*.80))
                ref.paste(clean.crop(scene),scene)
                original[5]=(ref,original[5][1])
            movie_frames={i:participant_frame(folder,case,kind,sources[i],frames[i],
                          original[sources[i]],caption(d.slides[i]),i) for i in nums}
            variants=['lexical','periphrastic'] if kind=='training' else [None]
            for first in variants:
                order=nums[:-2]+nums[-2:][::-1] if first=='periphrastic' else nums
                title=case+'_'+kind+('_'+first if first else '')+'.mp4'
                output=VIDEO/title
                seconds=durations([caption(d.slides[i]) for i in order],3 if first else 2.5)
                if case=='breaking' and kind=='training':
                    # Keep John's grip-to-snap motion at its approved keyframe timings.
                    pos=order.index(11)
                    seconds[pos:pos+4]=[.40,.32,.32,1.08]
                count=round(30*sum(seconds))
                encode([movie_frames[i] for i in order],seconds,output,folder,count)
            print(case,kind,flush=True)
    if case=='breaking' and not kinds:
        from john_story import answers
        answers(ROOT)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cases',nargs='*',default=['popping','cracking','falling','breaking'])
    parser.add_argument('--work',type=Path,help='Keep rendered slides for frame inspection.')
    parser.add_argument('--kinds',nargs='+',choices=('training',*KINDS),help='Encode only the specified clips.')
    args=parser.parse_args()
    with tempfile.TemporaryDirectory() as temp:
        for case in args.cases:
            build(case,(args.work or Path(temp)).resolve(),args.kinds)
