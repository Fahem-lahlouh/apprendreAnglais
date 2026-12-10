/* Cartes unifiées, migration v1 → v2, fusion de deux sauvegardes, correction nuancée, contenu des nouveaux modules. */
'use strict';
const E = require('../js/engine.js'), C = require('../js/cards.js'), J = require('../js/judge.js');
const L = require('../js/lexicon.js'), T = require('../js/tenses.js'), SC = require('../js/scenarios.js'), V = require('../js/verbs.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log(' ✗ ' + m); } };
const canon = x => Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canon(x[k])])) : x;
const eq = (a, b, m) => ok(JSON.stringify(canon(a)) === JSON.stringify(canon(b)), `${m} : obtenu ${JSON.stringify(a)}, attendu ${JSON.stringify(b)}`);
const D0 = '2026-12-10';

// ---- favori et statut indépendants (Q14) ----
let S = C.migrate(E.blank());
eq(S.v, 2, 'nouvelle sauvegarde en version 2');
eq(C.status(S, 'lex:follow-up', D0), 'new', 'carte inconnue : à découvrir');
C.toggleFav(S, 'lex:follow-up'); C.setStatus(S, 'lex:follow-up', 'review', D0);
ok(C.isFav(S, 'lex:follow-up') && C.status(S, 'lex:follow-up', D0) === 'review', 'favori + à réviser coexistent');
C.toggleFav(S, 'lex:follow-up');
eq(C.status(S, 'lex:follow-up', D0), 'review', 'retirer le favori ne change pas le statut');
C.toggleFav(S, 'lex:follow-up'); C.setStatus(S, 'lex:follow-up', 'hard', D0);
ok(C.isFav(S, 'lex:follow-up'), 'changer le statut ne retire pas le favori');
eq(Object.keys(S.cards).length, 1, 'une seule carte par notion (pas de doublon)');
C.schedule(S, 'lex:follow-up', D0); C.schedule(S, 'lex:follow-up', D0);
eq(C.dueList(S, D0).length, 1, 'ajouter deux fois aux révisions ne crée pas de doublon');

// ---- révision espacée fondée sur la date et les réponses (Q15, Q16) ----
S = C.migrate(E.blank());
C.setStatus(S, 'lex:actually', 'known', D0);
eq(C.status(S, 'lex:actually', D0), 'known', 'marqué appris');
ok(C.get(S, 'lex:actually').due > D0 && C.dueList(S, D0).length === 0, 'appris : pas dû aujourd’hui');
eq(C.status(S, 'lex:actually', C.addDays(D0, 5)), 'review', 'appris : revient quelques jours après');
eq(C.dueList(S, C.addDays(D0, 5)), ['lex:actually'], 'appris : dans la liste des révisions à échéance');
C.record(S, 'lex:actually', false, 'a', C.addDays(D0, 5));
eq(C.status(S, 'lex:actually', C.addDays(D0, 5)), 'doing', 'une erreur annule « appris »');
let d = D0; S = C.migrate(E.blank());
const seq = [];
for (let i = 0; i < 5; i++) { C.record(S, 'verb:take', true, 'a', d); seq.push(Math.round((new Date(C.get(S, 'verb:take').due) - new Date(d)) / 864e5)); d = C.get(S, 'verb:take').due; }
eq(seq, [1, 2, 4, 8, 16], 'intervalles 1, 2, 4, 8, 16 jours');
eq(C.status(S, 'verb:take', D0), 'master', 'maîtrisé après cinq réussites');
eq(C.setStatus(S, 'verb:take', 'master', D0), null, '« maîtrisé » ne se choisit pas à la main');
C.record(S, 'rule:there', true, 'p', D0); C.record(S, 'rule:there', false, 'a', D0);
const c = C.get(S, 'rule:there');
ok(c.pn === 1 && c.pok === 1 && c.an === 1 && c.aok === 0, 'reconnaissance et production comptées séparément');
C.snooze(S, 'rule:there', 3, D0);
ok(C.get(S, 'rule:there').due === C.addDays(D0, 3) && C.get(S, 'rule:there').n === 2, 'décaler garde l’historique');
C.unschedule(S, 'rule:there');
ok(C.get(S, 'rule:there') && C.dueList(S, C.addDays(D0, 30)).indexOf('rule:there') < 0, 'retirer des révisions ne supprime pas la carte');
for (let i = 0; i < 3; i++) C.record(S, 'lex:hear', false, 'a', D0);
eq(C.status(S, 'lex:hear', C.addDays(D0, -1)), 'hard', 'trois erreurs : difficile');

// ---- migration d'une sauvegarde v1 (Q08) ----
const v1 = Object.assign(E.blank(), { level: 1, xp: 120, streak: 3, best: 5, lastDay: '2026-12-09', days: { '2026-12-09': 40 }, sd: { '2026-12-09': 1 }, updated: 1000,
  items: { 'a1-01': { box: 2, due: '2026-12-11', n: 3, ok: 2, ko: 1, last: 900 } }, tags: { be: { s: 0.8, n: 6, ko: 1 } }, hist: [{ t: 900, id: 'a1-01', l: 0, ok: true }],
  mistakes: [{ t: 800, id: 'a1-02', user: 'x', right: 'y', why: 'z', tag: 'be' }], lessons: { be: { step: 4, done: '2026-12-08', score: 80 } },
  fav: { 'v:take': 1, 'v:go': 1 }, vst: { take: 'known', drink: 'doing' }, rev: { there: '2026-12-09' }, extra: { 'a1-01': ['hello'] }, lang: 'fr', mode: 'dark', accent: 'uk' });
const before = JSON.parse(JSON.stringify(v1));
eq(C.validate(v1), null, 'sauvegarde v1 acceptée');
const m = C.migrate(JSON.parse(JSON.stringify(v1)));
eq(m.v, 2, 'migration : version 2');
for (const k of ['level', 'xp', 'streak', 'best', 'lastDay', 'days', 'sd', 'items', 'tags', 'hist', 'mistakes', 'lessons', 'extra', 'lang', 'mode', 'accent']) eq(m[k], before[k], 'migration : ' + k + ' intact');
ok(C.isFav(m, 'verb:take') && C.isFav(m, 'verb:go') && !C.isFav(m, 'verb:drink'), 'migration : favoris de verbes repris');
ok(['known', 'review'].includes(C.status(m, 'verb:take', D0)) && C.status(m, 'verb:drink', D0) === 'doing', 'migration : statuts de verbes repris');
eq(C.dueList(m, D0), ['rule:there'], 'migration : leçon à revoir devenue carte à réviser');
ok(!m.fav && !m.vst && !m.rev, 'migration : anciens champs retirés');
eq(C.migrate(JSON.parse(JSON.stringify(m))), m, 'migration : sans effet la deuxième fois');
ok(C.validate(null) && C.validate({ v: 3 }) && C.validate({ v: 2, level: 9, items: {}, tags: {}, days: {}, hist: [], mistakes: [] }) && C.validate({ v: 2, level: 0, items: { a: 'x' }, tags: {}, days: {}, hist: [], mistakes: [] }), 'sauvegardes invalides refusées');

// ---- fusion de deux sauvegardes divergentes (Q09) ----
const base = C.migrate(JSON.parse(JSON.stringify(v1)));
const A = JSON.parse(JSON.stringify(base)), B = JSON.parse(JSON.stringify(base));
// Téléphone (A) : une phrase retravaillée, un favori, une leçon finie. Ordinateur (B) : plus récent, autre phrase, réglage changé.
A.items['a1-01'] = { box: 3, due: '2026-12-14', n: 4, ok: 3, ko: 1, last: 2000 }; A.items['a1-05'] = { box: 1, due: '2026-12-11', n: 1, ok: 1, ko: 0, last: 2100 };
C.toggleFav(A, 'lex:actually', 2200); A.lessons.art = { step: 4, done: '2026-12-10', score: 70 }; A.days['2026-12-10'] = 30; A.sd['2026-12-10'] = 1; A.xp = 150; A.lastDay = '2026-12-10'; A.streak = 4;
A.hist.push({ t: 2000, id: 'a1-01', l: 0, ok: true }); A.scen = { daily: { log: [{ u: 'a', v: 'correct' }], done: null, t: 2300 } }; A.updated = 2300;
B.items['a1-09'] = { box: 1, due: '2026-12-11', n: 1, ok: 0, ko: 1, last: 3000 }; B.items['a1-01'] = { box: 1, due: '2026-12-10', n: 4, ok: 2, ko: 2, last: 1500 };
B.mode = 'light'; B.days['2026-12-10'] = 10; B.xp = 130; C.toggleFav(B, 'verb:take', 3100); B.mistakes.unshift({ t: 3000, id: 'a1-09', user: 'q', right: 'r', why: 's', tag: 'be' });
B.scen = { daily: { log: [{ u: 'a', v: 'correct' }, { u: 'b', v: 'grammar' }], done: '2026-12-10', t: 3200 } }; B.updated = 3200;
const M1 = C.merge(A, B), M2 = C.merge(B, A);
eq(M1, M2, 'fusion : même résultat dans les deux sens');
eq(M1.mode, 'light', 'fusion : réglages de la sauvegarde la plus récente');
eq(M1.items['a1-01'].last, 2000, 'fusion : chaque phrase garde sa version la plus récente');
ok(M1.items['a1-05'] && M1.items['a1-09'], 'fusion : phrases des deux appareils conservées');
ok(C.isFav(M1, 'lex:actually') && !C.isFav(M1, 'verb:take'), 'fusion : favoris ajoutés et retirés selon le dernier changement');
ok(M1.lessons.art.done && M1.lessons.be.done, 'fusion : leçons terminées des deux côtés');
eq([M1.days['2026-12-10'], M1.xp, M1.streak, M1.lastDay], [30, 150, 4, '2026-12-10'], 'fusion : jours, XP et série');
eq(M1.hist.length, 2, 'fusion : journal réuni sans doublon'); eq(M1.mistakes.length, 2, 'fusion : carnet d’erreurs réuni');
eq(M1.scen.daily.done, '2026-12-10', 'fusion : conversation la plus avancée');
eq(M1.updated, 3200, 'fusion : date la plus récente');
eq(C.merge(A, A), C.migrate(JSON.parse(JSON.stringify(A))), 'fusion : une sauvegarde avec elle-même ne change rien');
eq(C.merge(v1, B).v, 2, 'fusion : accepte une sauvegarde v1');

// ---- correction nuancée (Q20, Q21, Q22) ----
const spec = s => ({ answers: [s.ex[0]].concat(s.also ? s.also.split('|') : []), ok2: s.ok2, ko: s.ko });
const jv = (id, u) => J.evaluate(spec(L.sense(id)), u, E);
eq(jv('listen-to', 'I listen my colleague').verdict, 'grammar', 'I listen my colleague : grammaire');
ok(/listen to/.test(jv('listen-to', 'I listen my colleague').note), 'I listen my colleague : explication listen to');
eq(jv('listen-to', 'I hear my colleague').verdict, 'meaning', 'hear / listen : le sens change');
eq(jv('look-for', 'I search my keys').verdict, 'unnatural', 'I search my keys : peu naturel, pas « faute de grammaire »');
ok(/looking for my keys/.test(jv('look-for', 'I search my keys').note), 'I search my keys : propose I’m looking for my keys');
eq(jv('look-for', "i'm looking for my keys").verdict, 'correct', 'réponse modèle : correct');
eq(jv('look-for', 'I am looking for my keys.').verdict, 'correct', 'deuxième formulation juste acceptée');
ok(jv('look-for', "I'm searching for my keys").verdict === 'alt' && jv('look-for', "I'm searching for my keys").pass === true, 'juste mais moins naturel : accepté, avec remarque');
ok(jv('look-for', 'the weather is nice').verdict === 'unknown' && jv('look-for', 'the weather is nice').pass === null, 'phrase sans rapport : non vérifiable, pas de fausse note');
eq(jv('look-for', 'I looking for my keys').verdict, 'grammar', 'un mot d’écart : erreur montrée');
eq(jv('book.reserve', 'I want to book a table for two').verdict, 'alt', 'I want : accepté, remarque de politesse');
const tm = (cid, mid, u) => { const k = T.get(cid).make.find(x => x.id === mid); return J.evaluate({ answers: k.en.split('|'), ok2: k.ok2, ko: k.ko }, u, E); };
eq(tm('past-cont-simple', 'pcs.called', 'I was working when he called me').verdict, 'correct', 'Q18 : past continuous + past simple');
eq(tm('past-cont-simple', 'pcs.called', 'I worked when he called me').verdict, 'meaning', 'Q18 : I worked change le sens');
eq(tm('past-cont-simple', 'pcs.saying', 'What were you saying?').verdict, 'correct', 'Q17 : What were you saying?');
eq(tm('past-cont-simple', 'pcs.saying', 'Sorry, what did you say?').verdict, 'alt', 'Q17 : what did you say? accepté avec nuance');
eq(tm('past-cont-simple', 'pcs.bus', 'I used to take the bus every morning').verdict, 'correct', 'Q19 : used to pour une habitude passée');
eq(tm('past-cont-simple', 'pcs.bus', 'I was taking the bus every morning').verdict, 'unnatural', 'Q19 : was taking pour une habitude, signalé');
const turn = SC.get('restaurant').turns[1];
eq(J.evaluate({ answers: turn.models.split('|'), ko: turn.ko }, 'I want the chicken, please', E).verdict, 'register', 'registre : I want the chicken');
ok(J.evaluate({ answers: turn.models.split('|'), ko: turn.ko }, 'I want the chicken, please', E).pass === true, 'registre : compris, donc non compté comme faux');

// ---- contenu : forme contrôlée, rien de mal formé publié (Q34) ----
for (const e of L.ENTRIES) eq(L.validate(e), [], 'lexique : ' + e.id);
eq(new Set(L.SENSES.map(s => s.id)).size, L.SENSES.length, 'lexique : identifiants de sens uniques');
ok(L.validate({ id: 'x', w: 'x', type: 'mot', cats: ['it'], ipa: null, senses: [{ id: 'x', fr: 'x', ar: 'pas arabe', reg: 'n', ex: ['a', 'b', 'c'] }] }).length > 0, 'lexique : entrée sans arabe refusée');
ok(L.validate({ id: 'x', w: 'x', type: 'zzz', cats: [], ipa: 'x', senses: [] }).length >= 4, 'lexique : entrée mal formée refusée');
for (const s of L.SENSES) {
  const sp = spec(s);
  eq(J.evaluate(sp, s.ex[0], E).verdict, 'correct', 'lexique : la phrase modèle est jugée correcte (' + s.id + ')');
  for (const a of sp.answers) ok(J.evaluate(sp, a, E).verdict === 'correct', `lexique : variante acceptée (${s.id}) : ${a}`);
  for (const [en] of s.ko || []) ok(!sp.answers.some(a => E.normText(a) === E.normText(en)), `lexique : une erreur connue n’est pas aussi une bonne réponse (${en})`);
  for (const [en] of s.ok2 || []) ok(J.evaluate(sp, en, E).verdict === 'alt', `lexique : variante moins naturelle (${en})`);
  if (s.entry.verb) ok(V.VERBS.some(v => v.base === s.entry.verb), 'lexique : verbe lié existant (' + s.entry.verb + ')');
}
eq(L.search('figure out').map(e => e.id)[0], 'figure-out', 'recherche : figure out');
eq(L.search('actually').map(e => e.id)[0], 'actually', 'recherche : actually');
ok(L.search('relancer').some(e => e.id === 'follow-up') && L.search('يتابع').some(e => e.id === 'follow-up'), 'recherche en français et en arabe');
ok(L.search('', 'voyage').every(e => e.cats.includes('voyage')) && L.search('', 'voyage').length >= 4, 'filtre par catégorie');
eq(L.entry('take').senses.length, 4, 'take : plusieurs sens (Q12)');
ok(L.entry('run').senses.some(s => /script/.test(s.ex[0])) && L.entry('run').senses.some(s => /every morning/.test(s.ex[0])), 'run : un sens par situation (Q13)');
ok(/actuellement/.test(L.sense('actually').trap) && L.sense('actually').fa === 'actuellement', 'actually : faux ami signalé (Q11)');
for (const c of T.LIST) {
  eq(T.validate(c), [], 'temps : ' + c.id);
  for (const t of c.verbTenses) ok(V.TENSES.some(x => x.id === t), 'temps : forme connue de js/verbs.js (' + t + ')');
  for (const k of c.make) { const sp = { answers: k.en.split('|'), ok2: k.ok2, ko: k.ko }; for (const a of sp.answers) ok(J.evaluate(sp, a, E).verdict === 'correct', `temps : variante acceptée (${a})`); for (const [en] of k.ko || []) ok(J.evaluate(sp, en, E).pass === false, `temps : erreur connue refusée (${en})`); }
}
ok(T.validate({ id: 'x', title: 'x', sub: 'x' }).length > 0, 'temps : comparaison incomplète refusée');
for (const s of SC.LIST) {
  eq(SC.validate(s), [], 'conversation : ' + s.id);
  for (const id of s.lex) ok(!!L.sense(id), 'conversation : expression liée existante (' + id + ')');
  for (const t of s.turns) { const sp = { answers: t.models.split('|'), ko: t.ko }; for (const a of sp.answers) ok(J.evaluate(sp, a, E).verdict === 'correct', `conversation : modèle accepté (${a})`); for (const [en, kind] of t.ko || []) ok(J.evaluate(sp, en, E).verdict === J.KIND[kind], `conversation : piège reconnu (${en})`); }
  ok(!/https?:|@|password|token/i.test(JSON.stringify(s)), 'conversation : aucune donnée sensible (' + s.id + ')');
}
ok(SC.validate({ id: 'x', title: 'x', cat: 'it', who: 'x', ctx: ['a', 'ب'], turns: [] }).length > 0, 'conversation : scénario incomplet refusé');

console.log(`${pass} réussis, ${fail} échoués`);
process.exit(fail ? 1 : 0);
