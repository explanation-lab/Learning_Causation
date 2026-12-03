# Builds the breaking teaching videos (lexical + periphrastic) from breaking_training.mp4 frames.
# Usage: python3 make_breaking.py <frames_dir> <out_dir> [periphrastic caption]
import sys, glob, subprocess, os
from PIL import Image, ImageDraw, ImageFont
frames_dir, out_dir = sys.argv[1], sys.argv[2]
CAPTION = sys.argv[3] if len(sys.argv) > 3 else 'John zorped the fence to glorb!'
INTRANS_START, LEX_START = 161, 190          # frame indexes (30 fps): "Look! The fence glorbed!" / "John glorbed the fence!"
STRIP = (55, 618, 1220, 710); FILL = (254, 252, 253)
FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
fs = sorted(glob.glob(os.path.join(frames_dir, '*.png')))
# calibrate font size so "John glorbed the fence!" is ~467 px wide like the original caption
size = 20
while ImageFont.truetype(FONT, size + 1).getlength('John glorbed the fence!') <= 467: size += 1
font = ImageFont.truetype(FONT, size)
def retext(im, text):
    im = im.copy(); d = ImageDraw.Draw(im)
    d.rectangle([STRIP[0] + 6, STRIP[1] + 6, STRIP[2] - 6, STRIP[3] - 6], fill=FILL)
    cx, cy = (STRIP[0] + STRIP[2]) / 2 - 2, 666.5
    d.text((cx, cy), text, font=font, fill=(0, 0, 0), anchor='mm')
    return im
def build(name, fn):
    tmp = os.path.join(out_dir, 'tmp_' + name); os.makedirs(tmp, exist_ok=True)
    keep = list(range(0, INTRANS_START)) + list(range(LEX_START, len(fs)))
    for n, i in enumerate(keep):
        im = Image.open(fs[i]).convert('RGB')
        if fn and i >= LEX_START: im = fn(im)
        im.save(os.path.join(tmp, '%03d.png' % n))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '30', '-i', os.path.join(tmp, '%03d.png'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(out_dir, 'breaking_training_%s.mp4' % name)], check=True)
    for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
    os.rmdir(tmp)
build('lexical', None)
build('periphrastic', lambda im: retext(im, CAPTION))
print('font size', size)
