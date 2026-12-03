# Adult pilot, version two

The [portable reviewer](../../../../../docs/adult-pilot-review.zip) can be shared with a collaborator. Extract the ZIP and open its `index.html` in a browser. The four cases, their movies, and their response pictures are included. The reviewer opens at consent and provides case, version, screen, playback and navigation controls.

To use the checkout, start `python3 -m http.server 8000 --bind 127.0.0.1` in the parent `adult` directory and open [the reviewer](http://127.0.0.1:8000/version-two/). The [standalone participant route](study.html) offers a CSV download. Study Console links with an assignment open the participant procedure directly.

## Procedure

Participants choose “I agree” or “I do not agree”. After instructions, each adult receives four shuffled character blocks. After each training example, adults choose **Start story** to begin three test events about that character in random order. The progress bar shows the proportion of study screens completed across the full session. The examples use English verbs. The first outcome caption is always inchoative, such as “Look! The balloon popped!” Both “Rebecca popped the balloon!” and “Rebecca caused the balloon to pop!” follow. The lexical form appears first in exactly two of the four examples for each adult.

| Case | Person | Moving object | Outcome |
| --- | --- | --- | --- |
| Breaking | John | Toy truck | A dry stick snaps |
| Cracking | Ike | Rolling pin | An egg cracks |
| Falling | Nina | Ball | A block tower topples |
| Popping | Rebecca | Pencil | A balloon pops |

The moving object first appears at test, when its caption names it. Each case has an indirect, omission and uninvolved event. Each indirect story describes a push, a roll and an impact. Each omission story describes the roll, the person noticing and not stopping the object, and the impact. Each uninvolved story names the person’s visible activity before the roll and returns to it after the outcome. Rebecca and John read a book. Ike and Nina color. Each event ends with both question forms in random order. The 24 questions use two buttons. The person stays on the same response side throughout a session. Each video plays to the end, and each story question requires a choice before the study advances. Demographic responses are optional. The lab consent and demographic items were adapted from the [Teleology adult pilot](https://github.com/explanation-lab/teleology/tree/codex/teleology-adult-pilot-40). The consent reflects this procedure and refers to the recruiting listing for compensation.

## Slide and movie sources

The [PowerPoint files](assets/slides) are edited copies of the team’s [original decks](../../slides). Use the [review page](compare.html) to play the original and revised clips together at normal speed. [Rebecca’s block](study.html?researcher=1&block=popping&seed=7) includes consent, training, three test events and six questions. The participant link always runs all four blocks.

- Breaking and popping each have four decks in their own subdirectory. Each training deck has both possible final sentences. The movie build swaps the final two outcome slides for the counterbalanced order.
- Cracking and falling retain the original combined decks. Only the pilot’s training and three test segments are visible. John’s truck, log and sticks are transparent props. John’s direct-action training uses registered grip, bend and snap poses. The arm and stick artwork changes across the movement while his original face and lower legs stay fixed.
- The choice pictures for Ike, Nina and Rebecca are the exact archived JPEGs. John’s choice pictures retain the original person and replace the red ball with the toy truck.

The participant movies are checked in under [assets/video](assets/video). To reproduce them from the team’s sources, run from this directory:

```sh
node tools/check-design.mjs
python3 tools/build_media.py
python3 tools/package_review.py ../../../../../docs/adult-pilot-review.zip
python3 tools/build_media.py popping --work /tmp/popping-frame-review
```

The media build uses Python with lxml and Pillow, LibreOffice, Poppler’s pdftoppm, and FFmpeg with libx264. Set `SOFFICE` or `FFMPEG` if needed. `CAPTION_FONT` can specify a bold sans-serif font. The deck edits are in [build_media.py](tools/build_media.py) and [john_story.py](tools/john_story.py). The shared captions and their corresponding artwork are in [story_scripts.py](tools/story_scripts.py). The movie builder reuses the archived stills and original caption bands on unaltered shots. Changes to the working decks should also be recorded in the build scripts before regenerating.

## Assignment and data

The six possible pairs of lexical-first cases cross with left/right response side to give twelve cells. Standalone sessions randomly sample a cell. For balanced recruitment, register the version and twelve cells in [the Console manifest](explanation-lab.config.json) with equal targets. Launch from the Console to receive its allocation and submit through the lab client. Preview runs never submit. A Console session checkpoints progress in the current tab, shows a receipt after an acknowledged save, and offers a retry and CSV download after a failed save.

Each question row records the scenario, event type and position, prompt wording and position, chosen entity and side, response label, skip status, and response time in milliseconds from button activation. Each training row includes the displayed sentence sequence. Every row carries the assignment, training and event orders, seed, response side, study version and session identifier. Demographics occupy a separate row joined by session identifier. The registered Console sandbox is the place to verify a real receipt before opening recruitment.
