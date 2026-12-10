/* Tests du module audio (sans navigateur) :
   - fonctions pures (clé, identifiant, mots, choix de voix, ordre des moteurs) ;
   - couverture : chaque phrase et chaque mot proposés à l'écoute ont leur fichier MP3 (US et UK) ;
   - comportement du lecteur avec de faux moteurs : démarrage vérifié, repli, erreurs visibles. */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../js/audio.js');
const M = require('../audio/manifest.js');
const { collect } = require('../tools/audio-texts.js');

let pass = 0, fail = 0;
const fails = [];
function ok(cond, name) { if (cond) pass++; else { fail++; fails.push(name); } }
function eq(a, b, name) { ok(JSON.stringify(a) === JSON.stringify(b), `${name} : attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)}`); }

// ---------- fonctions pures ----------
eq(A.audioKey('  Hello,   how are you? '), 'hello, how are you?', 'clé : espaces et casse');
eq(A.audioKey('I’m tired.'), "i'm tired", 'clé : apostrophe typographique et point final');
eq(A.audioId('I am tired.'), A.audioId('i am tired'), 'id : insensible au point final et à la casse');
ok(A.audioId('Are you ready?') !== A.audioId('Are you ready'), 'id : la question garde son point d’interrogation');
ok(/^[0-9a-f]{8}$/.test(A.audioId('x')), 'id : 8 caractères hexadécimaux');
eq(A.audioId('café'), A.audioId('café'.normalize('NFD')), 'id : normalisation Unicode');
eq(A.wordsOf("I'm on holiday, I'm happy!"), ["I'm", 'on', 'holiday', 'happy'], 'mots : ponctuation retirée, sans doublon');
eq(A.rateFor('slow', 1), 0.7, 'vitesse lente');
eq(A.rateFor('normal', 0.9), 0.9, 'vitesse réglée');
eq(A.rateFor('normal', 7), 1, 'vitesse hors limites → normale');
const voices = [{ name: 'Thomas', lang: 'fr-FR', localService: true }, { name: 'Daniel', lang: 'en-GB', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }, { name: 'Zarvox', lang: 'en-US', localService: true }];
eq(A.pickVoice(voices, 'uk').name, 'Daniel', 'voix UK');
eq(A.pickVoice(voices, 'us').name, 'Samantha', 'voix US (voix fantaisie écartée)');
eq(A.pickVoice([{ name: 'Thomas', lang: 'fr-FR' }], 'us'), null, 'pas de voix anglaise');
eq(A.engineOrder('auto', { file: true, claude: true, browser: true }, {}), ['file', 'claude', 'browser'], 'ordre automatique');
eq(A.engineOrder('browser', { file: true, claude: false, browser: true }, {}), ['browser', 'file'], 'préférence puis repli');
eq(A.engineOrder('auto', { file: true, claude: true, browser: true }, { file: 'no_start' }), ['claude', 'browser'], 'moteur défaillant écarté');
ok(A.message('no_voice').includes('voix anglaise'), 'message lisible pour no_voice');

// ---------- couverture des fichiers ----------
const texts = collect();
const ids = new Set(M.ids.split(' '));
const missing = texts.filter(t => !ids.has(t.id));
ok(missing.length === 0, `manifeste : ${missing.length} texte(s) sans audio, ex. ${missing.slice(0, 3).map(t => t.text).join(' / ')} → relancer tools/gen_audio.py`);
eq(M.count, ids.size, 'manifeste : compteur');
// Livraison : chaque paquet annoncé par le manifeste est présent, intact (SHA-256) et découpable.
const delivery = require('../tools/check-audio.js').check();
ok(delivery.errors.length === 0, `paquets audio : ${delivery.errors.slice(0, 3).join(' ; ')}`);
ok(delivery.packs === 32 && delivery.clips > 1000, 'paquets audio : 32 paquets présents');
// Les enregistrements sources (audio/us, audio/uk) ne sont pas dans l'archive de livraison : on ne les contrôle que s'ils sont là.
const HAS_SRC = Object.keys(M.voices).every(acc => fs.existsSync(path.join(__dirname, '..', 'audio', acc)));
if (!HAS_SRC) console.log(' · enregistrements sources absents (archive de livraison) : contrôle des paquets seulement');
for (const acc of HAS_SRC ? Object.keys(M.voices) : []) {
  let bad = 0;
  for (const id of ids) {
    const p = path.join(__dirname, '..', 'audio', acc, id + '.mp3');
    let b = null;
    try { b = fs.readFileSync(p); } catch (e) { /* absent */ }
    // MP3 valide : en-tête ID3 ou synchro de trame, et assez long pour contenir du son.
    if (!b || b.length < 2000 || !((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0))) bad++;
  }
  ok(bad === 0, `fichiers ${acc} : ${bad} absent(s) ou invalide(s)`);
  const extra = fs.readdirSync(path.join(__dirname, '..', 'audio', acc)).filter(f => !ids.has(f.replace('.mp3', '')));
  ok(extra.length === 0, `fichiers ${acc} : ${extra.length} fichier(s) orphelin(s)`);
}

// paquets : chaque paquet est exactement la concaténation annoncée par le manifeste
for (const acc of HAS_SRC ? Object.keys(M.voices) : []) {
  let bad = 0, n = 0;
  for (const [c, list] of Object.entries(M.packs[acc])) {
    const pack = fs.readFileSync(path.join(__dirname, '..', 'audio', `${acc}-${c}.mp3`));
    let off = 0;
    for (const e of list.split(',')) {
      const [id, len] = e.split(':');
      const src = fs.readFileSync(path.join(__dirname, '..', 'audio', acc, id + '.mp3'));
      if (!pack.subarray(off, off + +len).equals(src)) bad++;
      off += +len; n++;
    }
    if (off !== pack.length) bad++;
  }
  ok(bad === 0 && n > ids.size * 0.85 && n <= ids.size, `paquets ${acc} : ${bad} écart(s) avec les fichiers sources (${n} entrées) → relancer tools/pack_audio.py`);
}

// toutes les phrases sont livrées dans les deux accents (seuls des mots isolés douteux peuvent être retirés)
{
  const inPack = acc => new Set(Object.values(M.packs[acc]).flatMap(l => l.split(',').map(e => e.split(':')[0])));
  const us = inPack('us'), uk = inPack('uk');
  const lost = texts.filter(t => t.kind === 's' && !(us.has(t.id) && uk.has(t.id)));
  ok(lost.length === 0, `paquets : ${lost.length} phrase(s) absente(s)`);
  eq(ids.size * 2 - us.size - uk.size, M.withheld, 'paquets : nombre de mots retirés');
}

// ---------- lecteur avec de faux moteurs ----------
function fakeWindow(o = {}) {
  const w = { played: [], spoken: [] };
  w.Audio = function () {
    const el = this;
    let pending = null; // lecture demandée, pas encore démarrée
    el.play = () => {
      w.played.push({ src: el.src, rate: el.playbackRate });
      if (o.file === 'slow') {
        // Comme un vrai navigateur : une nouvelle lecture annule la précédente (AbortError).
        if (pending) { clearTimeout(pending.timer); pending.reject({ name: 'AbortError' }); }
        return new Promise((res, rej) => {
          const me = { reject: rej };
          me.timer = setTimeout(() => { pending = null; res(); el.onplaying && el.onplaying(); setTimeout(() => { el.ended = true; el.onended && el.onended(); }, 10); }, 40);
          pending = me;
        });
      }
      if (o.file === 'reject') return Promise.reject({ name: 'NotAllowedError' });
      if (o.file === 'error') { setTimeout(() => { el.error = { code: 4 }; el.onerror && el.onerror(); }, 5); return new Promise(() => {}); }
      if (o.file === 'silent') return Promise.resolve(); // ni « playing » ni erreur
      setTimeout(() => { el.onplaying && el.onplaying(); setTimeout(() => { el.ended = true; el.onended && el.onended(); }, 10); }, 5);
      return Promise.resolve();
    };
    el.pause = () => {};
  };
  if (o.synth) {
    const vs = o.voices || [];
    w.SpeechSynthesisUtterance = function (t) { this.text = t; };
    w.speechSynthesis = {
      speaking: false, pending: false, paused: false,
      getVoices: () => vs, addEventListener() {}, cancel() {}, resume() {},
      speak(u) {
        w.spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.name, rate: u.rate });
        if (o.synth === 'fail') setTimeout(() => u.onerror && u.onerror({ error: 'synthesis-failed' }), 5);
        else if (o.synth === 'ok') setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 10); }, 5);
      }
    };
  }
  return w;
}
const man = { voices: { us: { name: 'US' }, uk: { name: 'UK' } }, ids: [A.audioId('I am tired.')].join(' ') };

(async () => {
  // 1. fichier présent : lecture confirmée par « playing », bon accent, bonne vitesse
  let w = fakeWindow();
  let P = A.createPlayer({ window: w, manifest: man, base: 'audio/' });
  P.timeouts.file = 200;
  let states = [];
  P.on(s => states.push(s));
  let r = await P.play('I am tired.', { accent: 'uk', speed: 'slow' });
  ok(r.ok && r.engine === 'file', 'fichier : lecture confirmée');
  ok(w.played[0] && w.played[0].src === 'audio/uk/' + A.audioId('I am tired.') + '.mp3', 'fichier : accent UK');
  eq(w.played[0] && w.played[0].rate, 0.7, 'fichier : vitesse lente');
  ok(states.some(s => s.loading) && states.some(s => s.playing && s.engine === 'file'), 'état : « en attente » puis « en lecture »');
  await r.ended;
  ok(!P.state().playing, 'état : fin de lecture');

  // 2. texte sans fichier, voix du navigateur OK (voix UK choisie)
  w = fakeWindow({ synth: 'ok', voices: [{ name: 'Daniel', lang: 'en-GB' }, { name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man });
  r = await P.play('This sentence has no file.', { accent: 'uk' });
  ok(r.ok && r.engine === 'browser', 'navigateur : utilisé quand il n’y a pas de fichier');
  eq(w.spoken[0] && [w.spoken[0].voice, w.spoken[0].lang], ['Daniel', 'en-GB'], 'navigateur : voix et langue UK');

  // 3. fichier en échec → repli sur le navigateur, échec noté
  w = fakeWindow({ file: 'error', synth: 'ok', voices: [{ name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man });
  r = await P.play('I am tired.');
  ok(r.ok && r.engine === 'browser' && r.tried[0].engine === 'file', 'repli : fichier en échec → navigateur');
  ok(!P.broken.file, 'repli : un seul fichier introuvable ne désactive pas les enregistrements');
  r = await P.play('I am tired.');
  ok(r.ok && P.broken.file, 'repli : deux échecs de suite → enregistrements mis de côté pour la session');
  r = await P.play('I am tired.');
  ok(r.ok && r.tried.length === 0 && r.engine === 'browser', 'repli : on ne réessaie plus le moteur défaillant');

  // 4. le fichier ne démarre jamais → délai dépassé, repli
  w = fakeWindow({ file: 'silent', synth: 'ok', voices: [{ name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man });
  P.timeouts.file = 60;
  r = await P.play('I am tired.');
  ok(r.ok && r.engine === 'browser' && r.tried[0].code === 'no_start', 'vérification : sans « playing », la lecture n’est pas comptée');

  // 5. aucune voix anglaise (le bug d'origine) → erreur visible, pas de silence muet
  w = fakeWindow({ synth: 'none', voices: [{ name: 'Thomas', lang: 'fr-FR' }] });
  P = A.createPlayer({ window: w, manifest: man });
  r = await P.play('No file and no English voice.');
  ok(!r.ok && r.code === 'no_voice', 'aucune voix anglaise : code no_voice');
  ok(P.state().error && /voix anglaise/.test(P.state().error.text), 'aucune voix anglaise : message affichable');
  eq(w.spoken.length, 0, 'aucune voix anglaise : on n’envoie rien de muet');

  // 6. synthèse qui échoue (synthesis-failed, constaté dans Chromium sans voix)
  w = fakeWindow({ synth: 'fail', voices: [{ name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man });
  r = await P.play('Synthesis fails here.');
  ok(!r.ok && r.code === 'failed' && P.state().error, 'synthèse en échec : erreur remontée');

  // 7. voix Claude : démarrage signalé par onState, accent ignoré, vitesse bornée
  w = fakeWindow();
  P = A.createPlayer({ window: w, manifest: man });
  let cb = null, calls = [];
  P.setTts({ onState: f => { cb = f; return () => {}; }, speak: (t, o) => { calls.push(o); setTimeout(() => cb({ state: 'speaking' }), 5); return new Promise(res => setTimeout(() => { cb({ state: 'idle', reason: 'completed' }); res(); }, 20)); }, stop() {} });
  r = await P.play('Claude speaks this.', { speed: 'slow' });
  ok(r.ok && r.engine === 'claude', 'voix Claude : lecture confirmée');
  ok(calls[0] && calls[0].language === 'en' && calls[0].rate === 0.7, 'voix Claude : langue et vitesse');

  // 8. voix Claude refusée → retirée, repli
  w = fakeWindow({ synth: 'ok', voices: [{ name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man });
  P.setTts({ onState: () => () => {}, speak: () => Promise.reject({ code: 'not_granted' }), stop() {} });
  r = await P.play('Not granted.');
  ok(r.ok && r.engine === 'browser' && !P.available().claude, 'voix Claude refusée : retirée puis repli');

  // 9. moteur forcé (test audio) : pas de repli
  w = fakeWindow({ synth: 'fail', voices: [{ name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man });
  r = await P.play('I am tired.', { only: 'browser' });
  ok(!r.ok && w.played.length === 0, 'test d’un moteur : pas de repli caché');

  // 10. aucun moteur
  P = A.createPlayer({ window: {}, manifest: null });
  r = await P.play('Hello');
  ok(!r.ok && r.code === 'no_engine' && !P.any(), 'aucun moteur : signalé');

  // 11. nouvelle lecture pendant la précédente : la première est annulée
  w = fakeWindow({ file: 'silent', synth: 'ok', voices: [{ name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man });
  P.timeouts.file = 80;
  const p1 = P.play('I am tired.');
  const p2 = P.play('Second sentence.');
  const [a1, a2] = await Promise.all([p1, p2]);
  ok(!a1.ok && a1.code === 'aborted' && a2.ok, 'lecture remplacée : la première est abandonnée sans erreur affichée');

  // 12. deux clics rapides sur deux phrases enregistrées : la seconde est confirmée par les fichiers, sans repli
  const man2 = { voices: { us: {}, uk: {} }, ids: [A.audioId('I am tired.'), A.audioId('Are you hungry?')].join(' ') };
  w = fakeWindow({ file: 'slow', synth: 'fail', voices: [{ name: 'Alex', lang: 'en-US' }] });
  P = A.createPlayer({ window: w, manifest: man2 });
  P.timeouts.file = 300;
  const q1 = P.play('I am tired.');
  const q2 = P.play('Are you hungry?');
  const [b1, b2] = await Promise.all([q1, q2]);
  ok(!b1.ok && b1.code === 'aborted', 'deux clics rapides : la première lecture est abandonnée');
  ok(b2.ok && b2.engine === 'file' && b2.tried.length === 0, 'deux clics rapides : la seconde est confirmée sans repli');
  ok(!P.state().error && !P.broken.file, 'deux clics rapides : aucune erreur, moteur conservé');

  console.log(`${pass} réussis, ${fail} échoués`);
  if (fail) { console.log(fails.map(f => ' ✗ ' + f).join('\n')); process.exit(1); }
})();
