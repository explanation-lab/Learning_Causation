#!/usr/bin/env python3
"""
Builds the adult study's videos from the PowerPoint storyboards (each slide = one still).
Needs: python-pptx, LibreOffice (soffice), pdftoppm, ffmpeg.
Usage: python3 build_media.py <folder with the 10 .pptx files> <output assets/video folder> [workdir]
Edit VERBS / SEQUENCES / TIMING below to change wording, slide choices or pacing, then re-run.
"""
import os, sys, re, glob, shutil, subprocess
from pptx import Presentation

# ---- wording: the falling/block scenario uses this verb (past / base / 3rd person) ----
FALL = dict(past='collapsed', base='collapse', third='collapses')       # e.g. toppled / topple / topples
REPLACE = {   # exact caption -> new caption (novel verbs -> real verbs)
    'block': {
        'Look! The tower daxed!': 'Look! The tower %(past)s!' % FALL,
        'Nina daxed the tower!': 'Nina %(past)s the tower!' % FALL,
        'Nina vlad the tower to dax!': 'Nina caused the tower to %(base)s!' % FALL,
        'The tower falls.': 'The tower %(third)s.' % FALL,
    },
    'cracking': {
        'Look! The egg mepped!': 'Look! The egg cracked!',
        'Ike mepped the egg!': 'Ike cracked the egg!',
        'Ike zibbed the egg to mep!': 'Ike caused the egg to crack!',
    },
}

# ---- which slides make each video (1-based slide numbers in each deck) ----
# training: common slides + ONE final sentence slide (lexical / periphrastic). The intransitive
# slide ("Look! The X broke!") is left out so the two teaching conditions differ only in the final sentence.
SEQUENCES = {
    'falling':  dict(deck='block',    training_common=[1,2,3,4,5,6], lexical=[8],  periphrastic=[9],
                     indirect=range(10,19), omission=range(19,28), uninvolved=range(37,46)),   # 37-45 = coloring; 28-36 = "far away" alternative
    'cracking': dict(deck='cracking', training_common=[2,3,4,5,6,7,8], lexical=[10], periphrastic=[11],
                     indirect=range(13,26), omission=range(27,41), uninvolved=range(42,55)),
    'breaking': dict(deck=None, training_common=[1,2,3,4,5,7], lexical=[9], periphrastic=[10]),
    'popping':  dict(deck=None, training_common=[1,2,3,4,5,6,7,8], lexical=[10], periphrastic=[11]),
}
FILES = {   # deck key -> pptx file name pattern
    'block': 'Causal_Verb_Block_Study', 'cracking': 'CrackingV2_Nov_30',
    'breaking_training': 'breaking_-_training', 'breaking_indirect': 'breaking_-_indirect',
    'breaking_omission': 'breaking_-_omission', 'breaking_uninvolved': 'breaking_-_uninvolved',
    'popping_training': 'Popping_-_training', 'popping_indirect': 'Popping_-_indirect',
    'popping_omission': 'Popping_-_omission', 'popping_uninvolved': 'Popping_-_uninvolved',
}

# ---- pacing (seconds) ----
STEP = 0.4            # slides that repeat the same caption (small movements) are shown this briefly
MIN_SINGLE = 1.8      # a slide with its own caption is shown at least this long
READ_BASE, READ_PER_WORD = 1.0, 0.28   # ...or long enough to read the caption
END_HOLD_TRAINING, END_HOLD_EVENT = 3.0, 2.5   # last slide of each video

def norm(s): return re.sub(r'[^a-z0-9]+', '_', s.lower())

def render(pptx, workdir, replace):
    name = norm(os.path.basename(pptx)[:-5]); out = os.path.join(workdir, name); os.makedirs(out, exist_ok=True)
    p = Presentation(pptx); caps = {}; visible = []
    for i, s in enumerate(p.slides, 1):
        for sh in s.shapes:
            if sh.has_text_frame:
                t = sh.text_frame.text.strip().replace('’', "'")
                for k, v in replace.items():
                    if t == k.replace('’', "'"):
                        paras = sh.text_frame.paragraphs; r = paras[0].runs
                        r[0].text = v
                        for extra in r[1:]: extra.text = ''
        if s._element.get('show') == '0': continue          # hidden slides are not used
        visible.append(i)
        caps[i] = ' '.join(sh.text_frame.text.strip().replace('\n', ' ') for sh in s.shapes if sh.has_text_frame and sh.text_frame.text.strip())
    mod = os.path.join(out, name + '.pptx'); p.save(mod)
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', out, mod], check=True, capture_output=True)
    subprocess.run(['pdftoppm', '-png', '-scale-to-x', '1280', '-scale-to-y', '720', os.path.join(out, name + '.pdf'), os.path.join(out, 'p')], check=True)
    pages = sorted(glob.glob(os.path.join(out, 'p-*.png')))
    assert len(pages) == len(visible), (name, len(pages), len(visible))
    return {n: dict(png=pages[k], cap=caps[n]) for k, n in enumerate(visible)}

def durations(slides, end_hold):
    caps = [s['cap'] for s in slides]; d = [0] * len(slides); i = 0
    while i < len(slides):
        j = i
        while j + 1 < len(slides) and caps[j + 1] == caps[i]: j += 1
        n = j - i + 1; words = len(caps[i].split()); read = READ_BASE + READ_PER_WORD * words
        if n == 1: d[i] = max(MIN_SINGLE, read)
        else:
            for k in range(i, j): d[k] = STEP
            d[j] = max(1.0, read - STEP * (n - 1))
        i = j + 1
    d[-1] = max(d[-1], end_hold); return d

def encode(slides, end_hold, outfile, workdir):
    d = durations(slides, end_hold); lst = os.path.join(workdir, 'list.txt')
    with open(lst, 'w') as f:
        for s, t in zip(slides, d): f.write("file '%s'\nduration %.3f\n" % (s['png'], t))
        f.write("file '%s'\n" % slides[-1]['png'])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', 'fps=30,format=yuv420p',
                    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-movflags', '+faststart', outfile], check=True)
    return sum(d)

def main(src, out, work):
    out = os.path.abspath(out); work = os.path.abspath(work); src = os.path.abspath(src)
    os.makedirs(out, exist_ok=True); os.makedirs(work, exist_ok=True)
    def find(key):
        pat = FILES[key]; m = [f for f in glob.glob(os.path.join(src, '**', '*.pptx'), recursive=True) if pat.lower() in norm(os.path.basename(f)).lower() or pat.lower() in os.path.basename(f).lower().replace(' ', '_')]
        if not m: raise SystemExit('missing deck: ' + key)
        return m[0]
    decks = {}
    for k in FILES: decks[k] = render(find(k), work, REPLACE.get(k, {}))
    log = []
    for sc, cfg in SEQUENCES.items():
        def build(kind, deck, nums, hold):
            slides = [decks[deck][n] for n in nums]
            return encode(slides, hold, os.path.join(out, '%s_%s.mp4' % (sc, kind)), work)
        for kind in ('lexical', 'periphrastic'):
            if cfg['deck']: log.append((sc, 'training_' + kind, build('training_' + kind, cfg['deck'], list(cfg['training_common']) + list(cfg[kind]), END_HOLD_TRAINING)))
        for ev in ('indirect', 'omission', 'uninvolved'):
            if cfg['deck']: log.append((sc, ev, build(ev, cfg['deck'], list(cfg[ev]), END_HOLD_EVENT)))
            else:
                dk = decks[sc + '_' + ev]; nums = sorted(dk.keys()); log.append((sc, ev, build(ev, sc + '_' + ev, nums, END_HOLD_EVENT)))
    # breaking / popping training come from their own training decks
    for sc in ('breaking', 'popping'):
        cfg = SEQUENCES[sc]; dk = decks[sc + '_training']
        for kind in ('lexical', 'periphrastic'):
            slides = [dk[n] for n in list(cfg['training_common']) + list(cfg[kind])]
            log.append((sc, 'training_' + kind, encode(slides, END_HOLD_TRAINING, os.path.join(out, '%s_training_%s.mp4' % (sc, kind)), work)))
    for l in log:
        if l[2]: print('%-9s %-22s %5.1f s' % l)
    print('captions used in training videos:')
    for sc in ('falling', 'cracking', 'breaking', 'popping'):
        cfg = SEQUENCES[sc]; dk = decks[cfg['deck']] if cfg['deck'] else decks[sc + '_training']
        for kind in ('lexical', 'periphrastic'): print(' ', sc, kind, '->', dk[cfg[kind][0]]['cap'])

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '/tmp/build_media_work')
