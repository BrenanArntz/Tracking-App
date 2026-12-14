// Approved GoWitness free-text filter shared by event and voice entry.
const blockedTerms = [
  'fuck', 'fucking', 'fucked', 'fucker', 'motherfucker', 'shit', 'bullshit',
  'shitty', 'asshole', 'bitch', 'bastard', 'dickhead', 'goddamn', 'damn',
  'cunt', 'prick', 'douchebag', 'piss', 'pissed', 'bullshitting', 'dumbass',
  'jackass', 'dipshit', 'shithead', 'fuck off',
  'blowjob', 'handjob', 'rimjob', 'deepthroat', 'sexting', 'sextape',
  'send nudes', 'nude pics', 'fuck me', 'finger me', 'suck my dick',
  'jerk off', 'jack off', 'cumshot', 'gangbang',
  'send me nudes', 'show me your tits', 'send a dick pic', 'send a nude pic',
  'blow job', 'hand job', 'rim job', 'sex tape', 'deep throat',
  'mother fucker', 'bull shit', 'ass hole', 'dick head', 'god damn', 'douche bag',
  'dumb ass', 'jack ass', 'dip shit', 'shit head', 'cum shot', 'gang bang',
];
const blockedExpressions = blockedTerms.map((term) => {
  const words = term.split(' ');
  const final = words.pop();
  // Some plurals change the ending rather than appending a single s.
  const ending = final.endsWith('y') ? '(?:' + final + '|' + final.slice(0, -1) + 'ies)' : final + '(?:es|s)?';
  return new RegExp('(?:^| )' + [...words, ending].join(' ') + '(?= |$)', 'u');
});
const enteredTextSelector = 'input[name]:not([type]):not([name="code"]), input[name][type="text"], input[name][type="email"], textarea[name]';

export function containsBlockedText(value) {
  const words = value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) ?? [];
  const text = words.join(' ');
  const joinedLetters = text.replace(/(?:^| )\p{L}(?: \p{L})+(?= |$)/gu, (run) =>
    (run.startsWith(' ') ? ' ' : '') + run.replaceAll(' ', ''));
  return blockedExpressions.some((expression) => expression.test(text) || expression.test(joinedLetters));
}
