"""Replace the fence/ball props while keeping John's original full-body pictures."""
import hashlib
from PIL import Image

def john(d,kind):
    from build_media import ROOT,SOURCE,Deck,nodes,set_caption
    archive=Deck(next((SOURCE/'breaking/Dec 1').glob('*indirect*')))
    plain,lean='47f59595','3ceb6c2f'
    for key in (plain,lean):
        src=archive.media[key]
        name='ppt/media/john-'+key+'.png'
        d.files[name]=archive.files[src]
        d.media[key]=name
        d.pictures[key]=archive.pictures[key]
    props={}
    for f in (ROOT/'assets/art/props').glob('*.png'):
        data=f.read_bytes()
        key=hashlib.sha1(data).hexdigest()[:8]
        name='ppt/media/object-'+f.name
        d.files[name]=data
        d.media[key]=name
        props[f.stem]=key
    def prop(i,key,box):
        pic=d.add(i,props[key],box,template=plain)
        nodes(pic,'p:nvPicPr/p:cNvPr')[0].set('name',key)
        return pic

    if kind=='training':
        d.insert_before(7,(11,12,13))
        poses={11:'bend-1',12:'bend-2',13:'bend-3',7:'bend',8:'snap',9:'snap',10:'snap'}
        for f in (ROOT/'assets/art/john').glob('*.png'):
            data=f.read_bytes()
            key=hashlib.sha1(data).hexdigest()[:8]
            name='ppt/media/john-'+f.name
            d.files[name]=data
            d.media[key]=name
            props[f.stem]=key
        lines={2:'Look at the stick.',3:'The stick is whole.',4:'John holds the stick in his hands.',
               5:'Let’s see what happens.',7:'John bends the stick with his hands.',8:'Look! The stick broke!',
               9:'John broke the stick!',10:'John caused the stick to break!'}
        for i in (11,12,13):
            lines[i]=lines[7]
        for i,text in lines.items():
            d.clear_pictures(i)
            set_caption(d.slides[i],text)
            prop(i,poses.get(i,'grip'),(330,45,568*399/702,399))
        return
    captions={
        'indirect':{2:'Look at the stick.',3:'Look at the toy truck.',4:'Let’s see what happens.',
            5:'John pushes the toy truck toward the stick.',6:'The toy truck rolls toward the stick.',
            10:'The toy truck hits the stick.',11:'The stick breaks!',12:'Look at the stick now.'},
        'omission':{2:'Look at the stick.',3:'Look at the toy truck.',4:'Let’s see what happens.',
            5:'The toy truck rolls toward the stick.',6:'John notices the toy truck rolling toward the stick.',
            9:'He does not stop the toy truck.',15:'The toy truck hits the stick.',16:'The stick breaks!',17:'Look at the stick now.'},
        'uninvolved':{3:'Look at the stick.',4:'Look at the toy truck.',5:'Let’s see what happens.',6:'John is reading a book.',
            7:'He does not notice the toy truck.',8:'The toy truck rolls toward the stick.',11:'The toy truck hits the stick.',
            12:'The stick breaks!',13:'John is still reading.',14:'Look at the stick now.'}
    }[kind]
    truck_x={'indirect':[None,237,237,237,275,333,395,457,536,536,536],
             'omission':[None,272,272,272,293,319,346,374,401,428,455,482,509,536,536,536],
             'uninvolved':[None,336,336,336,336,336,382,435,536,536,536,536]}[kind]
    start=3 if kind=='uninvolved' else 2
    impact={'indirect':10,'omission':15,'uninvolved':11}[kind]
    for i in range(start,max(d.slides)+1):
        d.clear_pictures(i)
        set_caption(d.slides[i],captions[max(n for n in captions if n<=i)])
        # Soles, tires and the log meet at y=458 after allowing for each
        # picture's transparent margins. Keep that baseline throughout the roll.
        if i<=impact:
            prop(i,'braced',(640,305,300,210))
        else:
            # The broken-stick picture includes both the stationary log and a
            # detached piece. Split at the empty row 465 of its 630-pixel canvas.
            log=prop(i,'broken',(640,305,300,155))
            nodes(log,'.//a:srcRect')[0].set('b',str(round(100000*165/630)))
            piece=prop(i,'broken',(620,428,300,55))
            nodes(piece,'.//a:srcRect')[0].set('t',str(round(100000*465/630)))
        x=truck_x[i-start]
        if x is not None:
            prop(i,'truck',(x,346,182,114))
        if kind=='indirect' and i>=5:
            d.add(i,lean,(90+(min(i,6)-5)*15,126,250,333))
        elif kind=='uninvolved':
            d.add(i,'349d4548',(99,54,209,412))
        else:
            d.add(i,plain,(68,46,190,417))

def answers(root):
    """Retain the original John's complete panel, replace only the ball with the truck."""
    truck=Image.open(root/'assets/art/props/truck.png').convert('RGBA')
    truck.thumbnail((260,165))
    for side,letter in [('left','L'),('right','R')]:
        src=Image.open(root.parent/'version-one/assets/img'/f'breaking_test_agent{letter}.jpg').convert('RGB')
        w,h=src.size
        start,end=(w//2,w) if side=='left' else (0,w//2)
        # Locate the red ball and replace just its bounding region with neighboring backdrop.
        pixels=src.load()
        points=[(x,y) for x in range(start,end) for y in range(h//3,h)
                if pixels[x,y][0]>130 and pixels[x,y][0]>pixels[x,y][1]*1.45 and pixels[x,y][1]<165]
        left=min(x for x,y in points)-9; right=max(x for x,y in points)+10
        top=min(y for x,y in points)-9; bottom=max(y for x,y in points)+10
        fill=src.crop((left-2,top,left-1,bottom)).resize((right-left,bottom-top))
        src.paste(fill,(left,top))
        src.paste(truck,((left+right-truck.width)//2,bottom-truck.height),truck)
        src.save(root/'assets/img'/f'breaking_{side}.jpg',quality=95)
