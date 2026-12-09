# Adult pilot, version 2

The [portable reviewer](../../../../../docs/adult-pilot-review.zip) can be shared with a collaborator. Extract the ZIP and open its `reviewer.html` in a browser. The four cases, their movies, and their response pictures are included. The reviewer opens at consent and provides case, version, screen, playback and navigation controls.

Double-click [index.html](index.html) for the participant study or [reviewer.html](reviewer.html) for the reviewer. Both open directly from this folder with their local scripts and media. Standalone sessions offer a CSV download. For Study Console collection, serve `index.html` over HTTPS and launch it with the Console assignment.

## Procedure

Participants choose “I agree” or “I do not agree”. After instructions, each adult receives four shuffled character blocks. After each training example, adults choose **Start story** to begin three test events about that character in random order. The progress bar shows the proportion of study screens completed across the full session. The examples use English verbs. The first outcome caption is always inchoative, such as “Look! The balloon popped!” Both “Rebecca popped the balloon!” and “Rebecca caused the balloon to pop!” follow. The lexical form appears first in exactly two of the four examples for each adult.

| Case | Person | Moving object | Outcome |
| --- | --- | --- | --- |
| Breaking | John | Toy truck | A dry stick snaps |
| Cracking | Ike | Rolling pin | An egg cracks |
| Falling | Nina | Ball | A block tower topples |
| Popping | Rebecca | Pencil | A balloon pops |

The moving object first appears at test, when its caption names it. Each case has an indirect, omission and uninvolved event. Each indirect story describes a push, a roll and an impact. Each omission story describes the roll, the person noticing and not stopping the object, and the impact. Each uninvolved story names the person’s visible activity before the roll and returns to it after the outcome. Rebecca and John read a book. Ike and Nina color. Each event ends with both question forms in random order. The 24 questions use two buttons. The person stays on the same response side throughout a session. Each video plays to the end, and each story question requires a choice before the study advances. Demographic responses are optional. The lab consent and demographic items were adapted from the [Teleology adult pilot](https://github.com/explanation-lab/teleology/tree/codex/teleology-adult-pilot-40). The consent reflects this procedure and refers to the recruiting listing for compensation.

## Study materials

The [editable PowerPoints](assets/slides) are grouped by case. Each of the four case folders contains `training.pptx`, `indirect.pptx`, `omission.pptx`, and `uninvolved.pptx`. The team’s [original PowerPoints](../../slides) are at the experiment level.

The [movies](assets/video) contain recorded narration synchronized to their captions. Each training has two movies for the two sentence orders. The editable PowerPoints use the corresponding movie timings, with the lexical-first order for training. In each test story, the moving object first touches the intact target as the narrator begins the hit sentence and its caption appears. The visible outcome and its caption begin together when the narrator starts the outcome sentence. The [response pictures](assets/img) accompany the questions. The earlier [media build scripts](https://github.com/explanation-lab/Learning_Causation/tree/47f31b253c196f74a2334122b1325d84519d8ed6/code/experiments/experiment-one/adult/version-two/tools) document the original slide and movie preparation.

The [audio folder](assets/audio) contains the recording script, the numbered WAV takes, and the M4A files for instructions, story introductions, and questions. Each question plays after its picture loads. The response buttons activate and the response timer starts when the spoken question ends. A browser that requires a gesture for audio displays a play button. The consent and demographic forms are self-paced.

To check the study design and rebuild the portable reviewer, run these commands from this folder.

```sh
node tools/check-design.mjs
python3 tools/package_review.py ../../../../../docs/adult-pilot-review.zip
```

## Assignment and data

The six possible pairs of lexical-first cases cross with left/right response side to give twelve cells. Standalone sessions randomly sample a cell. For balanced recruitment, register the version and twelve cells in [the Console manifest](explanation-lab.config.json) with equal targets. Launch from the Console to receive its allocation and submit through the lab client. Preview runs never submit. A Console session checkpoints progress in the current tab, shows a receipt after an acknowledged save, and offers a retry and CSV download after a failed save.

Each question row records the scenario, event type and position, prompt wording and position, chosen entity and side, response label, skip status, and response time in milliseconds from button activation. Each training row includes the displayed sentence sequence. Every row carries the assignment, training and event orders, seed, response side, study version and session identifier. Demographics occupy a separate row joined by session identifier. The registered Console sandbox is the place to verify a real receipt before opening recruitment.
