"""Keep the archived movie's artwork and caption styling on unaffected shots."""
import io
import os
import subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageFont

def clear_training_ball(image,i):
    # The ball is baked into Nina's stills. Copy the neighboring floor at the
    # same height, feathering only the outside of the patch to retain its texture.
    w,h=image.size
    left,right=(.487,.572) if i==4 else (.297,.385)
    x0,x1=round(left*w),round(right*w)
    y0,y1=round(.683*h),round(.822*h)
    offset=round(.094*w)
    patch=image.crop((x0-offset,y0,x1-offset,y1))
    mask=Image.new('L',patch.size)
    inset=max(2,round(.003*w))
    ImageDraw.Draw(mask).rectangle((inset,inset,patch.width-inset,patch.height-inset),fill=255)
    image.paste(patch,(x0,y0),mask.filter(ImageFilter.GaussianBlur(inset/2)))

def still(movie,when):
    data=subprocess.check_output([os.getenv('FFMPEG','ffmpeg'),'-loglevel','error','-ss',str(when),
        '-i',str(movie),'-frames:v','1','-f','image2pipe','-vcodec','png','-'])
    return Image.open(io.BytesIO(data)).convert('RGB')

def english(line):
    for src,dst in [('Nina vlad the tower to dax','Nina caused the tower to collapse'),
        ('Nina daxed the tower','Nina collapsed the tower'),('The tower falls','The tower collapses'),
        ('Ike zibbed the egg to mep','Ike caused the egg to crack'),('Ike mepped the egg','Ike cracked the egg')]:
        line=line.replace(src,dst)
    return ' '.join(line.split())

def refs(case,kind,nums,old,archive,durations):
    if kind=='training':
        sequences=[(f'{case}_training_lexical.mp4',nums[:-3]+[nums[-2]]),
                   (f'{case}_training_periphrastic.mp4',nums[:-3]+[nums[-1]])]
    else:
        sequences=[(f'{case}_{kind}.mp4',nums)]
    frames={}
    for name,seq in sequences:
        t=0
        for i,dt in zip(seq,durations([english(old[i]) for i in seq],3 if kind=='training' else 2.5)):
            if i not in frames:
                frames[i]=(still(archive/name,t+dt/2),english(old[i]))
            t+=dt
    if kind=='training':
        frames[nums[-3]]=frames[nums[-2]]
    return frames

def original_art(case,kind,i):
    if case=='falling': return True
    if case=='cracking': return kind!='omission' or i>=38
    if case=='popping': return kind in ('training','uninvolved') or i<=2
    return i==1 or (kind=='uninvolved' and i==2)

def font_at(size):
    for family in [os.getenv('CAPTION_FONT'),'/System/Library/Fonts/Supplemental/Arial Bold.ttf','LiberationSans-Bold.ttf','DejaVuSans-Bold.ttf']:
        if family:
            try: return ImageFont.truetype(family,size)
            except OSError: pass
    raise RuntimeError('Set CAPTION_FONT to the path of a bold sans-serif font.')

def participant_frame(root,case,kind,i,rendered,reference,new_caption,slide_number):
    ref,old_caption=reference
    w,h=ref.size
    img=ref.copy() if original_art(case,kind,i) else Image.open(rendered).convert('RGB')
    if case=='popping' and kind=='uninvolved' and i>=3:
        # Copy only the seated character from the edited deck. The pencil,
        # balloon and their motion come from the team's archived movie.
        box=(round(.114*w),0,round(.432*w),round(.706*h))
        img.paste(Image.open(rendered).convert('RGB').crop(box),box)
    if case=='falling' and kind=='training' and 4<=i<=9:
        clear_training_ball(img,i)
    if case=='cracking' and i in (13,14,42,43,44):
        # Replace only the small area of tabletop beneath the original pin.
        center=.451 if kind=='indirect' else .380
        box=(round((center-.061)*w),round(.435*h),round((center+.061)*w),round(.551*h))
        img.paste(Image.open(rendered).convert('RGB').crop(box),box)
    samples=[int(w*p) for p in (.085,.12,.88,.915)]
    white=[y for y in range(int(.78*h),h) if sum(min(ref.getpixel((x,y)))>=248 for x in samples)>=3]
    if not white: raise ValueError(f'Cannot locate caption band in {case}/{kind}/{i}')
    # The white banner is inset from the illustrated background.
    top,bottom=white[0],white[-1]+1
    split=top-1
    img.paste(ref.crop((0,split,w,h)),(0,split))
    new_caption=' '.join(new_caption.split())
    if new_caption!=old_caption:
        band=ref.crop((round(w*.045),top+2,round(w*.955),bottom-2)).convert('L')
        box=band.point(lambda v:255 if v<95 else 0).getbbox()
        if box is None: raise ValueError('Reference caption has no text')
        size=round(h*.052)
        font=font_at(size)
        b=font.getbbox(old_caption)
        if box[3]-box[1]<55:
            size=min(43,max(32,round(size*(box[3]-box[1])/(b[3]-b[1]))))
        font=font_at(size)
        while font.getlength(new_caption)>w*.86 and size>25:
            size-=1; font=font_at(size)
        draw=ImageDraw.Draw(img)
        draw.rectangle((round(w*.055),top+1,round(w*.945),bottom-2),fill='white')
        b=font.getbbox(new_caption)
        center=top+(bottom-top)/2
        draw.text(((w-font.getlength(new_caption))/2,center-(b[1]+b[3])/2),new_caption,font=font,fill=(9,9,9))
    dest=root/f'participant-{slide_number}.png'
    img.save(dest)
    return dest
