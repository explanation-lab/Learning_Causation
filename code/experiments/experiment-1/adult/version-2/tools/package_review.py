"""Package the adult reviewer for a collaborator to open from disk."""
import argparse
import base64
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]

def package(output):
    html = (ROOT / 'index.html').read_text()
    html = html.replace('<link rel="stylesheet" href="css/study.css">',
                        '<style>' + (ROOT / 'css/study.css').read_text() + '</style>')
    # Local module fetches require an HTTP server in several browsers. Embed the
    # same modules behind an import map; MP4s remain seekable, ordinary files.
    imports = {}
    for path in sorted((ROOT / 'js').glob('*.js')):
        source = re.sub(r"from '\./([\w-]+)\.js'", r"from 'pilot/\1'", path.read_text())
        data = base64.b64encode(source.encode()).decode()
        imports['pilot/' + path.stem] = 'data:text/javascript;base64,' + data
    html = html.replace('<script type="module" src="js/study.js"></script>',
                        '<script type="importmap">' + json.dumps({'imports': imports}) +
                        '</script><script type="module">import "pilot/study";</script>')
    with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
        archive.writestr('Adult pilot reviewer/index.html', html)
        for path in [ROOT / 'vendor/jspsych-8.2.1.min.js',
                     *sorted((ROOT / 'assets/img').glob('*.jpg')),
                     *sorted((ROOT / 'assets/video').glob('*.mp4'))]:
            archive.write(path, 'Adult pilot reviewer/' + path.relative_to(ROOT).as_posix())

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    package(parser.parse_args().output)
