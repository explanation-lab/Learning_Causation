# Causation study v2 (jsPsych 8) — 4 scenarios, 2 per participant

Double-click [index.html](index.html) to run the child study or [reviewer.html](reviewer.html) to open its researcher panel. The folder includes jsPsych and the study media.

## Design (all settings in js/config.js)
- **Scenarios:** popping, cracking, breaking, falling (block). Each participant gets 2, chosen at random
  (`scenariosPerParticipant`), in random order.
- **Teaching (between-subjects, random, same all session):** lexical ("X daxed the tower!") or periphrastic
  ("X vlad the tower to dax!"). One teaching video per scenario (played at 0.7x, last frame held 2.5 s).
- **Test events:** from each chosen scenario, ALL of indirect / omission / uninvolved, in random order
  (`randomizeConditionOrder`). Each event starts with the looking setup (bouncing object L, R, L, R;
  `lookingSetup: 'event' | 'scenario' | 'none'`).
- **Test trial (per event, 2 questions: lexical + periphrastic, random order):**
  options pictures shown first (3 s) -> flashing bullseye (the only bullseye flash) -> question
  (audio, or text if no audio; small centred bullseye) -> options shown again (children 6 s; adults click).
- **Person side fixed per participant:** the person is on the same side (left or right) in every test picture;
  chosen at random per participant (`personSide`), recorded as `person_side`.
- **Full screen:** entered on the Start click; if the participant leaves it, a "return to full screen" prompt appears.
- URL options: `?group=children|adults&scenarios=breaking,falling&side=left|right&teaching=lexical|periphrastic&seed=N`

## Media (assets/video, assets/img)
- breaking: new .mov files converted to mp4 (1280x720, 30 fps). The training video had only the lexical caption
  ("John glorbed the fence!"), so the periphrastic version is generated with a PLACEHOLDER caption
  ("John zorped the fence to glorb!") by `tools/make_breaking.py` (edit the verb there and re-run, or send me the final verb).
  The intransitive segment ("Look! The fence glorbed!") is cut, as in the other scenarios.
- falling / cracking / popping videos are from the earlier deck. To use updated videos, replace files with the SAME names
  (`<scenario>_training_lexical|periphrastic.mp4`, `<scenario>_indirect|omission|uninvolved.mp4`).
- Test pictures: `<scenario>_test_agentL.jpg` (person on left) and `_agentR.jpg` (person on right).
  breaking_test_agentL comes from your image (padded to 16:9); agentR is its mirror.

## Narration (optional, off for now)
Files in assets/audio named `<scenario>_training_lexical.mp3`, `<scenario>_training_periphrastic.mp3`,
`<scenario>_<condition>.mp3`, `<scenario>_q_lexical.mp3`, `<scenario>_q_periphrastic.mp3`. Missing files are skipped.

## Data
CSV download at the end. Test rows: scenario, condition, event_position, prompt_type, person_side, response_side/entity/rt (adults).
Participant-level columns: scenario_order, condition_orders, teaching_condition, person_side, seed.
