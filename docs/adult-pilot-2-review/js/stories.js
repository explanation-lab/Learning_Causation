(() => {
  'use strict';
  const scenarios = {
    breaking: {name:'John', item:'toy truck', target:'stick'},
    cracking: {name:'Ike', item:'rolling pin', target:'egg'},
    falling: {name:'Nina', item:'ball', target:'tower'},
    popping: {name:'Rebecca', item:'pencil', target:'balloon'}
  };
  const verbs = {
    english: {
      breaking:['break','broke','caused'], cracking:['crack','cracked','caused'],
      falling:['topple','toppled','caused'], popping:['pop','popped','caused']
    },
    novel: {
      breaking:['glorb','glorbed','zorped'], cracking:['mep','mepped','zibbed'],
      falling:['dax','daxed','vlad'], popping:['blick','blicked','feemed']
    }
  };
  function casesFor(language) {
    return Object.fromEntries(Object.entries(scenarios).map(([id,scene]) => {
      const [verb,past,causative] = verbs[language][id];
      return [id,{...scene,verb,past,causative}];
    }));
  }
  const language = globalThis.document?.body?.dataset.language || 'english';
  const cases = casesFor(language);
  const kinds = ['indirect','omission','omission_with_expectation','uninvolved'];
  const upper = s => s[0].toUpperCase() + s.slice(1);
  function sentences(c) {
    return {inchoative:'The ' + c.target + ' ' + c.past + '!',
      lexical:c.name + ' ' + c.past + ' the ' + c.target + '!',
      periphrastic:c.name + ' ' + c.causative + ' the ' + c.target + ' to ' + c.verb + '!'};
  }
  function question(c, form) {
    if (form === 'counterfactual') {
      return 'Did what ' + c.name + ' did or didn’t do make a difference to what happened to the ' + c.target + ' in the end?';
    }
    return form === 'lexical' ? 'Which of these ' + c.past + ' the ' + c.target + '?' :
      'Which of these ' + c.causative + ' the ' + c.target + ' to ' + c.verb + '?';
  }
  globalThis.CausationPilot = {language, casesFor, cases, kinds, upper, question, sentences};
})();
