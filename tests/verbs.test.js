/* Verbes : données bien formées et conjugaison correcte à tous les temps. */
'use strict';
const V = require('../js/verbs.js');
let pass = 0, fail = 0; const fails = [];
const ok = (c, n) => { if (c) pass++; else { fail++; fails.push(n); } };
const eq = (a, b, n) => ok(a === b, `${n} : obtenu « ${a} », attendu « ${b} »`);
const AR = /[؀-ۿ]/;
const verb = b => V.VERBS.find(v => v.base === b);
const c = (b, t) => V.conjugate(verb(b), t);

// données
const seen = new Set();
for (const v of V.VERBS) {
  ok(!seen.has(v.base), 'verbe en double : ' + v.base); seen.add(v.base);
  ok(v.base && v.past && v.pp && v.fr, 'formes manquantes : ' + v.base);
  ok(AR.test(v.ar), 'traduction arabe manquante : ' + v.base);
  ok(v.pf.length === 3 && v.pf.every(x => x && !AR.test(x)), 'prononciation française mal formée : ' + v.base);
  ok(v.pa.length === 3 && v.pa.every(x => AR.test(x)), 'prononciation arabe mal formée : ' + v.base);
  for (const t of V.TENSES) {
    const r = V.conjugate(v, t.id);
    for (const k of ['aff', 'neg', 'q']) ok(r[k].length === 5 && r[k].every(x => x && !/undefined|null|  /.test(x)), `conjugaison incomplète : ${v.base} ${t.id} ${k}`);
    ok(r.q.every(x => /\?$/.test(x)), `question sans « ? » : ${v.base} ${t.id}`);
  }
}
for (const t of V.TENSES) ok(t.name && t.fr && t.use, 'temps mal décrit : ' + t.id);
ok(verb('work').irregular === false && verb('drink').irregular === true && verb('read').irregular === true, 'marqueur régulier / irrégulier');

// orthographe
for (const [b, e] of [['run', 'running'], ['make', 'making'], ['begin', 'beginning'], ['see', 'seeing'], ['try', 'trying'], ['fix', 'fixing'], ['listen', 'listening'], ['deploy', 'deploying'], ['get', 'getting'], ['be', 'being'], ['write', 'writing'], ['pay', 'paying']]) eq(V.ing(b), e, '-ing de ' + b);
for (const [b, e] of [['go', 'goes'], ['do', 'does'], ['have', 'has'], ['try', 'tries'], ['fix', 'fixes'], ['finish', 'finishes'], ['pay', 'pays'], ['work', 'works'], ['say', 'says'], ['deploy', 'deploys']]) eq(V.s3(b), e, '3e personne de ' + b);

// conjugaison
eq(c('drink', 'ps').aff[2], 'he / she / it drinks', 'présent 3e personne');
eq(c('drink', 'ps').neg[2], "he / she / it doesn't drink", 'présent négatif 3e personne');
eq(c('drink', 'ps').q[0], 'Do I drink?', 'présent question');
eq(c('drink', 'past').aff[0], 'I drank', 'prétérit');
eq(c('drink', 'past').neg[3], "we didn't drink", 'prétérit négatif');
eq(c('drink', 'perf').aff[2], 'he / she / it has drunk', 'present perfect');
eq(c('go', 'perf').q[1], 'Have you gone?', 'present perfect question');
eq(c('go', 'pc').aff[1], 'you are going', 'présent continu');
eq(c('go', 'pastc').aff[4], 'they were going', 'passé continu');
eq(c('work', 'will').neg[0], "I won't work", 'futur négatif');
eq(c('work', 'going').q[2], 'Is he / she / it going to work?', 'going to question');
eq(c('work', 'used').neg[0], "I didn't use to work", 'used to négatif');
eq(c('work', 'would').aff[3], 'we would work', 'conditionnel');
eq(c('work', 'perfc').aff[0], 'I have been working', 'present perfect continu');
eq(c('have', 'ps').aff[2], 'he / she / it has', 'have 3e personne');
eq(c('have', 'ps').neg[2], "he / she / it doesn't have", 'have négatif');
eq(c('do', 'ps').q[2], 'Does he / she / it do?', 'do question');
// be
eq(c('be', 'ps').aff.join(' | '), 'I am | you are | he / she / it is | we are | they are', 'be présent');
eq(c('be', 'ps').q[1], 'Are you?', 'be question');
ok(!/do/.test(c('be', 'ps').neg.join(' ')), 'be : pas de « do » à la négation');
eq(c('be', 'past').aff.join(' | '), 'I was | you were | he / she / it was | we were | they were', 'be prétérit');
ok(!/did/i.test(c('be', 'past').neg.join(' ') + c('be', 'past').q.join(' ')), 'be : pas de « did » au prétérit');
eq(c('be', 'perf').aff[0], 'I have been', 'be present perfect');
eq(c('be', 'will').aff[0], 'I will be', 'be futur');

console.log(`${pass} réussis, ${fail} échoués`);
if (fail) { console.log(fails.map(f => ' ✗ ' + f).join('\n')); process.exit(1); }
