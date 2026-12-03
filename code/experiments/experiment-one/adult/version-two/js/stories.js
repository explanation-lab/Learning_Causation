export const cases = {
  breaking: {name:'John', item:'toy truck', target:'stick', past:'broke', verb:'break', action:'John pushes the toy truck toward the stick.', other:'John is reading a book.'},
  cracking: {name:'Ike', item:'rolling pin', target:'egg', past:'cracked', verb:'crack', action:'Ike rolls the rolling pin toward the egg.', other:'Ike is coloring a picture.'},
  falling: {name:'Nina', item:'ball', target:'tower', past:'toppled', verb:'topple', action:'Nina rolls the ball toward the tower.', other:'Nina is coloring a picture.'},
  popping: {name:'Rebecca', item:'pencil', target:'balloon', past:'popped', verb:'pop', action:'Rebecca rolls the pencil toward the balloon.', other:'Rebecca is coloring a picture.'}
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
