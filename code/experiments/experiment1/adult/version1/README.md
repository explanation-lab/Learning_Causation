# Causation study — adults (jsPsych 8)

Double-click [index.html](index.html) to take the study or [reviewer.html](reviewer.html) to open the researcher panel. The study loads its bundled copy of jsPsych 8.2.1 from `vendor/`.

## What participants do
1. Consent (placeholder text in js/config.js -> `text.consentBody`; add your IRB text) -> instructions -> Start (full screen).
2. Two scenarios, drawn at random from popping / cracking / breaking / falling (collapsing).
3. Each scenario: a teaching story (random lexical vs. periphrastic sentence, same for the whole session), then all three
   test stories (indirect / omission / uninvolved) in random order. After each test story, two questions
   (lexical: "Which one broke the fence?"; periphrastic: "Which one caused the fence to break?"; random order):
   picture + two buttons (person / object). Person stays on the same side for every question of a participant.
- No looking-time measures, bullseye, bouncing-object setup or novel verbs.

## Videos (assets/video) are built from your PowerPoint storyboards
`tools/build_media.py <folder-with-the-10-pptx> assets/video` renders each slide (LibreOffice), applies the wording changes
(REPLACE / FALL at the top of the script), and joins the slides into mp4s. Pacing (seconds per slide, caption reading time,
end holds) is at the top of the script. Needs python-pptx, LibreOffice, pdftoppm, ffmpeg.
- Real verbs: Block/Cracking captions were changed from dax/vlad and mep/zib to collapse and crack
  ("Nina collapsed the tower!" / "Nina caused the tower to collapse!"; "The tower falls." -> "The tower collapses.").
  To use another verb for the falling scenario, edit FALL in build_media.py AND the prompts in js/config.js, then rebuild.
- The intransitive slide ("Look! The fence broke!") is left out of the teaching videos so the two teaching conditions
  differ only in the final sentence. Hidden slide 6 of the breaking training deck is not used.
- Block "uninvolved" uses the coloring version (slides 37-45); the "far away" version (28-36) and the "steps out of the way"
  version (46-54) are not used. Switch by changing the slide ranges in SEQUENCES.
- Test pictures (assets/img): `<scenario>_test_agentL.jpg` = person on left, `_agentR.jpg` = person on right.

## Data
Test rows: scenario, condition, event_position, prompt_type, prompt_text, person_side, response_entity (person/object),
response_side, response_label, rt (ms from button activation). Participant columns: scenario_order, condition_orders,
teaching_condition, person_side, seed, participant.
Set `dataUrl` in config.js to POST the CSV to your server; if it is null, participants see a download button at the end
(host with JATOS/Pavlovia or your own endpoint for real data collection). `completionUrl` adds a "Finish" button (e.g. Prolific).
