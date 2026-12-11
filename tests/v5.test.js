/* Pack V5 : accent américain / britannique (prononciation écrite, voix annoncée), catalogue par niveaux A0 à C1
   (contenu, filtres, pas de doublon, anciens profils), vidéos (données, droits, correction par points-clés). */
'use strict';
const fs = require('fs'), path = require('path');
const AK = require('../js/audio.js'), Pron = require('../js/pron.js'), CT = require('../js/catalog.js'), VD = require('../js/videos.js');
const VB = require('../js/verbs.js'), LX = require('../js/lexicon.js'), PX = require('../js/pictures.js'), DC = require('../js/dict.js'), CD = require('../js/cards.js');
const TEXTS = require('../tools/audio-texts.js').collect();
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log(' ✗ ' + n); } };
const AR = /[؀-ۿ]/, hasAudio = new Set(TEXTS.map(t => t.id));

// ---------- A. accent
ok(AK.playedAccent('en-GB') === 'uk' && AK.playedAccent('en_GB') === 'uk', 'une voix en-GB est annoncée britannique');
ok(AK.playedAccent('en-US') === 'us' && AK.playedAccent('en_US') === 'us', 'une voix en-US est annoncée américaine');
ok(AK.playedAccent('en-AU') === null && AK.playedAccent('en-IN') === null && AK.playedAccent('') === null, 'une autre voix anglaise n’est annoncée ni américaine ni britannique');
const vv = AK.voicesByAccent([{ name: 'Samantha', lang: 'en-US' }, { name: 'Daniel', lang: 'en-GB' }, { name: 'Karen', lang: 'en-AU' }, { name: 'Thomas', lang: 'fr-FR' }]);
ok(vv.us.length === 1 && vv.uk.length === 1 && vv.other.length === 1, 'les voix du navigateur sont rangées par accent, sans les voix non anglaises');
for (const w of ['water', 'schedule', "can't", 'tomato', 'either']) {
  const us = Pron.pronounce(w, 'us'), uk = Pron.pronounce(w, 'uk');
  ok(us && uk && us.fr !== uk.fr && uk.variant && !us.variant, `${w} : l’aide écrite change avec l’accent`);
  ok(uk && AR.test(uk.ar) && us && AR.test(us.ar), `${w} : aide en lettres arabes dans les deux accents`);
  ok(Pron.differs(w), `${w} : signalé comme différent entre les deux accents`);
  ok(hasAudio.has(AK.audioId(w)), `${w} : enregistré`);
}
{ const us = Pron.pronounce('work', 'us'), uk = Pron.pronounce('work', 'uk');
  ok(us && uk && us.fr === uk.fr && !uk.variant && !Pron.differs('work'), 'work : aucune différence inventée entre les deux accents'); }
ok(Object.keys(Pron.UK).length >= 20 && Object.keys(Pron.UK).length < 60, 'liste britannique courte et relue (pas de variation forcée)');
for (const w of Object.keys(Pron.UK)) { ok(Pron.PRON[w], `${w} : a aussi une prononciation de base`); ok(hasAudio.has(AK.audioId(w)), `${w} : enregistré dans les deux voix`); }
{ const s = Pron.pronounce('I drink water', 'uk'); ok(s && s.variant, 'une phrase qui contient un mot différent est marquée britannique'); }

// ---------- B. catalogue par niveaux
ok(CT.SKIPPED.length === 0, 'aucune entrée écartée : ' + CT.SKIPPED.join(' ; '));
ok(CT.ENTRIES.length >= 380, 'premier lot relu : ' + CT.ENTRIES.length + ' mots');
ok(new Set(CT.ENTRIES.map(e => e.id)).size === CT.ENTRIES.length, 'identifiants uniques');
ok(new Set(CT.ENTRIES.map(e => e.card)).size === CT.ENTRIES.length, 'une carte de révision par entrée, jamais partagée');
const C = CT.counts();
for (const l of CT.LEVELS) ok(C.level[l] > 0, `niveau ${l} : ${C.level[l] || 0} mots`);
for (const p of Object.keys(CT.POS)) ok(C.pos[p] > 0, `catégorie ${CT.POS[p][0]} : ${C.pos[p] || 0} mots`);
for (const t of Object.keys(CT.TOPICS)) ok(C.topic[t] > 0, `thème ${CT.TOPICS[t]} : ${C.topic[t] || 0} mots`);
for (const e of CT.ENTRIES) {
  ok(!CT.validate(e), `${e.id} : entrée valide (${CT.validate(e)})`);
  ok(e.fr && !AR.test(e.fr) && AR.test(e.ar), `${e.id} : français et arabe`);
  ok(e.ex.en && e.ex.fr && AR.test(e.ex.ar), `${e.id} : exemple traduit`);
  if (e.ex.src === 'catalogue') ok(e.ex.en.toLowerCase().includes(e.w.toLowerCase()), `${e.id} : l’exemple écrit pour le catalogue contient le mot`);
  ok(hasAudio.has(AK.audioId(e.w)) && hasAudio.has(AK.audioId(e.ex.en)), `${e.id} : mot et exemple enregistrés`);
  ok(e.levelSrc && /proposition/.test(e.levelSrc), `${e.id} : le niveau est présenté comme une proposition`);
  // Chaque entrée renvoie vers une fiche qui existe déjà : rien n'est recopié.
  const [type, key] = [e.card.slice(0, e.card.indexOf(':')), e.card.slice(e.card.indexOf(':') + 1)];
  ok(type === 'verb' ? VB.VERBS.some(v => v.base === key) : type === 'lex' ? !!LX.sense(key) : type === 'pic' ? !!PX.get(key) : type === 'word', `${e.id} : carte ${e.card} existante`);
}
// LEX-01 à LEX-04
const names = l => l.map(e => e.w);
{ const l = CT.search({ level: 'A1', pos: 'adv' }); ok(l.length >= 10 && l.every(e => e.level === 'A1' && e.pos === 'adv') && names(l).includes('often') && names(l).includes('always'), 'A1 + adverbes : ' + l.length); }
{ const l = CT.search({ level: 'B1', pos: 'adj' }); ok(l.length >= 3 && l.every(e => e.level === 'B1' && e.pos === 'adj') && names(l).includes('reliable'), 'B1 + adjectifs : ' + names(l).join(', ')); }
{ const l = CT.search({ level: 'A2', pos: 'v' }); ok(l.length >= 30 && l.every(e => e.level === 'A2' && e.pos === 'v'), 'A2 + verbes : ' + l.length); }
{ const l = CT.search({ topic: 'it' }); ok(l.length >= 60 && l.every(e => e.topics.includes('it')) && names(l).includes('deploy') && !names(l).includes('beach'), 'thème Travail IT : ' + l.length); }
{ const l = CT.search({ level: 'C1' }); ok(l.length >= 6 && names(l).includes('trade-off'), 'C1 : ' + names(l).join(', ')); }
ok(names(CT.search({ q: 'souvent' })).includes('often') && names(CT.search({ q: 'كثير' })).includes('often') && names(CT.search({ q: 'OFT' })).includes('often'), 'recherche en français, en arabe et en anglais');
ok(CT.search({ q: 'zzzz' }).length === 0, 'recherche sans résultat');
{ const l = CT.search({ sort: 'az' }); ok(l.every((e, i) => !i || l[i - 1].w.localeCompare(e.w) <= 0), 'tri alphabétique'); }
{ const l = CT.search({}); ok(l.every((e, i) => !i || CT.LEVELS.indexOf(l[i - 1].level) <= CT.LEVELS.indexOf(e.level)), 'tri par niveau'); }
// LEX-05 : work verbe et work nom sont deux sens distincts
{ const v = CT.get('work|v'), n = CT.get('work|n');
  ok(v && n && v.card !== n.card && v.fr !== n.fr && v.ex.en !== n.ex.en, 'work : le verbe et le nom ont chacun leur sens, leur exemple et leur carte');
  ok(v.card === 'verb:work', 'work (verbe) réutilise la carte du verbe existant'); }
for (const w of ['answer', 'call', 'watch', 'update', 'book', 'report']) { const l = CT.ENTRIES.filter(e => e.w === w); ok(l.length === 2 && l[0].card !== l[1].card, `${w} : deux natures, deux cartes`); }
// LEX-06 : aucun doublon avec ce qui existait
const OLD50 = ['be', 'have', 'do', 'go', 'get', 'make', 'take', 'come', 'see', 'know', 'want', 'like', 'need', 'work', 'live', 'speak', 'read', 'write', 'eat', 'drink', 'buy', 'pay', 'find', 'give', 'think', 'say', 'tell', 'call', 'send', 'meet', 'leave', 'begin', 'understand', 'use', 'open', 'wait', 'listen', 'look', 'start', 'finish'];
for (const b of OLD50) { const e = CT.get(b + '|v'); ok(e && e.card === 'verb:' + b, `${b} : le verbe du catalogue pointe vers la carte verbe d’origine`); }
for (const c of PX.CARDS) { const e = CT.ENTRIES.find(x => x.pic === c.id); ok(e && e.card === 'pic:' + c.id, `${c.id} : le mot illustré garde sa carte image`); }
for (const e of CT.ENTRIES.filter(x => x.pos === 'expr' && x.lex)) ok(/^lex:/.test(e.card), `${e.id} : l’expression garde sa carte de vocabulaire`);
// Un mot déjà enregistré depuis le dictionnaire reste la même carte.
{ const r = DC.lookup('often', 'I often take the bus.', 1); ok(r.card === CT.get('often|adv').card, 'often : même carte depuis le dictionnaire et depuis le catalogue'); }
// Ancien profil : la progression existante est lue telle quelle par le catalogue.
{ const S = { cards: {} }; CD.toggleFav(S, 'verb:work'); CD.setStatus(S, 'pic:apple', 'known'); CD.schedule(S, 'lex:' + LX.ENTRIES[0].senses[0].id);
  ok(CD.isFav(S, CT.get('work|v').card) && CD.status(S, CT.ENTRIES.find(e => e.pic === 'apple').card) === 'known', 'favori et statut d’avant la V5 visibles dans le catalogue');
}
ok(!/10 ?000/.test(fs.readFileSync(path.join(ROOT, 'js/catalog.js'), 'utf8')), 'aucune promesse de volume gonflé');

// ---------- C. vidéos
ok(VD.VIDEOS.length === 3, '3 vidéos originales');
for (const v of VD.VIDEOS) {
  ok(!VD.validate(v), `${v.id} : données valides (${VD.validate(v)})`);
  ok(v.rights === 'original' && /originale/.test(VD.RIGHTS[v.rights]), `${v.id} : statut des droits renseigné`);
  ok(/synthèse/.test(v.voice) && v.accent === 'us', `${v.id} : voix de synthèse américaine annoncée`);
  for (const f of [v.src, v.poster]) ok(fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).size > 5000, `${v.id} : fichier ${f} présent`);
  const b = fs.readFileSync(path.join(ROOT, v.src));
  ok(b.slice(4, 8).toString() === 'ftyp' && b.length < 1500000, `${v.id} : vrai fichier MP4, léger`);
  ok(b.indexOf('moov') < b.indexOf('mdat'), `${v.id} : index en tête de fichier (lecture immédiate)`);
  ok(v.dur > 10 && v.dur < 90, `${v.id} : durée ${v.dur} s`);
  ok(v.cues.every((c, i) => c.t1 > c.t0 && (!i || c.t0 > v.cues[i - 1].t1) && c.t1 < v.dur), `${v.id} : repères des phrases cohérents`);
  ok(v.cues.every(c => AR.test(c.ar) && c.fr) && v.keywords.every(k => AR.test(k.ar)), `${v.id} : phrases et mots-clés traduits`);
  ok(v.keywords.length >= 3 && v.keywords.length <= 5, `${v.id} : 3 à 5 mots-clés`);
  for (const k of v.keywords.concat(v.useful)) ok(hasAudio.has(AK.audioId(k.en.replace('…', ''))), `${v.id} : « ${k.en} » enregistré`);
  for (const c of v.cues) ok(hasAudio.has(AK.audioId(c.en)), `${v.id} : phrase enregistrée pour la version audio`);
  for (const k of v.keywords) ok(v.script.toLowerCase().includes(k.en.toLowerCase().replace(/s$/, '')) || /roll|look/.test(k.en), `${v.id} : le mot-clé « ${k.en} » est dans la vidéo`);
  // Le texte complet valide tous les points, sans contresens ; il est reconnu comme recopié.
  const full = VD.analyse(v, v.script);
  ok(full.points.every(p => p.found) && !full.errors.length && full.copied, `${v.id} : le texte de la vidéo valide tous ses points-clés`);
  ok(full.grid.english_language === 'none' && full.grid.delivery === 'none', `${v.id} : ni l’anglais ni l’oral ne sont notés par le moteur local`);
  // Chaque phrase modèle ne valide que son point.
  for (const p of v.points) { const r = VD.analyse(v, p.model + ' ' + p.model); ok(r.points.find(x => x.id === p.id).found, `${v.id}/${p.id} : phrase modèle reconnue`); }
  const empty = VD.analyse(v, 'yes ok');
  ok(!empty.enough && Object.values(empty.grid).every(g => g === 'none'), `${v.id} : réponse trop courte → non évalué, pas de zéro`);
  const off = VD.analyse(v, 'I like football and my favourite food is pizza with my family on Sunday evening.');
  ok(off.enough && off.points.every(p => !p.found) && !off.errors.length && off.grid.main_idea === 'todo', `${v.id} : résumé hors sujet → à travailler, aucun fait inventé`);
  for (const q of v.questions) ok(q.o.length === 3 && q.why, `${v.id} : question complète`);
}
const A1 = VD.get('a1-new-job'), A2 = VD.get('a2-lost-keys'), B1 = VD.get('b1-login-bug');
const found = r => r.points.filter(p => p.found).map(p => p.id).join(',');
// VID-05 : la reformulation n'est pas pénalisée
{ const r = VD.analyse(A1, 'Alex just started. Her office is small and it is in the city center. She goes there by bus every day. She has a meeting at 10, then she will phone a friend.');
  ok(found(r) === 'new,office,bus,meeting,call' && !r.errors.length && r.grid.main_idea === 'ok' && r.grid.key_details === 'ok', 'A1 : résumé reformulé entièrement validé (' + found(r) + ')'); }
{ const r = VD.analyse(B1, 'The login page had a bug. Not all users were affected. She checked the logs: it started after a new release. They reverted it in staging and it worked. She will write a patch and a colleague will check it.');
  ok(r.points.every(p => p.found) && r.grid.sequence === 'ok', 'B1 : synonymes techniques acceptés (' + found(r) + ')'); }
// VID-06 : contresens signalé seulement sur un point validé
{ const r = VD.analyse(A1, 'Alex is new. She takes the train to her office every morning. She has a meeting at nine.');
  ok(r.errors.map(e => e.point).join() === 'bus,meeting' && !r.points.find(p => p.id === 'bus').found && r.grid.key_details !== 'ok', 'A1 : train au lieu de bus, neuf au lieu de dix → contresens signalés'); }
{ const r = VD.analyse(A2, 'Yesterday she lost her keys. Her sister called. The keys were in her bag. She was late.');
  ok(r.errors.some(e => e.point === 'brother') && r.errors.some(e => e.point === 'coffee'), 'A2 : mauvaise personne et mauvais endroit signalés'); }
{ const r = VD.analyse(A2, 'She looked in her bag and on her desk. Then her brother told her to look in the kitchen and the keys were near the coffee machine. She was late for work yesterday.');
  ok(!r.errors.length && r.points.every(p => p.found), 'A2 : citer le sac comme endroit fouillé n’est pas un contresens'); }
{ const r = VD.analyse(A1, 'She is busy with the news in her big house and she likes her job a lot.'); ok(!r.points.find(p => p.id === 'bus').found, 'busy ne valide pas bus'); }
// Ordre : jugé seulement pour un récit
ok(VD.analyse(A1, 'She will call a friend after the meeting at ten. She takes the bus. She is new at the office downtown.').grid.sequence === 'none', 'A1 (présentation) : l’ordre n’est pas jugé');
{ const r = VD.analyse(A2, 'She was late for work. The keys were next to the coffee machine. Her brother said to check the kitchen. Yesterday she could not find her keys.');
  ok(r.grid.sequence !== 'ok' && r.grid.sequence !== 'none', 'A2 (récit) raconté à l’envers : ordre ' + r.grid.sequence); }
// Français accepté pour la compréhension, arabe non vérifiable sans Claude
{ const r = VD.analyse(A1, 'Elle est nouvelle au bureau, elle prend le bus et elle a une réunion à dix heures.'); ok(r.lang === 'fr' && r.grid.main_idea === 'ok' && r.grid.english_language === 'none', 'résumé en français : compréhension vérifiée, anglais non évalué'); }
{ const r = VD.analyse(A1, 'هي جديدة في المكتب وتركب الحافلة كل صباح ولديها اجتماع'); ok(r.lang === 'ar' && r.unverifiable && Object.values(r.grid).every(g => g === 'none'), 'résumé en arabe sans Claude : non évalué, dit clairement'); }
// Après relecture par Claude, la grille se recalcule ; l'oral reste non évalué
{ const r = VD.analyse(A1, 'Alex is new and she has a meeting at ten and she go by bus', { oral: true }); r.language = 'part'; VD.grade(A1, r);
  ok(r.grid.english_language === 'part' && r.grid.delivery === 'none' && r.oral, 'réponse dictée : l’anglais peut être relu, la prononciation n’est jamais notée'); }
ok(VD.CANDIDATES.every(c => /^https:\/\//.test(c.url) && c.status === 'à étudier') && !VD.VIDEOS.some(v => /^https?:/.test(v.src)), 'sources externes listées comme candidates, aucune intégrée');
ok(!/transcript.*fetch|youtube\.com\/api|timedtext/i.test(fs.readFileSync(path.join(ROOT, 'js/videos.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8')), 'aucune récupération de sous-titres tiers dans le code');

console.log(`${pass} réussis, ${fail} échoués (V5 : accent, niveaux, vidéos)`);
process.exit(fail ? 1 : 0);
