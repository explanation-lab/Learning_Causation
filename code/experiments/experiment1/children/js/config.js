// ============================================================
//  STUDY CONFIGURATION  (edit this file, not study.js)
// ============================================================
window.STUDY_CONFIG = {
  studyName: 'tort_cognition_causatives',

  conditions: ['indirect', 'omission', 'uninvolved'],

  // Each participant gets this many scenarios, drawn at random from the list below.
  // From each chosen scenario they see ALL conditions, in random order.
  scenariosPerParticipant: 2,
  randomizeScenarioOrder: true,
  randomizeConditionOrder: true,

  // Which side the PERSON appears on in the test pictures. Chosen once per participant (or set
  // 'left' / 'right') and kept the same for every test trial. The object is always on the other side.
  personSide: 'random',

  // Go full screen when the participant presses Start (and ask them to return if they leave it)
  requestFullscreen: true,

  // Teaching condition (BETWEEN-subjects, same for all scenarios), randomly assigned:
  //  'lexical'      -> "Nina daxed the tower!"
  //  'periphrastic' -> "Nina vlad the tower to dax!"
  // Override with ?teaching=lexical or ?teaching=periphrastic
  teachingConditions: ['lexical', 'periphrastic'],

  // Looking setup (bouncing object left/right) :
  //  'event'    = before every test event (each test condition begins with it)   [default]
  //  'scenario' = once at the start of each scenario's test phase
  //  'none'
  lookingSetup: 'event',

  // Test prompts: both are asked after each event; order random per scenario.
  promptTypes: ['lexical', 'periphrastic'],

  timing: {
    teachSpeed: 0.7,          // teaching video playback speed (1 = original, lower = slower)
    teachEndHoldMs: 2500,     // keep the last teaching frame (with the key sentence) up this long
    bounceSides: ['left', 'right', 'left', 'right'],
    bounceMsPerSide: 2600,
    quickFlashMs: 1200,       // quick bullseye flash right before each test question
    questionNoAudioMs: 2800,  // how long the question screen waits when no audio file exists
    previewMs: 3000,          // options shown BEFORE the flash (adults use previewMsAdults)
    previewMsAdults: 2000,
    childLookMs: 6000,        // how long the left/right test display stays up (children)
    audioLoadTimeoutMs: 4000
  },

  audioExt: '.mp3',           // narration files are looked up in assets/audio/<name>.mp3
  questionFixation: true,     // small static bullseye stays at centre while the question is asked
  attentionSound: true,       // synthesized chime with the bullseye / bouncing object

  // Optional: POST the CSV here at the end (leave null to only offer a download button)
  dataUrl: null,

  // ----------------------------------------------------------
  //  Scenarios. person_left / person_right = the test picture in which
  //  the person is on the left / right (object on the other side).
  // ----------------------------------------------------------
  scenarios: [
    {
      id: 'falling', label: 'Falling', person: 'Nina', object: 'ball',
      training: { lexical: 'video/falling_training_lexical.mp4', periphrastic: 'video/falling_training_periphrastic.mp4' },
      events: {
        indirect:   'video/falling_indirect.mp4',
        omission:   'video/falling_omission.mp4',
        uninvolved: 'video/falling_uninvolved.mp4'
      },
      test: { person_left: 'img/falling_test_agentL.jpg', person_right: 'img/falling_test_agentR.jpg' },
      prompts: { lexical: 'Which one daxed the tower?', periphrastic: 'Which one vlad the tower to dax?' }
    },
    {
      id: 'cracking', label: 'Cracking', person: 'Ike', object: 'rolling pin',
      training: { lexical: 'video/cracking_training_lexical.mp4', periphrastic: 'video/cracking_training_periphrastic.mp4' },
      events: {
        indirect:   'video/cracking_indirect.mp4',
        omission:   'video/cracking_omission.mp4',
        uninvolved: 'video/cracking_uninvolved.mp4'
      },
      test: { person_left: 'img/cracking_test_agentL.jpg', person_right: 'img/cracking_test_agentR.jpg' },
      prompts: { lexical: 'Which one mepped the egg?', periphrastic: 'Which one zibbed the egg to mep?' }
    },
    {
      id: 'popping', label: 'Popping', person: 'Rebecca', object: 'pencil',
      training: { lexical: 'video/popping_training_lexical.mp4', periphrastic: 'video/popping_training_periphrastic.mp4' },
      events: {
        indirect:   'video/popping_indirect.mp4',
        omission:   'video/popping_omission.mp4',
        uninvolved: 'video/popping_uninvolved.mp4'
      },
      test: { person_left: 'img/popping_test_agentL.jpg', person_right: 'img/popping_test_agentR.jpg' },
      prompts: { lexical: 'What daxed the balloon?', periphrastic: 'What vleped the balloon to dax?' }
    }
    ,
    {
      id: 'breaking', label: 'Breaking', person: 'John', object: 'ball',
      training: { lexical: 'video/breaking_training_lexical.mp4', periphrastic: 'video/breaking_training_periphrastic.mp4' },
      events: {
        indirect:   'video/breaking_indirect.mp4',
        omission:   'video/breaking_omission.mp4',
        uninvolved: 'video/breaking_uninvolved.mp4'
      },
      test: { person_left: 'img/breaking_test_agentL.jpg', person_right: 'img/breaking_test_agentR.jpg' },
      // NOTE: the periphrastic verb ("zorped") is a placeholder -- confirm with the lab, then re-run tools/make_breaking.py
      prompts: { lexical: 'Which one glorbed the fence?', periphrastic: 'Which one zorped the fence to glorb?' }
    }
  ],

  text: {
    childWelcomeTitle: 'Let’s watch some stories!',
    childWelcomeBody: 'Researcher: press Start when the child is ready.',
    adultWelcomeTitle: 'Welcome',
    adultWelcomeBody: 'You will watch two short stories. After each story you will hear/read two questions and see two pictures. Click the picture (left or right) that best answers the question. Please turn your sound on.',
    nextStory: 'Next story',
    endTitle: 'All done — thank you!'
  }
};
