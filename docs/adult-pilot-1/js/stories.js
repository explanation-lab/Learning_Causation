(() => {
  'use strict';
  const cases = {
    breaking: {name:'John', item:'toy truck', target:'stick', past:'broke', verb:'break'},
    cracking: {name:'Ike', item:'rolling pin', target:'egg', past:'cracked', verb:'crack'},
    falling: {name:'Nina', item:'ball', target:'tower', past:'toppled', verb:'topple'},
    popping: {name:'Rebecca', item:'pencil', target:'balloon', past:'popped', verb:'pop'}
  };
  const kinds = ['indirect','omission','uninvolved'];
  const upper = s => s[0].toUpperCase() + s.slice(1);
  function sentences(c) {
    return {inchoative:'Look! The ' + c.target + ' ' + c.past + '!',
      lexical:c.name + ' ' + c.past + ' the ' + c.target + '!',
      periphrastic:c.name + ' caused the ' + c.target + ' to ' + c.verb + '!'};
  }
  function question(c, form) {
    return form === 'lexical' ? 'Which of these ' + c.past + ' the ' + c.target + '?' :
      'Which of these caused the ' + c.target + ' to ' + c.verb + '?';
  }

  globalThis.CausationPilot = {cases, kinds, upper, question, sentences};
})();
