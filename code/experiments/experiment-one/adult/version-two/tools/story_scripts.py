"""Participant-facing captions and their corresponding editable artwork slides."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Story:
    name: str
    pronoun: str
    item: str
    target: str
    verb: str
    present: str
    past: str
    direct_action: str
    activity: str
    continuing_activity: str


STORIES = {
    'breaking': Story('John', 'He', 'toy truck', 'stick', 'break', 'breaks', 'broke',
                      'John bends the stick.', 'John is reading a book.', 'John is still reading.'),
    'cracking': Story('Ike', 'He', 'rolling pin', 'egg', 'crack', 'cracks', 'cracked',
                      'Ike taps the egg on the table.', 'Ike is coloring.', 'Ike is still coloring.'),
    'falling': Story('Nina', 'She', 'ball', 'tower', 'topple', 'topples', 'toppled',
                     'Nina pushes the tower.', 'Nina is coloring.', 'Nina is still coloring.'),
    'popping': Story('Rebecca', 'She', 'pencil', 'balloon', 'pop', 'pops', 'popped',
                     'Rebecca squeezes the balloon.', 'Rebecca is looking to the side.',
                     'Rebecca is still looking to the side.'),
}


def captions(case, kind):
    s = STORIES[case]
    lines = [f'This is {s.name}.', f'Look at the {s.target}.']
    if kind != 'training':
        lines.append(f'Look at the {s.item}.')
    lines.append('Let’s see what happens.')
    if kind == 'training':
        return lines + [s.direct_action, f'Look! The {s.target} {s.past}!',
                        f'{s.name} {s.past} the {s.target}!',
                        f'{s.name} caused the {s.target} to {s.verb}!']

    if kind == 'indirect':
        lines.append(f'{s.name} pushes the {s.item}.')
    elif kind == 'uninvolved':
        lines.append(s.activity)
    lines.append(f'The {s.item} rolls toward the {s.target}.')
    if kind == 'omission':
        lines.extend([f'{s.name} notices the {s.item}.', f'{s.pronoun} does not stop the {s.item}.'])
    lines.extend([f'The {s.item} hits the {s.target}.', f'The {s.target} {s.present}!'])
    if kind == 'uninvolved':
        lines.append(s.continuing_activity)
    return lines + [f'Look at the {s.target} now.']


# One entry per caption. A tuple preserves a sequence of original animation
# poses under one sentence. A repeated slide number holds a picture across a
# caption change and becomes a separate editable slide in the exported deck.
ARTWORK = {
    'breaking': {
        'training': (1, 2, 5, (11, 12, 13, 7), 8, 9, 10),
        'indirect': (1, 2, 3, 4, 5, (6, 7, 8, 9), 10, 11, 12),
        'omission': (1, 2, 3, 4, 5, (6, 7, 8), (9, 10, 11, 12, 13, 14), 15, 16, 17),
        'uninvolved': (1, 3, 4, 5, 6, (8, 9, 10), 11, 12, 13, 14),
    },
    'cracking': {
        'training': (2, 3, (5, 6, 7), 8, 9, 10, 11),
        'indirect': (13, 14, 15, 16, (17, 18), (19, 20, 21, 22), 23, 24, 25),
        'omission': (27, 28, 29, 29, (30, 31), 32, (33, 34, 35, 36, 37), 38, 39, 40),
        'uninvolved': (42, 44, 45, 45, 45, (46, 47, 48, 49, 50), 51, 52, 53, 54),
    },
    'falling': {
        'training': (1, 2, (4, 5), 6, 7, 8, 9),
        'indirect': (10, 11, 12, 13, 14, 15, 16, 17, 18),
        'omission': (19, 20, 21, 22, 23, 23, 24, 25, 26, 27),
        'uninvolved': (37, 38, 39, 40, 41, 42, 43, 44, 45, 45),
    },
    'popping': {
        'training': (1, 2, 5, (6, 7, 8), 9, 10, 11),
        'indirect': (1, 2, 3, 4, 5, 6, 7, 8, 9),
        'omission': (1, 2, 3, 4, 5, (6, 7), (8, 9, 10), 11, 12, 13),
        'uninvolved': (1, 3, 4, 5, 5, 6, 7, 8, 9, 10),
    },
}
