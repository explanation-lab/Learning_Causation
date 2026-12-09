"""Package the same reviewer and assets that run in the study folder."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def package(output):
    files = [
        ROOT / 'reviewer.html',
        ROOT / 'css/study.css',
        ROOT / 'vendor/jspsych-8.2.1.min.js',
        ROOT / 'vendor/jspsych-LICENSE.txt',
        *sorted((ROOT / 'js').glob('*.js')),
        *sorted((ROOT / 'assets/audio').glob('*.m4a')),
        *sorted((ROOT / 'assets/img').glob('*.jpg')),
        *sorted((ROOT / 'assets/video').glob('*.mp4')),
    ]
    with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
        for path in files:
            archive.write(path, Path('Adult pilot reviewer') / path.relative_to(ROOT))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    package(parser.parse_args().output)
