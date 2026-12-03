# Adult pilot, version two

From this directory, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the study menu](http://127.0.0.1:8000/). The checked-in study runs without a build. It includes jsPsych 8.2.1, videos and response pictures locally. The standalone route offers a CSV download. The researcher route supports a seed, an assignment and jumping to any screen.

## Procedure

Participants consent, see the instructions, watch four shuffled training examples, and then watch twelve shuffled test events. The examples use English verbs. The first outcome caption is always inchoative, such as “Look! The balloon popped!” Both “Rebecca popped the balloon!” and “Rebecca caused the balloon to pop!” follow. The lexical form appears first in exactly two of the four examples for each adult.

| Case | Person | Moving object | Outcome |
| --- | --- | --- | --- |
| Breaking | John | Toy truck | A dry stick snaps |
| Cracking | Ike | Rolling pin | An egg cracks |
| Falling | Nina | Ball | A block tower topples |
| Popping | Rebecca | Pencil | A balloon pops |

Each case has an indirect, omission and uninvolved event. Each event ends with both question forms in random order. The 24 questions use two buttons. The person stays on the same response side throughout a session. The participant may skip a video, question or the optional demographics. The lab consent and demographic items were adapted from the [Teleology adult pilot](https://github.com/explanation-lab/teleology/tree/codex/teleology-adult-pilot-40). The consent reflects this procedure and refers to the recruiting listing for compensation.

## Slide and movie sources

The [four editable PowerPoint decks](assets/slides) contain both training orders, all three test events and both response-picture orientations. Speaker notes identify each sequence, keyframe and hold time. Captions are editable text. Characters, moving objects, targets and scenery are separate picture layers. The matching MP4s are in [assets/video](assets/video) and the eight response pictures in [assets/img](assets/img). The adult videos use on-screen captions.

The file in [js/stories.js](js/stories.js) defines the words. [tools/boards.mjs](tools/boards.mjs) defines the sequence, captions, poses and contacts. [tools/art.mjs](tools/art.mjs) draws the scenery and objects using character heads adapted from the original study. Rebuild movies, decks and pictures together after changing their shared sources. Direct PowerPoint edits affect the deck only.

```sh
node tools/check-design.mjs
node tools/build-media.mjs          # all four cases
node tools/build-media.mjs popping  # one case
```

Media generation uses Node.js 22+, sharp 0.35.5, @oai/artifact-tool 2.8.194 (bundled Codex runtime), and FFmpeg with libx264. Set `NODE_PATH` to the shared Node modules if needed and `FFMPEG` to the encoder executable if it is outside PATH.

## Assignment and data

The six possible pairs of lexical-first cases cross with left/right response side to give twelve cells. Standalone sessions randomly sample a cell. For balanced recruitment, register the version and twelve cells in [the Console manifest](explanation-lab.config.json) with equal targets. Launch from the Console to receive its allocation and submit through the lab client. Preview runs never submit. A Console session checkpoints progress in the current tab, shows a receipt after an acknowledged save, and offers a retry and CSV download after a failed save.

Each question row records the scenario, event type and position, prompt wording and position, chosen entity and side, response label, skip status, and response time in milliseconds from button activation. Each training row includes the displayed sentence sequence. Every row carries the assignment, training and event orders, seed, response side, study version and session identifier. Demographics occupy a separate row joined by session identifier. The registered Console sandbox is the place to verify a real receipt before opening recruitment.
