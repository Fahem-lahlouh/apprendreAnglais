/* Correction nuancée d'une phrase écrite librement, sans service extérieur.
   Six verdicts : correct · alt (juste, mais une autre tournure est plus naturelle) · register (compris, registre inadapté)
   · grammar (erreur de construction) · meaning (le sens change) · unnatural (compris, mais on ne le dit pas ainsi)
   · unknown (la phrase ne ressemble à aucune réponse connue : l'appli ne peut pas la juger seule, et le dit).
   spec : { answers:[…], ok2:[[phrase, remarque]], ko:[[phrase, type g|m|r|u, explication]] } */
(function (root) {
'use strict';
const KIND = { g: 'grammar', m: 'meaning', r: 'register', u: 'unnatural' };
const TITLE = { correct: 'Correct', alt: 'Correct, mais il y a plus naturel', register: 'Compris, mais le ton ne convient pas ici', grammar: 'Erreur de grammaire', meaning: 'Attention, le sens change', unnatural: 'Compris, mais on ne le dit pas comme ça', unknown: 'Je ne peux pas vérifier cette phrase' };
// Compte comme réussi (pour la révision) : correct, alt, register. Les autres reviennent plus tôt ; unknown ne compte pas.
const PASS = { correct: true, alt: true, register: true, grammar: false, meaning: false, unnatural: false, unknown: null };
function evaluate(spec, user, E, opts) {
  const norm = E.normText, u = norm(user), answers = spec.answers || [];
  const out = (verdict, extra) => Object.assign({ verdict, title: TITLE[verdict], pass: PASS[verdict], best: answers[0] || '', note: '' }, extra || {});
  if (!u) return out('unknown', { empty: true });
  for (const [en, kind, why] of spec.ko || []) if (norm(en) === u) return out(KIND[kind] || 'grammar', { note: why, known: true });
  for (const [en, note] of spec.ok2 || []) if (norm(en) === u) return out('alt', { note, known: true });
  const res = E.check(answers, user, opts || {});
  if (res.ok) return out('correct', { res, best: res.best || answers[0], typo: !!res.typo });
  // Proche d'une réponse connue (un ou deux mots d'écart) : on peut montrer l'erreur. Sinon, on ne prétend pas savoir.
  const diff = (res.ops || []).filter(o => o.op !== 'eq').length, words = Math.max(1, (res.A && res.A.toks ? res.A.toks.length : u.split(' ').length));
  if (diff <= Math.max(2, Math.floor(words * 0.34))) return out('grammar', { res, best: res.best || answers[0], near: true });
  return out('unknown', { res, best: answers[0] });
}
const Judge = { TITLE, PASS, KIND, evaluate };
if (typeof module !== 'undefined' && module.exports) module.exports = Judge;
else root.Judge = Judge;
})(typeof self !== 'undefined' ? self : this);
