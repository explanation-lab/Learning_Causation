export const cases = {
  breaking: {name:'John', item:'toy truck', target:'stick', past:'broke', verb:'break'},
  cracking: {name:'Ike', item:'rolling pin', target:'egg', past:'cracked', verb:'crack'},
  falling: {name:'Nina', item:'ball', target:'tower', past:'toppled', verb:'topple'},
  popping: {name:'Rebecca', item:'pencil', target:'balloon', past:'popped', verb:'pop'}
};
export const kinds = ['indirect','omission','uninvolved'];
export const upper = s => s[0].toUpperCase() + s.slice(1);
export function sentences(c) {
  return {inchoative:'Look! The ' + c.target + ' ' + c.past + '!',
    lexical:c.name + ' ' + c.past + ' the ' + c.target + '!',
    periphrastic:c.name + ' caused the ' + c.target + ' to ' + c.verb + '!'};
}
export function question(c, form) {
  return form === 'lexical' ? 'Which one ' + c.past + ' the ' + c.target + '?' :
    'Which one caused the ' + c.target + ' to ' + c.verb + '?';
}
