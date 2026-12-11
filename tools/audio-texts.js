/* Liste toutes les phrases et tous les mots anglais que l'appli peut faire écouter.
   Sortie : JSON [{id, text, kind}] sur la sortie standard (kind : s = phrase, w = mot).
   Utilisé par tools/gen_audio.py et par les tests (chaque phrase affichée doit avoir son fichier). */
'use strict';
const path = require('path');
const D = require(path.join(__dirname, '../js/data.js'));
const E = require(path.join(__dirname, '../js/engine.js'));
const A = require(path.join(__dirname, '../js/audio.js'));
const V = require(path.join(__dirname, '../js/verbs.js'));
const LX = require(path.join(__dirname, '../js/lexicon.js'));
const TN = require(path.join(__dirname, '../js/tenses.js'));
const SC = require(path.join(__dirname, '../js/scenarios.js'));
const PX = require(path.join(__dirname, '../js/pictures.js'));
const CT = require(path.join(__dirname, '../js/catalog.js'));
const VD = require(path.join(__dirname, '../js/videos.js'));
const PR = require(path.join(__dirname, '../js/pron.js'));

// Phrase du test audio (js/app.js, TEST_PHRASE).
const UI_PHRASES = ['Hello! Can you hear me?'];
// Phrases que l'interface propose à l'écoute (mêmes règles que js/app.js).
function sentencesOf(it) {
  if (!it.en) return [];
  const a = E.answersOf(it.en);
  if (it.k === 'gap') return a.slice(0, 3).map(f => it.s.replace('___', f));
  return a.slice(0, 3);
}
function collect() {
  const sent = [];
  for (const it of D.ITEMS) sent.push(...sentencesOf(it));
  for (const it of D.TEST) sent.push(...sentencesOf(it));
  for (const t of Object.values(D.TAGS)) for (const [en] of t.ex) sent.push(en);
  sent.push(...UI_PHRASES);
  const words = [];
  for (const s of sent) words.push(...A.wordsOf(s));
  for (const it of D.ITEMS) if (it.d) words.push(...A.wordsOf(it.d));
  const out = [], seen = new Set();
  const add = (text, kind, src) => {
    const id = A.audioId(text);
    if (seen.has(id)) return;
    seen.add(id);
    out.push(src ? { id, text: text.trim(), kind, src } : { id, text: text.trim(), kind });
  };
  sent.forEach(s => add(s, 's'));
  words.forEach(w => add(w === 'i' ? 'I' : w, 'w'));
  // Formes des verbes (base, prétérit, participe passé) de la rubrique Verbes.
  for (const v of V.VERBS) for (const f of [v.base, v.past, v.pp]) f.split(' / ').forEach(w => add(w, 'w', 'verb'));
  // Vocabulaire, comparaisons de temps, conversations : mots, exemples, expressions, répliques et réponses modèles.
  for (const e of LX.ENTRIES) {
    add(e.w.replace(' someone ', ' you '), e.w.includes(' ') ? 's' : 'w', 'v3');
    for (const s of e.senses) { add(s.ex[0], 's', 'v3'); for (const c of s.col || []) add(c[0], 's', 'v3'); }
  }
  for (const c of TN.LIST) {
    add(c.story.en.replace(' — ', ' '), 's', 'v3');
    for (const m of c.more) add(m[0], 's', 'v3');
    for (const q of c.quiz) add(q.s.replace('___', q.o[q.a]), 's', 'v3');
    for (const k of c.make) add(k.en.split('|')[0], 's', 'v3');
  }
  for (const s of SC.LIST) for (const t of s.turns) { add(t.en, 's', 'v3'); add(t.models.split('|')[0], 's', 'v3'); }
  // Vocabulaire illustré : le mot, ses deux phrases, et chaque mot de ces phrases.
  for (const c of PX.CARDS) { add(c.en, 'w', 'v4'); for (const e of c.ex) { add(e.en, 's', 'v4'); for (const w of A.wordsOf(e.en)) add(w === 'i' ? 'I' : w, 'w', 'v4'); } }
  // V5 : mots et exemples du catalogue par niveaux, mots qui diffèrent entre les deux accents, vidéos (mots-clés, expressions utiles, phrases).
  for (const e of CT.ENTRIES) { add(e.w, e.w.includes(' ') ? 's' : 'w', 'v5'); add(e.ex.en, 's', 'v5'); for (const w of A.wordsOf(e.ex.en)) add(w === 'i' ? 'I' : w, 'w', 'v5'); }
  for (const w of Object.keys(PR.UK)) add(w, 'w', 'v5');
  for (const v of VD.VIDEOS) {
    for (const k of v.keywords.concat(v.useful)) add(k.en.replace('…', ''), k.en.includes(' ') ? 's' : 'w', 'v5');
    for (const c of v.cues) { add(c.en, 's', 'v5'); for (const w of A.wordsOf(c.en)) add(w === 'i' ? 'I' : w, 'w', 'v5'); }
    for (const p of v.points) add(p.model, 's', 'v5');
  }
  return out;
}
if (require.main === module) process.stdout.write(JSON.stringify(collect(), null, 0));
module.exports = { collect, sentencesOf };
