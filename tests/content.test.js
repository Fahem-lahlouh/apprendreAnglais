/* Contenu : chaque phrase française a sa traduction arabe, chaque phrase anglaise sa prononciation écrite. */
'use strict';
const D = require('../js/data.js'), AR = require('../js/ar.js'), P = require('../js/pron.js');
const { collect } = require('../tools/audio-texts.js');
let pass = 0, fail = 0; const fails = [];
const ok = (c, n) => { if (c) pass++; else { fail++; fails.push(n); } };
const fr = new Set();
for (const i of [...D.ITEMS, ...D.TEST]) if (i.fr) fr.add(i.fr);
for (const t of Object.values(D.TAGS)) for (const [, f] of t.ex) fr.add(f);
for (const f of fr) ok(AR[f] && /[؀-ۿ]/.test(AR[f]), 'traduction arabe manquante : ' + f);
ok(Object.keys(AR).every(k => fr.has(k)), 'traduction arabe orpheline : ' + Object.keys(AR).filter(k => !fr.has(k)).join(' / '));
for (const t of collect()) if (t.src !== 'verb') ok(P.pronounce(t.text), 'prononciation manquante : ' + t.text); // les formes verbales ont leur prononciation dans js/verbs.js
for (const i of D.ITEMS) if (i.w) ok(P.pronounce(i.w), 'prononciation manquante (phrase à corriger) : ' + i.w);
for (const [w, [f, a]] of Object.entries(P.PRON)) ok(f && /[؀-ۿ]/.test(a) && !/[؀-ۿ]/.test(f), 'entrée de prononciation mal formée : ' + w);
ok(P.pronounce('This word is unknownword') === null, 'mot inconnu : pas de prononciation inventée');
console.log(`${pass} réussis, ${fail} échoués`);
if (fail) { console.log(fails.map(f => ' ✗ ' + f).join('\n')); process.exit(1); }
