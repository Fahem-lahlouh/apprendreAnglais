/* Lecture audio : plusieurs moteurs, chaque lecture est vérifiée.
   Ordre en mode automatique :
     1. enregistrements MP3 intégrés (paquets audio/us-*.mp3 et audio/uk-*.mp3), générés hors ligne ;
        c'est la voie la plus fiable ;
     2. voix Claude (capacité tts, seulement dans l'artefact Claude) ;
     3. voix du navigateur (speechSynthesis).
   Une lecture n'est déclarée réussie que si le moteur signale qu'elle a démarré
   (événement « playing », état « speaking » ou « start »). Sinon on passe au moteur suivant,
   et si aucun ne démarre, l'interface affiche un message clair au lieu de rester muette.
   Limite connue : une page web ne peut pas savoir si le volume de l'appareil est coupé ;
   le test audio demande donc à l'utilisateur de confirmer qu'il a entendu. */
(function (root, factory) {
  const A = factory();
  if (typeof module === 'object' && module.exports) module.exports = A;
  else root.AudioKit = A;
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

// ---------- fonctions pures (testées sous Node) ----------
function audioKey(text) {
  return String(text == null ? '' : text).normalize('NFC')
    .replace(/[‘’ʼ`]/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ').trim()
    .replace(/[\s.!…,;:]+$/, '').trim()
    .toLowerCase();
}
function utf8(str) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
  return Buffer.from(str, 'utf8');
}
// FNV-1a 32 bits sur l'UTF-8 de la clé : nom de fichier stable et court.
function audioId(text) {
  const b = utf8(audioKey(text));
  let h = 0x811c9dc5;
  for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
// Mots d'une phrase, pour les boutons « mot par mot » (sans doublon, ponctuation retirée).
function wordsOf(text) {
  const out = [], seen = new Set();
  for (const raw of String(text || '').split(/\s+/)) {
    const w = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (!w) continue;
    const k = w.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k); out.push(w);
  }
  return out;
}
const RATES = { slow: 0.7, normal: 1 };
function rateFor(speed, base) {
  if (speed === 'slow') return RATES.slow;
  const r = +base;
  return r >= 0.7 && r <= 1.5 ? r : RATES.normal;
}
// Choix d'une voix du navigateur pour un accent : même région d'abord, voix locales de préférence.
function pickVoice(voices, accent) {
  const en = (voices || []).filter(v => /^en([-_]|$)/i.test(v.lang || ''));
  if (!en.length) return null;
  const region = accent === 'uk' ? /^en[-_](GB|UK)/i : /^en[-_]US/i;
  const score = v => (region.test(v.lang) ? 4 : 0) + (v.localService ? 1 : 0) + (/natural|neural|premium|enhanced|google/i.test(v.name || '') ? 2 : 0) + (/compact|eloquence|novelty|bad news|bells|bubbles|jester|organ|trinoids|whisper|zarvox|albert|bahh|boing|cellos|deranged|hysterical|superstar|wobble/i.test(v.name || '') ? -6 : 0);
  return en.slice().sort((a, b) => score(b) - score(a))[0];
}
// Ordre des moteurs à essayer, selon la préférence et ce qui a échoué pendant la session.
// Région d'une voix du navigateur → 'us', 'uk', ou null quand ce n'est ni l'un ni l'autre (en-AU, en-IN, inconnue…).
function playedAccent(lang) { return /^en[-_](GB|UK)/i.test(lang || '') ? 'uk' : /^en[-_]US/i.test(lang || '') ? 'us' : null; }
// Voix du navigateur disponibles par accent : { us: [noms], uk: [noms], other: [noms] }.
function voicesByAccent(voices) {
  const out = { us: [], uk: [], other: [] };
  for (const v of voices || []) if (/^en([-_]|$)/i.test(v.lang || '')) out[playedAccent(v.lang) || 'other'].push(v.name + ' (' + v.lang + ')');
  return out;
}
function engineOrder(pref, avail, broken) {
  const all = ['file', 'claude', 'browser'];
  const ok = e => avail[e] && !(broken && broken[e]);
  if (pref && pref !== 'auto') return [pref].concat(all.filter(e => e !== pref)).filter(ok);
  return all.filter(ok);
}
const MESSAGES = {
  no_engine: "Aucun moyen de lire l'audio n'est disponible sur cet appareil.",
  no_voice: "Ton navigateur n'a pas de voix anglaise installée.",
  not_allowed: "Le navigateur a bloqué le son. Touche à nouveau le bouton.",
  no_start: "La lecture n'a pas démarré.",
  missing: "L'enregistrement n'a pas pu être chargé.",
  local_file: "La page est ouverte comme un simple fichier : le navigateur bloque le chargement des enregistrements. Ouvre l'appli en ligne, ou lance « npm start » puis http://localhost:8080.",
  network: "L'enregistrement n'a pas pu être chargé (connexion ?).",
  not_granted: "La voix Claude est désactivée pour cette page.",
  busy: "La voix Claude est occupée (dictée en cours).",
  rate_limited: "La voix Claude est très sollicitée, réessaie dans un instant.",
  failed: "La synthèse vocale a échoué."
};
function message(code) { return MESSAGES[code] || MESSAGES.failed; }

// ---------- lecteur (navigateur) ----------
function createPlayer(opts) {
  const win = opts.window || (typeof window !== 'undefined' ? window : null);
  const manifest = opts.manifest || null;
  const base = opts.base || 'audio/';
  const ids = new Set(manifest && manifest.ids ? String(manifest.ids).split(' ') : []);
  const synth = win && win.speechSynthesis && typeof win.SpeechSynthesisUtterance === 'function' ? win.speechSynthesis : null;
  const listeners = new Set();
  const P = {
    tts: null, broken: {}, fails: {}, direct: true, current: null, last: null, lastError: null,
    log: [], // journal des dernières lectures : {engine, ok, code, ms, text}
    timeouts: { file: 5000, claude: 9000, browser: 3500 }
  };
  let el = null, utter = null, token = 0, cancelledAt = 0, fileGen = 0, voicesReady = null, ttsUnsub = null, ttsState = 'idle', ttsWaiter = null;

  const emit = () => listeners.forEach(f => { try { f(P.state()); } catch (e) { /* écouteur fautif */ } });
  P.on = f => { listeners.add(f); return () => listeners.delete(f); };
  // loading : lecture demandée, pas encore confirmée ; playing : le moteur a signalé le démarrage.
  P.state = () => ({ playing: !!(P.current && P.current.engine), loading: !!(P.current && !P.current.engine), text: P.current && P.current.text, speed: P.current && P.current.speed, engine: P.current && P.current.engine, error: P.lastError });
  P.hasFile = (text, accent) => { const id = audioId(text); return ids.has(id) && (!usePacks || !accent || !!locate(accent, id)); };
  P.fileCount = () => ids.size;
  P.voices = () => synth ? synth.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang || '')) : [];
  P.available = () => ({ file: ids.size > 0, claude: !!P.tts, browser: !!synth });
  P.any = () => { const a = P.available(); return a.file || a.claude || a.browser; };
  P.setTts = t => {
    if (ttsUnsub) { try { ttsUnsub(); } catch (e) { /* rien */ } ttsUnsub = null; }
    P.tts = t || null;
    if (t && typeof t.onState === 'function') {
      const u = t.onState(s => { ttsState = s && s.state; if (ttsWaiter) ttsWaiter(s); });
      if (typeof u === 'function') ttsUnsub = u;
    }
    emit();
  };
  const log = entry => { P.log.unshift(Object.assign({ at: Date.now() }, entry)); P.log.length = Math.min(P.log.length, 20); };

  function waitVoices() {
    if (!synth) return Promise.resolve([]);
    if (synth.getVoices().length) return Promise.resolve(synth.getVoices());
    if (!voicesReady) voicesReady = new Promise(res => {
      let done = false;
      const fin = () => { if (!done) { done = true; res(synth.getVoices()); } };
      try { synth.addEventListener('voiceschanged', fin, { once: true }); } catch (e) { /* vieux navigateur */ }
      setTimeout(fin, 1500);
    });
    return voicesReady;
  }
  if (synth) waitVoices();

  function stopAll() {
    if (el) { try { el.pause(); } catch (e) { /* rien */ } }
    if (synth && (synth.speaking || synth.pending)) { try { synth.cancel(); cancelledAt = Date.now(); } catch (e) { /* rien */ } }
    if (P.tts && ttsState !== 'idle' && typeof P.tts.stop === 'function') { try { P.tts.stop(); } catch (e) { /* rien */ } }
  }
  P.stop = () => { token++; stopAll(); if (P.current) { P.current = null; emit(); } };

  // Chaque moteur renvoie une promesse qui se résout dès que la lecture a VRAIMENT démarré
  // ({ended: Promise}) ou qui est rejetée avec {code}.

  // Copie du fichier en mémoire (URL blob:), pour les hôtes qui refusent la lecture directe d'un fichier.
  const blobs = new Map(), packData = new Map(), packIndex = {};
  const usePacks = !!(manifest && manifest.packs);
  function remember(key, blob) {
    const bu = win.URL.createObjectURL(blob);
    blobs.set(key, bu);
    if (blobs.size > 150) { const k = blobs.keys().next().value; try { win.URL.revokeObjectURL(blobs.get(k)); } catch (e) { /* rien */ } blobs.delete(k); }
    return bu;
  }
  // Position d'un enregistrement dans son paquet (manifeste : « id:taille,id:taille… » dans l'ordre).
  function locate(acc, id) {
    const c = id[0], k = acc + '-' + c;
    if (!packIndex[k]) {
      const m = {}; let off = 0;
      for (const e of String((manifest.packs[acc] || {})[c] || '').split(',')) { const [i, n] = e.split(':'); if (i) { m[i] = [off, +n]; off += +n; } }
      packIndex[k] = m;
    }
    return packIndex[k][id] ? { key: k, at: packIndex[k][id] } : null;
  }
  function packBytes(key) {
    if (!packData.has(key)) {
      const p = win.fetch(base + key + '.mp3').then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); });
      packData.set(key, p);
      p.catch(() => packData.delete(key)); // un échec réseau ne doit pas être gardé en mémoire
    }
    return packData.get(key);
  }
  function blobFor(acc, id) {
    const key = acc + '/' + id;
    if (blobs.has(key)) return Promise.resolve(blobs.get(key));
    if (usePacks) {
      const loc = locate(acc, id);
      if (!loc) return Promise.reject(new Error('absent'));
      return packBytes(loc.key).then(buf => blobs.get(key) || remember(key, new win.Blob([buf.slice(loc.at[0], loc.at[0] + loc.at[1])], { type: 'audio/mpeg' })));
    }
    return win.fetch(base + key + '.mp3').then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.blob(); })
      .then(b => blobs.get(key) || remember(key, /audio/.test(b.type) ? b : new win.Blob([b], { type: 'audio/mpeg' })));
  }
  // Charge à l'avance les enregistrements des phrases affichées : au clic, la lecture part tout de suite.
  P.prefetch = (texts, accent) => {
    if (!usePacks || !win.fetch) return;
    const acc = accent === 'uk' ? 'uk' : 'us';
    for (const t of texts || []) { const id = audioId(t); if (ids.has(id)) blobFor(acc, id).catch(() => {}); }
  };

  function viaFile(text, accent, rate, my) {
    const id = audioId(text);
    // En file://, fetch() est bloqué par le navigateur : inutile d'essayer, et le message doit le dire.
    if (win.location && win.location.protocol === 'file:') return Promise.reject({ code: 'local_file' });
    if (!ids.has(id)) return Promise.reject({ code: 'missing' });
    const voices = (manifest.voices || {});
    const acc = voices[accent] ? accent : Object.keys(voices)[0];
    const url = base + acc + '/' + id + '.mp3';
    const canBlob = !!(win.fetch && win.URL && win.URL.createObjectURL && win.Blob);
    if (!el) { el = new win.Audio(); el.preload = 'auto'; }
    return new Promise((resolve, reject) => {
      let started = false, endRes;
      // phase 0 : lecture directe du fichier ; 1 : chargement en mémoire ; 2 : lecture de la copie en mémoire
      let phase = 0;
      const ended = new Promise(r => { endRes = r; });
      // Un seul élément <audio> est réutilisé : une lecture remplacée ne doit plus toucher
      // aux écouteurs de la suivante (sinon deux clics rapides annulent la confirmation du second).
      const g = ++fileGen, mine = () => g === fileGen;
      const clean = () => { clearTimeout(t); if (mine()) el.onplaying = el.onended = el.onerror = el.onpause = null; };
      const t = setTimeout(() => { if (!started) { clean(); if (mine()) { try { el.pause(); } catch (e) { /* rien */ } } reject({ code: 'no_start' }); } }, P.timeouts.file);
      const viaBlob = code => {
        phase = 1;
        blobFor(acc, id).then(bu => {
          if (started) return;
          // Lecture remplacée ou arrêtée pendant le chargement : on ne lance rien.
          if (!mine() || my !== token) { clean(); reject({ code: 'aborted' }); return; }
          if (!usePacks) P.direct = false; // lecture directe impossible ici : on ne la retente plus
          begin(bu, 2);
        }, () => { if (mine()) clean(); reject({ code: code || 'missing' }); });
      };
      const fail = (code, ph) => {
        if (started || ph !== phase) return; // échec d'une tentative déjà remplacée
        if (!mine()) { clearTimeout(t); reject({ code: 'aborted' }); return; }
        if (ph === 0 && canBlob && code !== 'not_allowed' && code !== 'aborted') { viaBlob(code); return; }
        clean(); reject({ code });
      };
      const begin = (src, ph) => {
        phase = ph;
        el.onerror = () => { if (!mine()) return; if (started) { clean(); endRes('error'); return; } fail(el.error && el.error.code === 2 ? 'network' : 'missing', ph); };
        el.src = src;
        el.defaultPlaybackRate = rate; el.playbackRate = rate;
        try { el.preservesPitch = true; el.webkitPreservesPitch = true; } catch (e) { /* ancien navigateur */ }
        const p = el.play();
        if (p && p.catch) p.catch(e => fail(e && e.name === 'NotAllowedError' ? 'not_allowed' : (e && e.name === 'AbortError' ? 'aborted' : 'missing'), ph));
      };
      el.onplaying = () => { if (!mine() || my !== token) return; started = true; clearTimeout(t); resolve({ ended, accent: acc, via: phase === 2 ? 'blob' : 'direct' }); };
      el.onended = () => { if (!mine()) return; clean(); endRes('completed'); };
      el.onpause = () => { if (mine() && started && !el.ended) { clean(); endRes('stopped'); } };
      // Enregistrement déjà en mémoire : lecture immédiate, dans le clic de l'utilisateur.
      if (canBlob && blobs.has(acc + '/' + id)) begin(blobs.get(acc + '/' + id), 2);
      else if ((usePacks || P.direct === false) && canBlob) viaBlob('missing');
      else begin(url, 0);
    });
  }

  function viaClaude(text, accent, rate, my) {
    const t = P.tts;
    if (!t) return Promise.reject({ code: 'no_engine' });
    return new Promise((resolve, reject) => {
      let started = false, settled = false, endRes;
      const ended = new Promise(r => { endRes = r; });
      const start = () => { if (started || my !== token) return; started = true; clearTimeout(timer); resolve({ ended }); };
      const timer = setTimeout(() => { if (!started) { settled = true; ttsWaiter = null; try { t.stop(); } catch (e) { /* rien */ } reject({ code: 'no_start' }); } }, P.timeouts.claude);
      ttsWaiter = s => { if (s && s.state === 'speaking') start(); };
      const r = Math.max(0.7, Math.min(1.5, rate));
      Promise.resolve().then(() => t.speak(text, { language: 'en', rate: r })).then(() => {
        // Sans onState, la promesse résolue prouve que la phrase a été dite.
        start(); ttsWaiter = null; endRes('completed');
      }, e => {
        ttsWaiter = null;
        if (settled) return;
        clearTimeout(timer);
        const code = e && e.code ? e.code : 'failed';
        if (started) { endRes(code === 'viewer_stopped' ? 'stopped' : 'error'); return; }
        reject({ code });
      });
    });
  }

  function viaBrowser(text, accent, rate, my) {
    if (!synth) return Promise.reject({ code: 'no_engine' });
    // Voix déjà connues : on parle tout de suite, dans le geste de l'utilisateur (exigé par Safari).
    const now = synth.getVoices();
    if (now.length) return speakWith(now);
    return waitVoices().then(v => my !== token ? Promise.reject({ code: 'aborted' }) : speakWith(v));
    function speakWith(voices) {
      const en = (voices || []).filter(v => /^en([-_]|$)/i.test(v.lang || ''));
      // Liste vide mais non nulle : des voix existent, aucune anglaise → inutile d'essayer.
      if (voices.length && !en.length) return Promise.reject({ code: 'no_voice' });
      return new Promise((resolve, reject) => {
        const u = new win.SpeechSynthesisUtterance(text);
        utter = u; // garder une référence : sinon certains navigateurs perdent les événements
        u.lang = accent === 'uk' ? 'en-GB' : 'en-US';
        u.rate = rate;
        const v = pickVoice(voices, accent);
        try { if (v) u.voice = v; } catch (e) { /* voix refusée : la langue suffit */ }
        let started = false, endRes;
        const ended = new Promise(r => { endRes = r; });
        const timer = setTimeout(() => { if (!started) { try { synth.cancel(); } catch (e) { /* rien */ } reject({ code: voices.length ? 'no_start' : 'no_voice' }); } }, P.timeouts.browser);
        u.onstart = () => { if (my !== token) return; started = true; clearTimeout(timer); resolve({ ended, voice: v ? v.name + ' (' + v.lang + ')' : u.lang, lang: v ? v.lang : '' }); };
        u.onend = () => { if (!started) { started = true; clearTimeout(timer); resolve({ ended, voice: v && v.name }); } endRes('completed'); };
        u.onerror = e => {
          clearTimeout(timer);
          const err = e && e.error;
          if (started) { endRes(err === 'interrupted' || err === 'canceled' ? 'stopped' : 'error'); return; }
          reject({ code: err === 'not-allowed' ? 'not_allowed' : err === 'interrupted' || err === 'canceled' ? 'aborted' : (voices.length ? 'failed' : 'no_voice') });
        };
        // Chrome perd parfois une phrase lancée juste après cancel() : on attend un court instant.
        if (synth.speaking || synth.pending) { synth.cancel(); cancelledAt = Date.now(); }
        const go = () => { if (my !== token) return; if (synth.paused) synth.resume(); synth.speak(u); };
        if (Date.now() - cancelledAt < 150) setTimeout(go, 100); else go();
      });
    }
  }

  const ENGINES = { file: viaFile, claude: viaClaude, browser: viaBrowser };

  // play(text, {speed:'normal'|'slow', accent:'us'|'uk', engine:'auto'|..., rate, only})
  P.play = async (text, o = {}) => {
    text = String(text || '').trim();
    if (!text) return { ok: false, code: 'failed' };
    const my = ++token;
    stopAll();
    const speed = o.speed === 'slow' ? 'slow' : 'normal';
    const rate = rateFor(speed, o.rate);
    const accent = o.accent === 'uk' ? 'uk' : 'us';
    const avail = P.available();
    let order = o.only ? (avail[o.only] ? [o.only] : []) : engineOrder(o.engine, avail, P.broken);
    // Pas d'enregistrement pour ce texte dans cet accent : on passe directement aux autres voix.
    if (!o.only && !P.hasFile(text, accent)) order = order.filter(e => e !== 'file');
    P.current = { text, speed, engine: null };
    P.lastError = null;
    emit();
    let lastCode = order.length ? 'failed' : 'no_engine';
    const tried = [];
    for (const eng of order) {
      if (my !== token) return { ok: false, code: 'aborted' };
      const t0 = Date.now();
      try {
        const r = await ENGINES[eng](text, accent, rate, my);
        if (my !== token) return { ok: false, code: 'aborted' };
        P.current = { text, speed, engine: eng };
        delete P.broken[eng]; P.fails[eng] = 0;
        log({ engine: eng, ok: true, ms: Date.now() - t0, text, detail: r.voice || r.accent || '', via: r.via || '' });
        // Accent réellement joué : celui du fichier, ou la région de la voix du navigateur ; la voix Claude n'en garantit aucun.
        const played = eng === 'file' ? (r.accent === 'uk' ? 'uk' : 'us') : eng === 'browser' ? playedAccent(r.lang) : null;
        P.last = { text, engine: eng, speed, accent, played, voice: r.voice || '' };
        emit();
        r.ended.then(() => { if (my === token && P.current) { P.current = null; emit(); } });
        return { ok: true, engine: eng, tried, ended: r.ended, accent, played, voice: r.voice || '' };
      } catch (e) {
        const code = (e && e.code) || 'failed';
        if (code === 'aborted' && my !== token) return { ok: false, code };
        if (code === 'viewer_stopped') { P.current = null; emit(); return { ok: false, code }; }
        log({ engine: eng, ok: false, code, ms: Date.now() - t0, text });
        tried.push({ engine: eng, code });
        lastCode = code;
        if (code === 'not_granted') P.setTts(null);
        // Un moteur qui n'a pas démarré est mis de côté pour la session (sauf si on le force).
        // Un fichier introuvable peut être un cas isolé : on écarte le moteur au 2e échec de suite.
        P.fails[eng] = (P.fails[eng] || 0) + 1;
        if (!o.only && !['busy', 'rate_limited', 'aborted'].includes(code) && (code !== 'missing' || P.fails[eng] >= 2)) P.broken[eng] = code;
      }
    }
    if (my === token) {
      P.current = null;
      // Le message cite la cause de chaque moteur essayé, pas seulement du dernier.
      const texts = tried.length ? tried.map(t => message(t.code)) : [message(lastCode)];
      P.lastError = { code: lastCode, text: texts.filter((t, i) => texts.indexOf(t) === i).join(' '), tried };
      emit();
    }
    return { ok: false, code: lastCode, tried };
  };
  P.replay = o => P.last ? P.play(P.last.text, Object.assign({ speed: P.last.speed, accent: P.last.accent }, o)) : Promise.resolve({ ok: false, code: 'failed' });
  P.clearError = () => { if (P.lastError) { P.lastError = null; emit(); } };
  P.reset = () => { P.broken = {}; P.fails = {}; P.lastError = null; emit(); };
  return P;
}

return { audioKey, audioId, wordsOf, rateFor, pickVoice, playedAccent, voicesByAccent, engineOrder, message, createPlayer, RATES };
});
