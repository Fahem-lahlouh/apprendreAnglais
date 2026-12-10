/* Parcours et leçons : contenu complet et cohérent, séance de révision. */
'use strict';
const D = require('../js/data.js'), L = require('../js/lessons.js'), E = require('../js/engine.js');
let pass = 0, fail = 0; const fails = [];
const ok = (c, n) => { if (c) pass++; else { fail++; fails.push(n); } };
const AR = /[؀-ۿ]/;
const balanced = t => { let d = 0; for (const c of t) { if (c === '{') d++; if (c === '}') d--; if (d < 0 || d > 1) return false; } return d === 0; };
const outside = t => t.replace(/\{[^}]*\}/g, '');

// parcours : chaque point de grammaire est une leçon, placée une seule fois, au bon niveau
const placed = L.PATH.flatMap(p => p.modules.flatMap(m => m.lessons.map(t => ({ t, level: p.level }))));
ok(placed.length === new Set(placed.map(x => x.t)).size, 'une leçon apparaît deux fois dans le parcours');
for (const t of Object.keys(D.TAGS)) ok(placed.some(x => x.t === t), 'leçon absente du parcours : ' + t);
for (const x of placed) {
  ok(D.TAGS[x.t], 'leçon inconnue dans le parcours : ' + x.t);
  ok(D.TAGS[x.t] && D.TAGS[x.t].l === x.level, `niveau incohérent pour ${x.t}`);
  ok(D.ITEMS.some(i => i.t === x.t), 'leçon sans exercice : ' + x.t);
}
for (const p of L.PATH) for (const m of p.modules) ok(m.title && m.goal && m.lessons.length, 'module mal décrit : ' + m.title);
ok(L.CEFR.join(' ') === 'A0 A1 A2 B1 B2 C1', 'niveaux affichés');

// leçons : objectif, règles courtes et synthèse, en français et en arabe
for (const t of Object.keys(D.TAGS)) {
  const z = L.LESSONS[t];
  ok(z, 'leçon non rédigée : ' + t);
  if (!z) continue;
  const pairs = [z.goal, ...z.rules, z.keep];
  ok(z.rules.length >= 3 && z.rules.length <= 5, `${t} : entre 3 et 5 règles`);
  for (const [fr, ar] of pairs) {
    ok(fr && ar, `${t} : texte manquant`);
    ok(balanced(fr) && balanced(ar), `${t} : accolades mal fermées : ${fr}`);
    ok(AR.test(ar), `${t} : pas d'arabe dans : ${ar}`);
    ok(!AR.test(fr), `${t} : arabe dans le texte français : ${fr}`);
    // tout mot en lettres latines du texte arabe doit être isolé par {…}, sauf les lettres citées seules (s, sh, ch, x, o, y)
    ok(!/[A-Za-z]{2,}/.test(outside(ar)), `${t} : anglais non isolé dans l'arabe : ${ar}`);
    ok(fr.length <= 190, `${t} : règle trop longue (${fr.length} caractères) : ${fr}`);
    const enFr = (fr.match(/\{[^}]*\}/g) || []).length, enAr = (ar.match(/\{[^}]*\}/g) || []).length;
    ok(enAr >= Math.min(1, enFr), `${t} : exemples anglais absents de la version arabe : ${ar}`);
  }
}
ok(Object.keys(L.LESSONS).every(t => D.TAGS[t]), 'leçon rédigée pour un point inconnu');

// séance de révision : uniquement les phrases dues
const S = E.blank(); S.level = 1;
const today = '2026-03-10';
ok(E.buildSession(S, D, { mode: 'review', today, audio: true }).length === 0, 'révision : rien à revoir pour un nouvel élève');
S.items.b1 = { box: 1, due: '2026-03-09', n: 1, ok: 0, ko: 1, last: 1 };
S.items.b2 = { box: 2, due: '2026-03-10', n: 2, ok: 2, ko: 0, last: 2 };
S.items.b3 = { box: 2, due: '2026-03-12', n: 2, ok: 2, ko: 0, last: 3 };
S.items.b4 = { box: 5, due: '2026-03-01', n: 6, ok: 6, ko: 0, last: 4 };
const rev = E.buildSession(S, D, { mode: 'review', today, audio: true, rnd: () => 0.5 }).map(x => x.id).sort();
ok(rev.join(' ') === 'b1 b2', 'révision : seulement les phrases dues et non acquises (obtenu : ' + rev.join(' ') + ')');
ok(E.buildSession(S, D, { mode: 'review', today, audio: true }).every(x => x.why === 'review'), 'révision : étiquette « Révision »');

console.log(`${pass} réussis, ${fail} échoués`);
if (fail) { console.log(fails.map(f => ' ✗ ' + f).join('\n')); process.exit(1); }
