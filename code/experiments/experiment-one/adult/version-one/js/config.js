// ============================================================
//  ADULT STUDY CONFIGURATION  (edit this file, not study.js)
//  Real verbs (break / collapse / crack / pop); answers are button clicks (person vs. object).
// ============================================================
window.STUDY_CONFIG = {
  studyName: 'causation_adults_real_verbs',
  conditions: ['indirect', 'omission', 'uninvolved'],

  // Each participant gets this many scenarios (random), and from each ALL conditions in random order.
  scenariosPerParticipant: 2,
  randomizeScenarioOrder: true,
  randomizeConditionOrder: true,

  // Side of the answer buttons / picture on which the PERSON appears. Chosen once per participant
  // ('random') or fixed ('left' / 'right'); the same for every test trial.
  personSide: 'random',

  requestFullscreen: true,

  // Teaching sentence (between-subjects, random, same for all scenarios):
  //  lexical      -> "John broke the fence!"
  //  periphrastic -> "John caused the fence to break!"   (override: ?teaching=lexical|periphrastic)
  teachingConditions: ['lexical', 'periphrastic'],

  // Both questions are asked after every event, in random order.
  promptTypes: ['lexical', 'periphrastic'],

  timing: { answerButtonsDelayMs: 600 },   // buttons are inactive this long after the question appears

  completionUrl: null,   // e.g. Prolific/SONA completion link; shown as a "Finish" button at the end
  dataUrl: null,         // optional: POST the CSV here at the end

  // person = button label for the person; object = button label for the object.
  scenarios: [
    {
      id: 'popping', label: 'Popping', person: 'Rebecca', object: 'The pencil',
      training: { lexical: 'video/popping_training_lexical.mp4', periphrastic: 'video/popping_training_periphrastic.mp4' },
      events: { indirect: 'video/popping_indirect.mp4', omission: 'video/popping_omission.mp4', uninvolved: 'video/popping_uninvolved.mp4' },
      test: { person_left: 'img/popping_test_agentL.jpg', person_right: 'img/popping_test_agentR.jpg' },
      prompts: { lexical: 'Which one popped the balloon?', periphrastic: 'Which one caused the balloon to pop?' }
    },
    {
      id: 'cracking', label: 'Cracking', person: 'Ike', object: 'The rolling pin',
      training: { lexical: 'video/cracking_training_lexical.mp4', periphrastic: 'video/cracking_training_periphrastic.mp4' },
      events: { indirect: 'video/cracking_indirect.mp4', omission: 'video/cracking_omission.mp4', uninvolved: 'video/cracking_uninvolved.mp4' },
      test: { person_left: 'img/cracking_test_agentL.jpg', person_right: 'img/cracking_test_agentR.jpg' },
      prompts: { lexical: 'Which one cracked the egg?', periphrastic: 'Which one caused the egg to crack?' }
    },
    {
      id: 'breaking', label: 'Breaking', person: 'John', object: 'The ball',
      training: { lexical: 'video/breaking_training_lexical.mp4', periphrastic: 'video/breaking_training_periphrastic.mp4' },
      events: { indirect: 'video/breaking_indirect.mp4', omission: 'video/breaking_omission.mp4', uninvolved: 'video/breaking_uninvolved.mp4' },
      test: { person_left: 'img/breaking_test_agentL.jpg', person_right: 'img/breaking_test_agentR.jpg' },
      prompts: { lexical: 'Which one broke the fence?', periphrastic: 'Which one caused the fence to break?' }
    },
    {
      // falling/block scenario. Verb "collapse" (change here AND in tools/build_media.py FALL, then rebuild videos)
      id: 'falling', label: 'Collapsing', person: 'Nina', object: 'The ball',
      training: { lexical: 'video/falling_training_lexical.mp4', periphrastic: 'video/falling_training_periphrastic.mp4' },
      events: { indirect: 'video/falling_indirect.mp4', omission: 'video/falling_omission.mp4', uninvolved: 'video/falling_uninvolved.mp4' },
      test: { person_left: 'img/falling_test_agentL.jpg', person_right: 'img/falling_test_agentR.jpg' },
      prompts: { lexical: 'Which one collapsed the tower?', periphrastic: 'Which one caused the tower to collapse?' }
    }
  ],

  text: {
    consentTitle: 'Consent to participate',
       consentBody:
      '<h2>Voluntary participation</h2>' +
      '<p>You are invited to participate in a research study conducted by the Explanation Lab at Cornell University. The purpose of the study is to understand how people think about causes, explanations, purposes, and kinds. Your participation is voluntary. You may decide not to participate, may stop at any time, and may skip any question or activity without penalty.</p>' +

      '<h2>Purpose</h2>' +
      '<p>This study is about how people interpret the words used to describe causation, that is, how they decide who or what made something happen.</p>' +

      '<h2>Procedures</h2>' +
      '<p>You will watch short illustrated stories about fictional characters. After each story, you will answer questions by clicking on one of two choices on the screen. The study will run in full-screen mode.</p>' +

      '<h2>Benefits and risks</h2>' +
      '<p>There is no guaranteed direct benefit to you. The research may help scientists better understand how people reason about causes, explanations, purposes, and categories. The study presents no greater than minimal risk. The main possible discomfort is boredom, mild frustration, or fatigue. You may stop at any time. There is also a small risk that data transmitted over the internet or stored electronically could be accessed without permission. We reduce this risk by using Cornell-approved secure storage, limiting access to approved research personnel, and coding data with participant ID numbers.</p>' +

      '<h2>Privacy and confidentiality</h2>' +
      '<p>Your responses will be assigned a study ID. Research data used for analysis will be labeled with study IDs rather than names whenever possible. Any contact information or links between your identity and your study ID will be stored separately from response data, in a restricted Cornell Box folder and/or on password-protected Cornell-managed computers, and will be accessed only by approved research personnel. We will not publish your name or contact information together with your responses.</p>' +

      '<h2>Future use and data sharing</h2>' +
      '<p>Identifiers may be removed from private information. After identifiers are removed, de-identified information may be used for future research or shared with other researchers without additional consent. De-identified behavioral data may be shared in scientific papers, repositories, or with collaborators.</p>' +

      '<h2>Confidentiality limits</h2>' +
      '<p>While we strive to keep all participant information confidential, there are important exceptions. If we become concerned that you may be at risk of harm, or that someone may be harming you, we may be required to disclose relevant information to appropriate authorities to help ensure safety.</p>' +

      '<h2>Questions and rights</h2>' +
      '<p>If you have questions about the study, contact Shaun Nichols at <a href="mailto:sbn44@cornell.edu">sbn44@cornell.edu</a>. If you have concerns or complaints about the research or your rights as a participant, contact the Cornell Institutional Review Board for Human Participants at irbhp@cornell.edu or 607-255-6182. You may also report concerns anonymously through EthicsPoint at www.hotline.cornell.edu or by calling 1-866-293-3077.</p>',
    consentCheckbox: 'I have read the above, I am 18 or older, and I agree to participate.',
    consentCheckbox: 'I have read the above and agree to participate.',
    consentButton: 'Continue',
    welcomeTitle: 'Instructions',
    welcomeBody: 'You will watch two short picture stories. Each story is followed by questions about what happened. For each question, click the button for the character or object you think the question is asking about. Please watch each story carefully and answer in order. Click Start to begin; the study will go full screen.',
    nextStory: 'Next story',
    endTitle: 'All done — thank you!',
        endBody:
      '<p>Thank you for participating! This study is part of our ongoing research examining how people interpret the words used to describe cause and effect.</p>' +
      '<p>English offers more than one way to describe causing. We can use a single verb ("Nina broke the fence") or a longer phrase ("Nina caused the fence to break"). Previous research has shown that sentence structure gives people clues about what a verb means. We wanted to build on this work by examining whether the two wordings lead people to apply a word to different kinds of causal situations.</p>' +
      '<p>In this study, you watched illustrated stories in which a person directly made something happen, caused it through a chain of events, did not prevent it from happening, or was uninvolved. After each story, we asked who or what was responsible, using either the single-verb wording or the "caused ... to ..." wording. Your answers help us understand whether the way a sentence is worded affects which situations people think it describes, for example, whether a verb refers mainly to direct causes or also to indirect causes and failures to prevent an outcome.</p>' +
      '<p>There are no right or wrong answers. We compare responses across participants to look for patterns; this study is not an assessment of your intelligence or language ability.</p>' +
      '<p>This research is conducted by Dr. Shaun Nichols and the Explanation Lab at Cornell University. If you have any questions, please contact us at <a href="mailto:cornell.explanation.lab@gmail.com">cornell.explanation.lab@gmail.com</a>. Thank you again for your participation!</p>' +
      '<p>If you\u2019d like to learn more about how people use sentence structure to learn words, see these published studies by Letitia Naigles:</p>' +
      '<ul><li><a href="https://pubmed.ncbi.nlm.nih.gov/2380274/" target="_blank" rel="noopener">Children use syntax to learn verb meanings (1990)</a></li>' +
      '<li><a href="https://pubmed.ncbi.nlm.nih.gov/8820388/" target="_blank" rel="noopener">The use of multiple frames in verb learning via syntactic bootstrapping (1996)</a></li></ul>'
  }
};
