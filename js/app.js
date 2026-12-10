/* Interface : mini-test, accueil, leçon, correction, bilan. */
{
'use strict';
const E = window.Engine, D = window.DATA;
const app = document.getElementById('app');
const KEY = 'anglais-pas-a-pas.v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => D.ITEMS.find(i => i.id === id) || D.TEST.find(i => i.id === id);
const icon = (id, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const KIND = { build: 'Construis la phrase', tr: 'Traduis en anglais', gap: 'Complète la phrase', fix: 'Corrige l’erreur', listen: 'Écoute et écris', free: 'Situation : à toi de jouer', mcq: 'Choisis la bonne réponse' };
const WHY = { review: 'Révision', weak: 'Point faible', new: 'Nouveau', free: 'Phrase libre', remed: 'Rattrapage', focus: 'Entraînement ciblé' };
const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const lvl = n => D.LEVELS[Math.max(0, Math.min(3, n || 0))];
const PROPER = /\b(i|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mondays|tuesdays|fridays|saturdays|sundays|july|english|french|german|spanish|london|paris|edinburgh|scotland|new york|smith|mrs|ms|anna|paul|martin|lyon|tv)\b/g;
const cap = s => String(s).replace(PROPER, w => w === 'tv' ? 'TV' : w.replace(/(^|\s)\w/g, c => c.toUpperCase()));

// ---------- état ----------
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(E.blank(), s); } catch (e) { /* stockage indisponible */ }
  return E.blank();
}
let S = load();
let V = { view: S.level === null ? 'intro' : 'home' };
let sess = null, test = null, cur = null, planned = null, modal = null;
let ai = null, aiOff = false, db = null, uid = null, remoteReady = false, synced = false;
// Audio : voir js/audio.js (fichiers intégrés → voix Claude → voix du navigateur, lecture vérifiée).
const AK = window.AudioKit;
const player = AK.createPlayer({ manifest: window.AUDIO_MANIFEST, base: 'audio/' });
const canAudio = () => player.any();
const TEST_PHRASE = 'Hello! Can you hear me?';
const openWords = new Set();

function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* mode privé */ } }
function save() { S.updated = Date.now(); saveLocal(); push(); }

// ---------- synchronisation (compte Claude, si disponible) ----------
let pushT = null, writing = false, again = false;
function ref() { return db.collection('data/users/' + uid).doc('progress'); }
function push() {
  if (!db || !remoteReady) return;
  clearTimeout(pushT);
  pushT = setTimeout(async () => {
    if (writing) { again = true; return; }
    writing = true;
    try { await ref().set(JSON.parse(JSON.stringify(S))); synced = true; } catch (e) { synced = false; }
    writing = false;
    if (again) { again = false; push(); }
  }, 1200);
}
function merge(R, L) {
  const M = Object.assign(E.blank(), JSON.parse(JSON.stringify(R)));
  for (const [d, x] of Object.entries(L.days || {})) M.days[d] = Math.max(M.days[d] || 0, x);
  M.sd = Object.assign({}, L.sd || {}, M.sd || {});
  M.best = Math.max(M.best || 0, L.best || 0);
  return M;
}
async function initSync() {
  if (!window.claude || !window.claude.use) return;
  try {
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d || !u) return;
    const id = await u.id();
    if (!id) return;
    db = d; uid = id;
    const snap = await Promise.race([ref().get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
    if (snap.exists) {
      const R = snap.data();
      if (R && (R.updated || 0) > (S.updated || 0) && V.view !== 'lesson' && V.view !== 'test') { S = merge(R, S); saveLocal(); planned = null; if (V.view === 'intro' && S.level !== null) V.view = 'home'; render(); }
      remoteReady = true; synced = true;
      if ((S.updated || 0) > ((R && R.updated) || 0)) push();
    } else if (!(snap.metadata && snap.metadata.fromCache)) {
      remoteReady = true;
      if (S.level !== null) push();
    }
    if (V.view === 'home') render();
  } catch (e) { /* on reste en local */ }
}

// ---------- Claude : correction libre, voix ----------
function initClaude() {
  if (!window.claude || !window.claude.use) return;
  window.claude.use('sample').then(s => { ai = s; if (V.view === 'home') render(); }).catch(() => {});
  window.claude.use('tts').then(t => { if (!t) return; player.setTts(t); if (V.view === 'home' || (modal && modal.type === 'audio')) render(); }).catch(() => {});
}
const aiOn = () => !!ai && !aiOff;
function parseJSON(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('format');
  return JSON.parse(text.slice(a, b + 1));
}
async function askAI(prompt) {
  try { const r = await ai(prompt, { modelTier: 'default' }); return r.text || ''; }
  catch (e) { if (e && e.code === 'not_granted') aiOff = true; throw e; }
}
const TAGLIST = Object.keys(D.TAGS).concat('voc').join(', ');
async function aiCorrect(it, user) {
  const L = lvl(S.level);
  const prompt = `Tu es un professeur d'anglais bienveillant et précis. Ton élève est francophone, niveau ${L.code} (${L.name}). Ses objectifs : voyager, travailler, comprendre l'anglais.
Consigne de l'exercice : ${it.fr}
Exemples de bonnes réponses : ${E.answersOf(it.en).slice(0, 4).join(' / ')}
Réponse de l'élève : """${user}"""
Corrige cette réponse. Elle est juste si elle est grammaticalement correcte, naturelle et répond à la consigne, même si elle diffère des exemples. Ignore la ponctuation et les majuscules, sauf le pronom I.
Réponds uniquement avec un objet JSON, sans texte autour, de cette forme :
{"ok": true, "corrected": "la phrase de l'élève corrigée en changeant le moins de mots possible", "errors": [{"wrong": "extrait fautif", "right": "correction", "why": "explication courte en français, adaptée à un débutant, avec la règle", "tag": "un de : ${TAGLIST}"}], "better": "une version plus naturelle si utile, sinon chaîne vide", "tip": "un conseil court et encourageant en français"}
Au plus 4 erreurs, les plus importantes d'abord. Si la réponse est juste, errors est une liste vide.`;
  const j = parseJSON(await askAI(prompt));
  const corrected = String(j.corrected || user);
  const marks = E.check([corrected], user);
  return { ok: !!j.ok && !(j.errors || []).length, ai: true, mode: 'ai', best: corrected, U: marks.U, A: marks.A, ops: marks.ops,
    errors: (j.errors || []).slice(0, 4).map(e => ({ tag: D.TAGS[e.tag] || e.tag === 'voc' ? e.tag : it.t, wrong: String(e.wrong || ''), right: String(e.right || ''), why: String(e.why || '') })),
    better: String(j.better || ''), tip: String(j.tip || ''), minor: [] };
}
// ---------- langue des explications (français, arabe ou les deux) et prononciation écrite ----------
const AR = window.AR || {}, Pron = window.Pron;
const wantFr = () => (S.lang || 'fr+ar') !== 'ar';
const wantAr = () => (S.lang || 'fr+ar') !== 'fr';
const arSpan = t => `<span class="ar" dir="rtl" lang="ar">${esc(t)}</span>`;
// Texte français du contenu (consigne, traduction) avec sa version arabe.
function bi(fr) {
  const ar = AR[fr];
  if (!ar) return esc(fr);
  return (wantFr() ? esc(fr) : '') + (wantAr() ? arSpan(ar) : '');
}
// Prononciation approximative écrite en lettres françaises et arabes.
function pronLine(text) {
  const p = Pron && Pron.pronounce(text);
  if (!p) return '';
  return `<span class="pron" title="Prononciation approximative : l’écoute reste la référence">${wantFr() ? `<span class="pf"><b>Se prononce</b> ${esc(p.fr)}</span>` : ''}${wantAr() ? `<span class="pa" dir="rtl" lang="ar"><b>النطق</b> ${esc(p.ar)}</span>` : ''}</span>`;
}
// Explications produites par le moteur (en français) : la version arabe est demandée à Claude puis gardée en mémoire.
const AR_KEY = 'anglais-pas-a-pas.ar';
let arCache = {};
try { arCache = JSON.parse(localStorage.getItem(AR_KEY)) || {}; } catch (e) { /* pas de stockage */ }
const arPending = new Set();
let arFailed = false;
function ex(fr) {
  fr = String(fr || '');
  if (!wantAr() || !fr) return esc(fr);
  const ar = arCache[fr];
  const arPart = ar ? arSpan(ar) : `<span class="ar wait" dir="rtl" lang="ar" data-ar="${esc(fr)}">${aiOn() && !arFailed ? '… الترجمة' : ''}</span>`;
  return (wantFr() || !ar ? esc(fr) : '') + arPart;
}
async function fillArabic() {
  if (!wantAr() || !aiOn() || arFailed) return;
  const todo = [...new Set([...document.querySelectorAll('[data-ar]')].map(n => n.dataset.ar))].filter(t => !arCache[t] && !arPending.has(t)).slice(0, 12);
  if (!todo.length) return;
  todo.forEach(t => arPending.add(t));
  try {
    const j = parseJSON(await askAI(`Tu traduis en arabe standard moderne des explications de grammaire anglaise destinées à un débutant. Garde tels quels, en lettres latines, les mots et exemples anglais. Sois fidèle et simple.
Réponds uniquement avec un objet JSON de la forme {"t": ["traduction 1", "traduction 2"]}, dans le même ordre que les textes.
Textes :
${todo.map((t, i) => (i + 1) + '. ' + t).join('\n')}`));
    if (!Array.isArray(j.t) || j.t.length !== todo.length) throw new Error('format');
    todo.forEach((t, i) => { if (j.t[i]) arCache[t] = String(j.t[i]); });
    const keys = Object.keys(arCache);
    if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(k => delete arCache[k]);
    try { localStorage.setItem(AR_KEY, JSON.stringify(arCache)); } catch (e) { /* mode privé */ }
  } catch (e) { arFailed = true; }
  todo.forEach(t => arPending.delete(t));
  document.querySelectorAll('[data-ar]').forEach(n => {
    const ar = arCache[n.dataset.ar];
    if (ar) { n.textContent = ar; n.classList.remove('wait'); n.removeAttribute('data-ar'); }
    else if (arFailed) n.textContent = '';
  });
  if (!arFailed) fillArabic();
}

// Moteurs que l'élève a déclarés inaudibles dans le test audio : on les évite en mode automatique.
const unheard = () => Object.fromEntries(Object.entries(S.heard || {}).filter(([, v]) => v === false).map(([k]) => [k, 'unheard']));
function speak(text, speed, restart) {
  const st = player.state();
  // Un deuxième appui sur la phrase en cours de lecture l'arrête (sauf boutons « reprendre du début »).
  if (!restart && (st.playing || st.loading) && st.text === String(text).trim() && (st.speed === 'slow') === (speed === 'slow')) { player.stop(); return Promise.resolve({ ok: false, code: 'stopped' }); }
  Object.assign(player.broken, unheard());
  return player.play(text, { speed, accent: S.accent || 'us', engine: S.engine || 'auto', rate: S.rate || 1 });
}
// Boutons d'écoute d'une phrase : normal, lent, mot par mot.
function spk(text, o = {}) {
  if (!text) return '';
  if (!canAudio()) return o.noPron ? '' : pronLine(text);
  const t = esc(text), open = openWords.has(text);
  let h = `<span class="aud"><button class="spk" data-act="say" data-text="${t}" aria-label="Écouter la phrase" title="Écouter (réappuyer pour arrêter)">${icon('spk')}</button>`
    + `<button class="spk txt" data-act="say-slow" data-text="${t}" aria-label="Écouter lentement" title="Écouter lentement">lent</button>`;
  if (!o.noWords && AK.wordsOf(text).length > 1) h += `<button class="spk txt" data-act="words" data-text="${t}" aria-expanded="${open}" title="Écouter mot par mot">mots</button>`;
  h += '</span>';
  if (open) h += `<span class="words" lang="en">${AK.wordsOf(text).map(w => { const p = Pron && Pron.pronounce(w); return `<button data-act="say-word" data-text="${esc(w)}" title="Écouter « ${esc(w)} »">${esc(w)}${p ? `<small>${wantFr() ? esc(p.fr) : ''}${wantFr() && wantAr() ? ' · ' : ''}${wantAr() ? `<span lang="ar">${esc(p.ar)}</span>` : ''}</small>` : ''}</button>`; }).join('')}</span>`;
  if (!o.noPron) h += pronLine(text);
  return h;
}
// Met à jour les boutons et le message d'erreur sans redessiner toute la page.
function syncAudioUI(st) {
  st = st || player.state();
  document.querySelectorAll('[data-act="say"],[data-act="say-slow"],[data-act="say-word"]').forEach(b => {
    const mine = (b.dataset.text || '').trim() === st.text && (b.dataset.act === 'say-slow') === (st.speed === 'slow');
    b.classList.toggle('playing', mine && !!st.playing);
    b.classList.toggle('loading', mine && !!st.loading);
    b.setAttribute('aria-pressed', mine && st.playing ? 'true' : 'false');
    b.setAttribute('aria-busy', mine && st.loading ? 'true' : 'false');
  });
  let t = document.getElementById('audio-toast');
  if (st.error && !(modal && modal.type === 'audio')) {
    if (!t) { t = document.createElement('div'); t.id = 'audio-toast'; t.className = 'toast'; t.setAttribute('role', 'alert'); document.body.appendChild(t); }
    t.innerHTML = `<p><b>Pas de son.</b> ${esc(st.error.text)}</p><div class="row-btns"><button class="btn sun" data-act="audio-diag">Diagnostic audio</button><button class="btn ghost" data-act="toast-close">Fermer</button></div>`;
  } else if (t) t.remove();
}
player.on(syncAudioUI);

// ---------- leçons ----------
function startSession(mode, tag) {
  const list = mode === 'daily' && planned ? planned : E.buildSession(S, D, { mode, tag, audio: canAudio() });
  if (!list.length) return;
  planned = null;
  sess = { mode, tag, list, i: 0, results: [], xp: 0, remed: 0 };
  cur = newCur(list[0]);
  V = { view: 'lesson' };
  render(true);
  autoListen();
}
// Exercice d'écoute : la phrase est lue dès l'arrivée (on est encore dans le clic de l'élève).
function autoListen() { const it = cur && byId(cur.id); if (it && it.k === 'listen') speak(answersFor(it)[0], 'normal', true); }
function newCur(entry) {
  const it = byId(entry.id);
  const c = { id: entry.id, why: entry.why, typed: it.k === 'fix' ? it.w : '', built: [], choice: null, typing: false, checked: false, res: null, ok: null, more: '', busy: false };
  if (it.k === 'build') c.tiles = E.tilesFor(it);
  return c;
}
function userText(it) {
  if (it.k === 'build' && !cur.typing) return cur.built.map(i => cur.tiles[i]).join(' ');
  if (it.k === 'gap') return cur.choice || '';
  if (it.k === 'mcq') return cur.choice == null ? '' : it.o[cur.choice];
  return cur.typed;
}
function answersFor(it) {
  let a = E.answersOf(it.en);
  if (it.k === 'gap') return a.map(f => it.s.replace('___', f));
  if (S.extra && S.extra[it.id]) a = a.concat(S.extra[it.id]);
  return a;
}
async function doCheck(skip) {
  if (!cur || cur.checked || cur.busy) return;
  const it = byId(cur.id);
  const user = skip ? '' : userText(it).trim();
  if (!skip && !user && it.k !== 'mcq') return;
  if (!skip && it.k === 'mcq' && cur.choice == null) return;
  cur.user = user;
  let res;
  if (skip) res = { ok: false, skipped: true, best: it.k === 'mcq' ? it.o[it.a] : answersFor(it)[0], errors: [], minor: [] };
  else if (it.k === 'mcq') res = { ok: cur.choice === it.a, best: it.o[it.a], errors: [], minor: [] };
  else if (it.k === 'free') {
    if (aiOn() && V.view === 'lesson') {
      cur.busy = true; render();
      try { res = await aiCorrect(it, user); } catch (e) { res = E.checkFree(it, user); res.aiFail = e && e.code === 'rate_limited' ? 'Claude est très sollicité : correction simplifiée pour cette fois.' : 'Correction par Claude indisponible : correction simplifiée.'; }
      cur.busy = false;
    } else res = E.checkFree(it, user);
  } else {
    res = E.check(answersFor(it), it.k === 'gap' ? it.s.replace('___', user) : user, { tag: it.t });
    if (it.k === 'fix' && E.normText(user) === E.normText(it.w)) { res.ok = false; res.unchanged = true; res.errors = [{ tag: it.t, wrong: '', right: '', generic: true, why: 'Tu as laissé la phrase telle quelle : elle contient au moins une erreur. Cherche-la avec le point clé.' }].concat(res.errors.slice(0, 2)); }
  }
  cur.res = res; cur.ok = res.ok; cur.checked = true;
  if (V.view === 'test') { test.ans.push({ id: it.id, l: it.l, t: it.t, ok: res.ok, user, res }); nextTest(); return; }
  if (!res.ok && sess.remed < 2 && sess.mode !== 'mistakes' && it.k !== 'free') {
    const sim = E.similar(S, D, it, new Set(sess.list.map(x => x.id)), canAudio());
    if (sim) {
      const lastFree = byId(sess.list[sess.list.length - 1].id).k === 'free' ? 1 : 0;
      const pos = Math.max(sess.i + 1, Math.min(sess.i + 2, sess.list.length - lastFree));
      sess.list.splice(pos, 0, { id: sim.id, why: 'remed' });
      sess.remed++; cur.remedQueued = true;
    }
  }
  render();
  const fb = document.querySelector('.fb');
  if (fb) fb.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  const cont = document.getElementById('continue'); if (cont) cont.focus({ preventScroll: true });
}
function commit() {
  if (!cur || !cur.checked || cur.committed) return;
  cur.committed = true;
  const it = byId(cur.id), r = cur.res;
  const errTags = (r.errors || []).map(e => e.tag);
  sess.xp += E.record(S, it, cur.ok, errTags);
  if (!cur.ok) E.addMistake(S, it, cur.user || '—', cap(r.best || ''), r.errors || []);
  sess.results.push({ id: it.id, ok: cur.ok, errors: (r.errors || []).slice(0, 2) });
  save();
}
function doContinue() {
  commit();
  sess.i++;
  if (sess.i >= sess.list.length) return finish();
  cur = newCur(sess.list[sess.i]);
  render(true);
  autoListen();
}
function finish() {
  const gain = 20;
  S.xp += gain; S.days[E.day()] = (S.days[E.day()] || 0) + gain; sess.xp += gain;
  S.sessions++; S.ll = E.day();
  const stamped = E.touchStreak(S);
  const prog = E.levelProgress(S, D.ITEMS);
  save();
  V = { view: 'done', stamped, levelUp: prog.ready };
  render(true);
}
function quit() {
  if (cur && cur.checked) commit();
  sess = null; cur = null; modal = null; planned = null;
  V = { view: 'home' };
  render(true);
}
function override() {
  if (!cur || !cur.checked || cur.ok) return;
  const it = byId(cur.id);
  if (cur.user && it.k !== 'gap' && it.k !== 'free') {
    S.extra = S.extra || {};
    S.extra[it.id] = (S.extra[it.id] || []).concat(cur.user).slice(-5);
  }
  cur.ok = true; cur.res = Object.assign({}, cur.res, { ok: true, errors: [], overridden: true });
  if (cur.remedQueued) { const k = sess.list.findIndex((x, i) => i > sess.i && x.why === 'remed'); if (k > 0) { sess.list.splice(k, 1); sess.remed--; } cur.remedQueued = false; }
  render();
}
async function aiValid() {
  const it = byId(cur.id);
  cur.busy = true; render();
  try {
    const j = parseJSON(await askAI(`Exercice d'anglais pour un francophone débutant. Consigne : ${KIND[it.k]} « ${it.fr} ».
Réponses de référence : ${E.answersOf(it.en).slice(0, 4).join(' / ')}
L'élève a écrit : """${cur.user}"""
Cette réponse est-elle correcte, naturelle et fidèle au sens (même si elle diffère des références) ? Réponds uniquement en JSON : {"valid": true ou false, "why": "une ou deux phrases en français"}`));
    cur.busy = false;
    if (j.valid) { override(); cur.more = String(j.why || 'Ta réponse est correcte.'); render(); }
    else { cur.more = String(j.why || ''); render(); }
  } catch (e) { cur.busy = false; cur.more = e && e.code === 'rate_limited' ? 'Claude est très sollicité, réessaie dans un moment.' : 'Impossible de joindre Claude pour l’instant.'; render(); }
}
async function aiExplain() {
  const it = byId(cur.id);
  cur.busy = true; render();
  try {
    cur.more = (await askAI(`Ton élève est francophone, niveau ${lvl(S.level).code}. Exercice : ${KIND[it.k]} « ${it.fr || it.q} ». Réponse attendue : « ${cur.res.best} ». L'élève a écrit : « ${cur.user || '(rien)'} ».
Explique en français, simplement et avec bienveillance, en 3 à 5 phrases courtes : ce qui ne va pas, la règle à retenir, et un ou deux exemples en anglais avec leur traduction. Pas de Markdown, pas de liste à puces.`)).trim();
  } catch (e) { cur.more = e && e.code === 'rate_limited' ? 'Claude est très sollicité, réessaie dans un moment.' : 'Impossible de joindre Claude pour l’instant.'; }
  cur.busy = false; render();
}

// ---------- mini-test ----------
function startTest() {
  test = { i: 0, ans: [], list: D.TEST.map(t => t.id) };
  cur = newCur({ id: test.list[0], why: 'test' });
  V = { view: 'test' };
  render(true);
}
function nextTest() {
  test.i++;
  const block = Math.floor((test.i - 1) / 3);
  const blockEnd = test.i % 3 === 0;
  const blockOk = test.ans.filter(a => a.l === block).filter(a => a.ok).length;
  if (test.i >= test.list.length || (blockEnd && blockOk < 2)) return finishTest(blockEnd && blockOk < 2 && test.i < test.list.length);
  cur = newCur({ id: test.list[test.i], why: 'test' });
  render(true);
}
function finishTest(stopped) {
  const level = E.placementLevel(test.ans);
  S.level = level;
  S.placement = { date: E.day(), level, stopped: !!stopped, ans: test.ans.map(a => ({ id: a.id, ok: a.ok })) };
  for (const a of test.ans) { const t = E.tagStat(S, a.t); t.s = a.ok ? 0.7 : 0.3; t.n = Math.max(t.n, 1); }
  E.touchStreak(S);
  planned = null;
  save();
  V = { view: 'testres', stopped };
  render(true);
}
function skipTest() {
  S.level = 0; S.placement = { date: E.day(), level: 0, skipped: true, ans: [] };
  save(); V = { view: 'home' }; render(true);
}

// ---------- rendu : morceaux ----------
function topBar() {
  const st = E.streakNow(S), today = S.days[E.day()] || 0;
  return `<div class="band blue" style="padding-block:0"><div class="wrap top">
    <div class="brand"><span class="roundel" aria-hidden="true"></span>Anglais pas à pas</div>
    ${S.level !== null ? `<span class="pill">${esc(lvl(S.level).code)} · ${esc(lvl(S.level).name)}</span>` : ''}
    <span class="pill flame" title="Série de jours">${icon('flame')}${st} jour${st > 1 ? 's' : ''}</span>
    <span class="pill" title="XP gagnée aujourd'hui">${icon('star')}${today} XP</span>
  </div></div>`;
}
function tube(level, p, label = 'Tu es ici') {
  const pos = Math.min(3, level + (level < 3 ? p : 0));
  return `<div class="tube"><div class="rail"><i style="width:${(pos / 3 * 100).toFixed(1)}%"></i></div>
    <span class="you" style="left:${(12.5 + pos / 3 * 75).toFixed(1)}%">${esc(label)}</span>
    <ol class="stops">${D.LEVELS.map((L, i) => `<li class="${i < level ? 'done' : i === level ? 'here' : ''}"><span class="dot"></span><b>${L.code}</b><small>${L.name}</small></li>`).join('')}</ol></div>`;
}
function calendar(stampToday) {
  const today = E.day(), d = new Date(), dow = (d.getDay() + 6) % 7;
  const start = E.addDays(today, -dow - 28);
  let h = DAYS.map(x => `<span class="h">${x}</span>`).join('');
  for (let i = 0; i < 35; i++) {
    const dd = E.addDays(start, i), on = !!(S.sd && S.sd[dd]);
    const cls = [on ? 'on' : '', dd === today ? 'today' : '', dd > today ? 'fut' : '', dd === today && stampToday ? 'stamp' : ''].join(' ');
    h += `<span class="${cls}" title="${dd}">${+dd.slice(8)}</span>`;
  }
  return `<div class="cal" aria-label="Les 5 dernières semaines">${h}</div>`;
}
function streakPanel(stamp) {
  const st = E.streakNow(S), doneToday = S.lastDay === E.day();
  const msg = doneToday ? 'Série validée pour aujourd’hui. À demain !' : st ? 'Fais une leçon aujourd’hui pour garder ta série.' : 'Termine une leçon pour lancer ta série.';
  const active = Object.keys(S.sd || {}).length;
  return `<div class="panel"><h2>Ta série</h2>
    <div class="streak-top"><span class="bignum">${st}</span><div><b>jour${st > 1 ? 's' : ''} de suite</b><p class="mute small">${msg}</p></div></div>
    ${calendar(stamp)}
    <p class="mute small" style="margin-top:12px">Record : ${S.best} jour${S.best > 1 ? 's' : ''} · ${active} jour${active > 1 ? 's' : ''} d’entraînement au total</p></div>`;
}
function goalPanel() {
  const today = S.days[E.day()] || 0, g = S.goal || 40;
  const okN = Object.values(S.items).reduce((a, x) => a + x.ok, 0);
  const last = S.hist.slice(-40), acc = last.length ? Math.round(last.filter(h => h.ok).length / last.length * 100) : null;
  const mastered = Object.values(S.items).filter(x => x.box >= 3).length;
  return `<div class="panel"><h2>Objectif du jour</h2>
    <p><b style="font:700 28px var(--f1)">${today}</b> <span class="mute">/ ${g} XP</span></p>
    <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${g}" aria-valuenow="${Math.min(today, g)}"><i style="width:${Math.min(100, today / g * 100)}%"></i></div>
    <p class="mute small">${today >= g ? 'Objectif atteint. Tout ce que tu fais en plus compte quand même.' : `Encore ${g - today} XP : une leçon complète en rapporte environ 100.`}</p>
    <div class="stats"><div><b>${okN}</b><span class="small mute">phrases justes</span></div><div><b>${acc == null ? '–' : acc + ' %'}</b><span class="small mute">de réussite récente</span></div><div><b>${mastered}</b><span class="small mute">phrases maîtrisées</span></div></div></div>`;
}
function skillsBlock() {
  const L = S.level || 0;
  const tags = Object.keys(D.TAGS).filter(t => D.TAGS[t].l <= L + 1 || S.tags[t]);
  tags.sort((a, b) => (S.tags[a] ? S.tags[a].s : 2) - (S.tags[b] ? S.tags[b].s : 2));
  const status = s => s == null ? ['Pas encore vu', 'var(--line)'] : s < 0.45 ? ['À retravailler', 'var(--ko)'] : s < 0.62 ? ['Fragile', 'var(--flame)'] : s < 0.8 ? ['En progrès', 'var(--sun)'] : ['Solide', 'var(--ok)'];
  return `<div class="skills">${tags.map(t => {
    const st = S.tags[t], [lab, col] = status(st ? st.s : null);
    return `<div class="skill"><div><b>${esc(D.TAGS[t].name)}</b><div class="st-label">${lab}${st ? ` · ${st.n} réponse${st.n > 1 ? 's' : ''}` : ''}</div></div>
      <div class="bar" aria-hidden="true"><i style="width:${st ? Math.max(6, st.s * 100) : 0}%;background:${col}"></i></div>
      <div class="acts"><button data-act="fiche" data-tag="${t}">Fiche</button><button data-act="train" data-tag="${t}">S’entraîner</button></div></div>`;
  }).join('')}</div>`;
}
function mistakesBlock() {
  if (!S.mistakes.length) return `<p class="mute">Rien pour l’instant. Chaque erreur viendra s’écrire ici, avec sa correction et son explication.</p>`;
  return `<div class="notes">${S.mistakes.slice(0, 6).map(m => `<div class="note"><span class="small mute">${esc((D.TAGS[m.tag] || {}).name || '')}</span><div><s>${esc(m.user)}</s></div><div class="r">${esc(m.right)}</div><p class="small">${esc(m.why)}</p></div>`).join('')}</div>
    <div style="margin-top:16px"><button class="btn ghost" data-act="mistakes">Refaire mes erreurs</button></div>`;
}
function planSummary(list) {
  const c = k => list.filter(x => x.why === k).length;
  const weak = E.weakTags(S, D.TAGS, S.level || 0, 2).map(t => D.TAGS[t].name);
  const rows = [];
  if (c('review')) rows.push([c('review'), `révision${c('review') > 1 ? 's' : ''} de phrases déjà vues`]);
  if (c('weak')) rows.push([c('weak'), `sur tes points faibles : ${weak.join(' ; ')}`]);
  if (c('new')) rows.push([c('new'), `nouvelles phrases, niveau ${lvl(S.level).code}`]);
  if (c('free')) rows.push([c('free'), 'situation où tu écris ta propre phrase']);
  return `<ul class="plan">${rows.map(([n, t]) => `<li><b>${n}</b><span>${esc(t)}</span></li>`).join('')}</ul>`;
}

// ---------- rendu : écrans ----------
function viewIntro() {
  return `<section class="band blue"><div class="wrap">
    <div class="top" style="padding:0 0 18px"><div class="brand"><span class="roundel" aria-hidden="true"></span>Anglais pas à pas</div></div>
    <div class="intro">
      <div><h1>D’abord, un mini-test pour trouver ton niveau</h1>
        <p>12 questions au maximum, environ 4 minutes. Le test s’arrête tout seul quand les questions deviennent trop difficiles. Si tu ne sais pas, clique sur « Je ne sais pas » : ça m’aide à mieux te placer.</p>
        <div class="cta"><button class="btn sun big" data-act="test">Commencer le mini-test</button><button class="btn ghost" data-act="skip-test">Je débute complètement</button></div></div>
      <div class="strip" aria-hidden="true">
        <p class="fr">Je voudrais un billet pour Londres.</p>
        <div class="row"><span class="tile">I'd</span><span class="tile">like</span><span class="tile">a</span><span class="gaptile"></span><span class="tile">to</span><span class="tile">London</span></div>
        <div class="bank" style="justify-content:flex-start;margin-top:28px"><span class="tile lift" style="background:var(--sun)">ticket</span><span class="tile">tickets</span><span class="tile">the</span></div>
        ${tube(0, 0.15, '?')}
      </div>
    </div></div></section>
  <section class="band"><div class="wrap feat">
    <div><b>De vraies phrases</b><p class="mute">Tu construis, traduis et corriges des phrases utiles en voyage, au travail et au quotidien, pas des listes de vocabulaire.</p></div>
    <div><b>Chaque faute expliquée</b><p class="mute">Je te montre le mot fautif, la correction et la règle, en français, avec des exemples.</p></div>
    <div><b>Des leçons qui suivent tes erreurs</b><p class="mute">Une faute sur un point ? Il revient juste après, puis dans les leçons suivantes, jusqu’à ce qu’il soit acquis.</p></div>
    <div><b>Ta série de jours</b><p class="mute">Ta progression et ta série sont gardées : une leçon par jour suffit pour avancer.</p></div>
  </div></section>`;
}
function exerciseBody(it) {
  const checked = cur.checked;
  let h = `<div class="kind"><span class="chip">${KIND[it.k]}</span>${V.view === 'lesson' && cur.why ? `<span class="chip ${cur.why === 'weak' || cur.why === 'remed' ? 'y' : ''}">${WHY[cur.why] || ''}</span>` : ''}${V.view === 'lesson' ? `<span class="chip">${esc(D.TAGS[it.t].name)}</span>` : ''}</div>`;
  if (it.k === 'mcq') {
    h += `<p class="prompt">${esc(it.q)}</p><div class="opts" role="group">${it.o.map((o, i) => `<button data-act="choose" data-i="${i}" aria-pressed="${cur.choice === i}" ${checked ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  } else if (it.k === 'gap') {
    h += `<p class="gapline" lang="en">${esc(it.s).replace('___', `<span class="slot">${esc(cur.choice || ' ')}</span>`)}</p><p class="sub">${bi(it.fr)}</p>
      <div class="opts" role="group">${it.o.split('/').map(o => `<button data-act="pick" data-v="${esc(o)}" aria-pressed="${cur.choice === o}" ${checked ? 'disabled' : ''} lang="en">${esc(o)}</button>`).join('')}</div>`;
  } else if (it.k === 'listen') {
    const a = answersFor(it)[0];
    h += `<p class="prompt">Écoute, puis écris la phrase en anglais.</p><div class="play">
      <button class="btn" data-act="say" data-restart="1" data-text="${esc(a)}">${icon('spk')} Écouter</button><button class="btn ghost" data-act="say-slow" data-restart="1" data-text="${esc(a)}">Plus lentement</button></div>` + typeBox('Écris ce que tu entends…');
  } else {
    h += `<p class="prompt">${bi(it.fr)}</p>`;
    if (it.k === 'fix') h += `<p class="sub">Cette phrase contient une erreur. Corrige-la :</p><p class="wrong-src" lang="en">${esc(it.w)}${pronLine(it.w)}</p>`;
    if (it.k === 'free') h += `<p class="sub">Écris une ou deux phrases en anglais. ${aiOn() ? 'Claude corrigera ta phrase, quelle qu’elle soit.' : 'Plusieurs réponses sont possibles.'}</p>`;
    if (it.k === 'build' && !cur.typing) {
      h += `<div class="zone"><div class="answer" aria-label="Ta phrase">${cur.built.map((ti, k) => `<button class="tile" data-act="untile" data-k="${k}" ${checked ? 'disabled' : ''} lang="en">${esc(cur.tiles[ti])}</button>`).join('')}</div>
        <div class="bank">${cur.tiles.map((w, i) => `<button class="tile ${cur.built.includes(i) ? 'used' : ''}" data-act="tile" data-i="${i}" ${checked || cur.built.includes(i) ? 'disabled tabindex="-1"' : ''} lang="en">${esc(w)}</button>`).join('')}</div>
        ${checked ? '' : `<p style="text-align:center;margin-top:8px"><button class="link" data-act="typemode">Écrire au clavier plutôt</button></p>`}</div>`;
    } else h += typeBox(it.k === 'free' ? 'Ta phrase en anglais…' : 'En anglais…');
  }
  if (!checked) {
    h += cur.busy ? `<div class="busy"><i></i>Claude lit ta phrase…</div>` : `<div class="acts-row"><button class="link" data-act="idk">Je ne sais pas</button><button class="btn big" id="check" data-act="check" ${userText(it).trim() || (it.k === 'mcq' && cur.choice != null) ? '' : 'disabled'}>${V.view === 'test' ? 'Valider' : 'Vérifier'}</button></div>`;
  }
  return h;
}
function typeBox(ph) {
  return `<div class="zone"><label class="small mute" for="say" style="display:block;margin-bottom:6px">Ta réponse</label><textarea id="say" class="say" lang="en" rows="3" placeholder="${esc(ph)}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" ${cur.checked ? 'disabled' : ''}>${esc(cur.typed)}</textarea></div>`;
}
function marked(T, ops, side) {
  if (!T) return '';
  const bad = new Set();
  for (const o of ops || []) {
    if (o.op === 'eq') continue;
    if (side === 'u' && (o.op === 'sub' || o.op === 'ins') && T.toks[o.ui]) bad.add(T.toks[o.ui].di);
    if (side === 'a' && (o.op === 'sub' || o.op === 'del') && T.toks[o.ai]) bad.add(T.toks[o.ai].di);
  }
  return T.disp.map((w, i) => bad.has(i) ? `<span class="${side === 'u' ? 'w-bad' : 'w-fix'}">${esc(w)}</span>` : esc(w)).join(' ');
}
function feedback(it) {
  const r = cur.res, ok = cur.ok;
  const title = r.overridden ? 'Réponse acceptée' : ok ? (r.typo ? 'Presque parfait !' : ['Bravo !', 'Exact !', 'Parfait !', 'Bien joué !'][sess.i % 4]) : r.skipped ? 'Voici la réponse' : 'Pas tout à fait';
  let h = `<div class="fb ${ok ? 'ok' : 'ko'}" role="status"><h2>${title}</h2>`;
  if (r.aiFail) h += `<p class="small mute">${esc(r.aiFail)}</p>`;
  const ans = r.best || '';
  if (!ok && !r.skipped && cur.user) h += `<div><p class="lbl">Ta réponse</p><p class="sent" lang="en">${r.mode === 'free' ? esc(cur.user) : marked(r.U, r.ops, 'u') || esc(cur.user)}</p></div>`;
  if (r.mode === 'free') {
    h += `<div><p class="lbl">${ok ? 'Ta phrase est correcte. D’autres façons de le dire' : 'Exemples de bonnes réponses'}</p>${E.answersOf(it.en).slice(0, 3).map(a => `<p class="sent" lang="en">${esc(a)} ${spk(a)}</p>`).join('')}</div>`;
    if (r.missing && r.missing.length) h += `<p>Ta phrase ne répond pas encore à toute la consigne : relis-la et compare avec les exemples.</p>`;
    if (ok && !aiOn()) h += `<p class="small mute">Vérification simplifiée : je n’ai pas trouvé de faute connue dans ta phrase. Compare-la quand même avec les exemples.</p>`;
  } else if (ok) {
    h += `<div><p class="lbl">${it.k === 'listen' ? 'La phrase' : r.ai ? 'Ta phrase' : 'Réponse'}</p><p class="sent" lang="en">${esc(r.ai ? cur.user : ans)} ${spk(r.ai ? cur.user : ans)}</p></div>`;
    if (r.better) h += `<div><p class="lbl">Encore plus naturel</p><p class="sent" lang="en">${esc(r.better)} ${spk(r.better)}</p></div>`;
  } else {
    h += `<div><p class="lbl">Correction</p><p class="sent" lang="en">${r.skipped || it.k === 'mcq' ? esc(ans) : marked(r.A, r.ops, 'a') || esc(ans)} ${spk(ans)}</p></div>`;
    if (r.better) h += `<div><p class="lbl">Encore plus naturel</p><p class="sent" lang="en">${esc(r.better)} ${spk(r.better)}</p></div>`;
  }
  if (it.fr && it.k !== 'free' && it.k !== 'mcq') h += `<p class="trad"><b>Traduction</b> ${bi(it.fr)}</p>`;
  if (r.errors && r.errors.length) {
    h += `<div><p class="lbl">Pourquoi ?</p><ul class="why">${r.errors.map(e => `<li>${e.wrong || e.right ? `<span class="pair" lang="en">${e.wrong ? `<s>${esc(cap(e.wrong))}</s>` : ''}${e.wrong && e.right ? ' → ' : ''}${e.right ? `<em>${esc(cap(e.right))}</em>` : ''}</span>` : ''}<span>${ex(cap(e.why))}</span></li>`).join('')}</ul></div>`;
  }
  if (r.minor && r.minor.length) h += r.minor.map(m => `<p class="small">${esc(m)}</p>`).join('');
  if (r.tip) h += `<p>${esc(r.tip)}</p>`;
  if (it.n) h += `<div class="key"><p class="lbl">Le point clé</p><p>${ex(it.n)}</p><button class="link" data-act="fiche" data-tag="${it.t}">Voir la fiche : ${esc(D.TAGS[it.t].name)}</button></div>`;
  if (cur.remedQueued && !ok) h += `<p class="small"><b>On refait un exercice sur ce point juste après.</b></p>`;
  if (cur.more) h += `<div class="ai-box">${esc(cur.more)}</div>`;
  if (cur.busy) h += `<div class="busy"><i></i>Claude réfléchit…</div>`;
  const extra = [];
  if (!ok && !r.skipped && cur.user && it.k !== 'gap' && it.k !== 'mcq') {
    if (aiOn() && it.k !== 'free') extra.push(`<button class="link" data-act="ai-valid">Ma réponse est-elle valable ?</button>`);
    else if (!aiOn()) extra.push(`<button class="link" data-act="override">Ma réponse était juste</button>`);
  }
  if (!ok && aiOn() && !cur.more) extra.push(`<button class="link" data-act="ai-explain">Explique-moi autrement</button>`);
  h += `<div class="fb-acts"><div>${extra.join(' ')}</div><button class="btn big" id="continue" data-act="continue">Continuer</button></div></div>`;
  return h;
}
function viewLesson() {
  const it = byId(cur.id), n = sess.list.length;
  const stations = sess.list.map((x, i) => {
    const r = sess.results[i];
    const cls = i < sess.results.length ? (r.ok ? 'ok' : 'ko') : i === sess.i ? 'cur' : '';
    return (i ? `<span class="k ${i <= sess.results.length ? 'f' : ''}"></span>` : '') + `<span class="s ${cls}"></span>`;
  }).join('');
  return `<div class="lesson"><div class="ltop"><button class="x" data-act="ask-quit" aria-label="Quitter la leçon">×</button><div class="line" aria-hidden="true">${stations}</div><span class="count">${sess.i + 1} / ${n}</span></div>
    ${exerciseBody(it)}${cur.checked ? feedback(it) : ''}</div>`;
}
function viewTest() {
  const it = byId(cur.id), n = test.list.length;
  const stations = test.list.map((x, i) => (i ? `<span class="k ${i <= test.i ? 'f' : ''}"></span>` : '') + `<span class="s ${i < test.i ? 'ok' : i === test.i ? 'cur' : ''}"></span>`).join('');
  return `<div class="lesson"><div class="ltop"><button class="x" data-act="ask-quit-test" aria-label="Quitter le test">×</button><div class="line" aria-hidden="true">${stations}</div><span class="count">${test.i + 1} / ${n}</span></div>
    <p class="small mute" style="margin-bottom:14px">Mini-test · niveau ${lvl(it.l).code} · pas de correction pendant le test, tout est expliqué à la fin.</p>
    ${exerciseBody(it)}</div>`;
}
function viewTestRes() {
  const L = lvl(S.level);
  const blocks = [0, 1, 2, 3].map(b => { const a = test ? test.ans.filter(x => x.l === b) : []; return `<div><span class="small">${D.LEVELS[b].code}</span><b>${a.length ? `${a.filter(x => x.ok).length}/3` : '–'}</b><span class="small">${a.length ? (a.filter(x => x.ok).length >= 2 ? 'réussi' : 'à travailler') : 'non testé'}</span></div>`; }).join('');
  const wrong = test ? test.ans.filter(a => !a.ok) : [];
  const weak = [...new Set(wrong.map(a => a.t))].slice(0, 4);
  return `<section class="band blue"><div class="wrap">
    <p style="font:600 18px var(--f1);opacity:.85">Résultat du mini-test</p>
    <h1 style="margin-top:8px">Ton niveau de départ : ${L.code} · ${L.name}</h1>
    <p style="font-size:18px;margin-top:12px;max-width:40em">${esc(L.desc)}${V.stopped ? ' Le test s’est arrêté quand les questions sont devenues trop difficiles : c’est normal.' : ''}</p>
    ${tube(S.level, 0)}
    <div class="blocks">${blocks}</div>
    <div class="cta"><button class="btn sun big" data-act="first-lesson">Commencer ma première leçon</button><button class="btn ghost" data-act="home">Voir mon tableau de bord</button></div>
  </div></section>
  <section class="band"><div class="wrap" style="max-width:860px">
    ${weak.length ? `<h2>Ce qu’on va travailler en premier</h2><p class="mute" style="margin-top:8px">Les exercices de tes prochaines leçons insisteront sur ces points :</p><div class="fiches" style="margin-top:12px">${weak.map(t => `<button data-act="fiche" data-tag="${t}">${esc(D.TAGS[t].name)}</button>`).join('')}</div>` : '<h2>Aucune erreur : bravo !</h2>'}
    ${wrong.length ? `<h2 style="margin-top:36px">Tes réponses à revoir</h2><div class="notes" style="margin-top:14px">${wrong.map(a => {
      const it = byId(a.id);
      const right = it.k === 'mcq' ? it.o[it.a] : E.answersOf(it.en)[0];
      const why = a.res && a.res.errors && a.res.errors[0] ? a.res.errors[0].why : it.n;
      return `<div class="note"><span class="small mute">${esc(it.q || it.fr)}</span>${a.user ? `<div><s>${esc(a.user)}</s></div>` : '<div class="mute small">Pas de réponse</div>'}<div class="r">${esc(right)}</div><p class="small">${esc(why)}</p></div>`;
    }).join('')}</div>` : ''}
  </div></section>`;
}
function viewHome() {
  if (!planned) planned = E.buildSession(S, D, { audio: canAudio() });
  const L = S.level || 0, P = E.levelProgress(S, D.ITEMS);
  return `${topBar()}
  <section class="band blue" style="padding-bottom:56px"><div class="wrap hero">
    <div class="hero-head"><h1>Ligne ${lvl(L).code} → ${L < 3 ? lvl(L + 1).code : 'B1+'}</h1>
      <p>${L < 3 ? `Progression vers ${lvl(L + 1).code} : <b>${Math.round(P.value * 100)} %</b>` : 'Dernière station : on consolide tout.'}</p></div>
    ${tube(L, P.value)}
  </div></section>
  <section class="band" style="padding-top:0"><div class="wrap">
    <div class="lesson-card">
      <div><h2>Leçon du jour</h2><p class="mute" style="margin-top:6px">${planned.length} exercices · environ ${Math.max(4, Math.round(planned.length * 0.8))} minutes · adaptée à tes erreurs</p>${planSummary(planned)}</div>
      <div class="go"><div><p class="small mute" style="margin-bottom:6px">Thème des phrases</p><div class="seg" role="group">${Object.entries(D.THEMES).map(([k, n]) => `<button data-act="theme" data-v="${k}" aria-pressed="${(S.theme || 'all') === k}">${n}</button>`).join('')}</div></div>
        <button class="btn big" data-act="lesson">${S.ll === E.day() ? 'Encore une leçon' : 'Commencer la leçon'}</button></div>
    </div>
  </div></section>
  <section class="band" style="padding-top:0"><div class="wrap grid2">${streakPanel(false)}${goalPanel()}</div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><h2>Tes points à travailler</h2><p class="mute" style="margin-top:6px">Les plus fragiles d’abord. Ils reviennent automatiquement dans tes leçons.</p>${skillsBlock()}</div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><h2>Carnet d’erreurs</h2><div style="margin-top:12px">${mistakesBlock()}</div></div></section>
  ${verbsSection()}
  <section class="band" style="padding-top:0"><div class="wrap"><h2>Fiches de grammaire</h2><div class="fiches" style="margin-top:12px">${Object.keys(D.TAGS).map(t => `<button data-act="fiche" data-tag="${t}">${esc(D.TAGS[t].name)}</button>`).join('')}</div></div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><details class="settings" ${V.setOpen ? 'open' : ''}><summary>Réglages et sauvegarde</summary><div class="set-grid">
    <div><label for="goal">Objectif quotidien</label><select id="goal">${[20, 40, 80, 150].map(g => `<option value="${g}" ${S.goal === g ? 'selected' : ''}>${g} XP${g === 40 ? ' (conseillé)' : ''}</option>`).join('')}</select></div>
    <div><label for="rate">Vitesse de la voix</label><select id="rate">${[[0.75, 'Lente'], [0.9, 'Posée'], [1, 'Normale']].map(([v, n]) => `<option value="${v}" ${S.rate === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <label for="accent" style="margin-top:12px">Accent</label><select id="accent"><option value="us" ${S.accent !== 'uk' ? 'selected' : ''}>Américain (US)</option><option value="uk" ${S.accent === 'uk' ? 'selected' : ''}>Britannique (UK)</option></select></div>
    <div><label for="lang">Langue des explications</label><select id="lang">${[['fr+ar', 'Français + arabe'], ['fr', 'Français seulement'], ['ar', 'Arabe seulement']].map(([v, n]) => `<option value="${v}" ${(S.lang || 'fr+ar') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <p class="small mute" style="margin-top:8px">Traductions et prononciations écrites : aides approximatives, non relues par un locuteur arabophone.${aiOn() ? '' : ' Les explications de grammaire en arabe demandent Claude (indisponible ici).'}</p></div>
    <div><label for="engine">Voix utilisée</label><select id="engine">${[['auto', 'Automatique (conseillé)'], ['file', 'Enregistrements intégrés'], ['claude', 'Voix Claude'], ['browser', 'Voix du navigateur']].map(([v, n]) => `<option value="${v}" ${(S.engine || 'auto') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <p style="margin-top:10px"><button class="btn ghost" data-act="audio-diag">Tester le son</button></p></div>
    <div><p style="font-weight:600;margin-bottom:6px">Niveau</p><div class="seg">${D.LEVELS.map((x, i) => `<button data-act="set-level" data-v="${i}" aria-pressed="${S.level === i}">${x.code}</button>`).join('')}</div><p style="margin-top:8px"><button class="link" data-act="test">Refaire le mini-test</button></p></div>
    <div><p style="font-weight:600;margin-bottom:6px">Sauvegarde</p><p class="small mute">${db ? (synced ? 'Ta progression est enregistrée dans ce navigateur et synchronisée avec ton compte.' : 'Ta progression est enregistrée dans ce navigateur ; synchronisation avec ton compte en cours.') : 'Ta progression est enregistrée dans ce navigateur. Copie-la pour la transférer sur un autre appareil.'}</p>
      <div class="row-btns" style="margin-top:10px"><button class="btn ghost" data-act="export">Copier ma progression</button><button class="btn ghost" data-act="import">Importer une progression</button><button class="btn ghost" data-act="ask-reset">Tout effacer</button></div></div>
  </div></details></div></section>
  <footer class="band" style="padding-top:0"><div class="wrap"><p>${D.ITEMS.length} exercices, ${Object.keys(D.TAGS).length} fiches · ${aiOn() ? 'Phrases libres corrigées par Claude.' : 'Correction intégrée ; les phrases libres sont vérifiées de façon simplifiée.'} ${canAudio() ? '' : 'Aucune voix disponible ici : les exercices d’écoute sont désactivés.'}</p></div></footer>`;
}
function viewDone() {
  const ok = sess.results.filter(r => r.ok).length, n = sess.results.length;
  const errs = sess.results.filter(r => !r.ok).flatMap(r => r.errors).filter(e => !e.generic);
  const byTag = {};
  for (const e of errs) if (e.tag && D.TAGS[e.tag]) (byTag[e.tag] = byTag[e.tag] || []).push(e);
  const keep = Object.keys(byTag).sort((a, b) => byTag[b].length - byTag[a].length).slice(0, 4);
  const weak = E.weakTags(S, D.TAGS, S.level || 0, 3);
  const P = E.levelProgress(S, D.ITEMS), L = S.level || 0;
  return `${topBar()}
  <section class="band blue"><div class="wrap">
    <p style="font:600 18px var(--f1);opacity:.85">Leçon terminée</p>
    <h1 style="margin-top:8px">${ok === n ? 'Sans faute, bravo !' : ok >= n * 0.7 ? 'Belle leçon !' : 'Leçon terminée, et c’est comme ça qu’on progresse.'}</h1>
    <div class="blocks"><div><span class="small">Réponses justes</span><b>${ok} / ${n}</b></div><div><span class="small">XP gagnée</span><b>+${sess.xp}</b></div><div><span class="small">Série</span><b>${E.streakNow(S)} j</b></div><div><span class="small">Vers ${L < 3 ? lvl(L + 1).code : 'B1+'}</span><b>${Math.round(P.value * 100)} %</b></div></div>
    ${V.levelUp ? `<div class="strip" style="margin-top:22px"><h2>Tu es prêt(e) pour le niveau ${lvl(L + 1).code} !</h2><p style="margin-top:8px">Plus de 80 % de réussite sur tes derniers exercices de niveau ${lvl(L).code}.</p><div class="cta" style="margin-top:16px"><button class="btn sun" data-act="level-up">Passer en ${lvl(L + 1).code}</button><button class="btn ghost" data-act="dismiss-up">Rester encore un peu en ${lvl(L).code}</button></div></div>` : ''}
    <div class="cta"><button class="btn sun big" data-act="lesson-again">Encore une leçon</button><button class="btn ghost" data-act="home">Retour à l’accueil</button></div>
  </div></section>
  <section class="band"><div class="wrap grid2">${streakPanel(V.stamped)}
    <div class="panel"><h2>À retenir</h2>${keep.length ? `<ul class="why" style="margin-top:6px">${keep.map(t => [t, byTag[t]]).map(([t, es]) => `<li><b>${esc(D.TAGS[t].name)}</b><span>${ex(cap(es[0].why))}</span><button class="link" data-act="fiche" data-tag="${t}" style="justify-self:start">Revoir la fiche</button></li>`).join('')}</ul>` : '<p>Aucune erreur sur cette leçon.</p>'}
      ${weak.length ? `<p style="margin-top:16px"><b>Prochaine leçon :</b> on insistera sur ${esc(weak.map(t => D.TAGS[t].name).join(', '))}.</p>` : ''}</div></div></section>`;
}
const ENGINE_NAME = { file: 'Enregistrements intégrés', claude: 'Voix Claude', browser: 'Voix du navigateur' };
async function testEngine(eng) {
  if (!modal || modal.type !== 'audio') return;
  modal.res[eng] = { busy: true }; render();
  const t0 = Date.now();
  const r = await player.play(TEST_PHRASE, { only: eng, accent: S.accent || 'us', rate: S.rate || 1 });
  const last = player.log[0] || {};
  const detail = eng === 'file' ? (last.detail === 'uk' ? 'accent britannique' : 'accent américain') : (last.detail || '');
  const res = r.ok ? { ok: true, ms: Date.now() - t0, detail } : { ok: false, code: r.code, msg: AK.message(r.code) };
  if (modal && modal.type === 'audio') { modal.res[eng] = res; render(); }
}
function audioModal() {
  const av = player.available(), M = window.AUDIO_MANIFEST, en = player.voices();
  const info = {
    file: av.file ? `${player.fileCount()} phrases et mots enregistrés, voix ${esc(M.voices.us.name)} et ${esc(M.voices.uk.name)}.` : 'Fichiers audio absents.',
    claude: av.claude ? 'Disponible dans Claude. Accent non réglable.' : 'Indisponible ici (page ouverte hors de Claude, ou voix désactivée).',
    browser: !av.browser ? 'Non prise en charge par ce navigateur.' : en.length ? `${en.length} voix anglaise${en.length > 1 ? 's' : ''} : ${esc(en.slice(0, 4).map(v => v.name + ' (' + v.lang + ')').join(', '))}${en.length > 4 ? '…' : ''}` : 'Aucune voix anglaise détectée pour l’instant.'
  };
  const rows = ['file', 'claude', 'browser'].map(eng => {
    const r = modal.res[eng], h = (S.heard || {})[eng];
    let st = '';
    if (r && r.busy) st = '<p class="small">Lecture en cours…</p>';
    else if (r && r.ok) st = `<p class="small ok-t">La lecture a démarré (${r.ms} ms)${r.detail ? ' · ' + esc(r.detail) : ''}.</p>
      <p class="small" style="margin-top:6px">Tu as entendu « ${esc(TEST_PHRASE)} » ?</p><div class="row-btns" style="margin-top:6px"><button class="btn" data-act="heard" data-eng="${eng}" data-v="1" aria-pressed="${h === true}">Oui</button><button class="btn ghost" data-act="heard" data-eng="${eng}" data-v="0" aria-pressed="${h === false}">Non</button></div>`;
    else if (r) st = `<p class="small ko-t">Échec : ${esc(r.msg)} <span class="mute">(${esc(r.code)})</span></p>`;
    if (h === false && !(r && r.busy)) st += '<p class="small mute">Cette voix est évitée en mode automatique.</p>';
    return `<li><div><b>${ENGINE_NAME[eng]}</b><p class="small mute">${info[eng]}</p>${st}</div>${av[eng] ? `<button class="btn ghost" data-act="audio-test" data-eng="${eng}" ${r && r.busy ? 'disabled' : ''}>Tester</button>` : ''}</li>`;
  }).join('');
  const logRows = player.log.slice(0, 8).map(l => `<li>${new Date(l.at).toLocaleTimeString('fr-FR')} · ${ENGINE_NAME[l.engine]} · ${l.ok ? 'démarrée en ' + l.ms + ' ms' : 'échec ' + esc(l.code)} · « ${esc(l.text.slice(0, 40))} »</li>`).join('');
  return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">Diagnostic audio</h2>
    <p class="small">Teste chaque voix. L’appli vérifie que la lecture démarre vraiment, mais elle ne peut pas savoir si le son sort de ton appareil : c’est à toi de confirmer.</p>
    <ul class="diag">${rows}</ul>
    <details><summary>Je n’entends toujours rien</summary><ul class="tips small">
      <li>Monte le volume de l’appareil, pas seulement celui de la page.</li>
      <li>iPhone : désactive le mode silencieux (bouton sur le côté). Les voix du navigateur sont coupées en mode silencieux, pas les enregistrements intégrés.</li>
      <li>Vérifie la sortie audio : un casque Bluetooth peut être connecté sans que tu le portes.</li>
      <li>Un autre onglet ou une autre appli peut garder la main sur le son : ferme-les et réessaie.</li>
      <li>Sur ordinateur, sans voix anglaise installée, la voix du navigateur reste muette : les enregistrements intégrés n’en ont pas besoin.</li></ul></details>
    ${logRows ? `<details><summary>Journal des dernières lectures</summary><ul class="tips small">${logRows}</ul></details>` : ''}
    <div class="row-btns"><button class="btn ghost" data-act="close">Fermer</button></div></div></div>`;
}
// ---------- verbes et conjugaison ----------
const VB = window.Verbs;
function verbList() {
  const q = (V.vq || '').trim().toLowerCase(), f = V.vf || 'all';
  return VB.VERBS.filter(v => (f === 'all' || (f === 'irr') === v.irregular) && (!q || v.base.includes(q) || v.past.includes(q) || v.pp.includes(q) || v.fr.toLowerCase().includes(q) || v.ar.includes(q)));
}
function verbButtons() {
  const l = verbList();
  return l.length ? l.map(v => `<button data-act="verb" data-v="${v.base}"><b lang="en">${v.base}</b> <span class="small mute">${esc(v.fr.split(/[,;(]/)[0].trim())}</span></button>`).join('') : '<p class="mute">Aucun verbe ne correspond.</p>';
}
function verbsSection() {
  return `<section class="band" style="padding-top:0" id="verbes"><div class="wrap"><h2>Verbes et conjugaison</h2>
    <p class="mute" style="margin-top:6px">${VB.VERBS.length} verbes courants (vie quotidienne, travail, informatique). Touche un verbe pour voir ses formes et sa conjugaison à tous les temps.</p>
    <div class="vtools"><input id="vq" type="search" placeholder="Chercher : drink, boire, يشرب…" value="${esc(V.vq || '')}" aria-label="Chercher un verbe" autocomplete="off">
      <div class="seg" role="group">${[['all', 'Tous'], ['irr', 'Irréguliers'], ['reg', 'Réguliers']].map(([k, n]) => `<button data-act="vfilter" data-v="${k}" aria-pressed="${(V.vf || 'all') === k}">${n}</button>`).join('')}</div></div>
    <div class="fiches" id="vlist">${verbButtons()}</div></div></section>`;
}
const sayable = t => t.replace('he / she / it', 'he');
function verbModal() {
  const v = VB.VERBS.find(x => x.base === modal.verb), tid = modal.tense || 'ps';
  const T = VB.TENSES.find(t => t.id === tid), C = VB.conjugate(v, tid);
  const forms = [['Base', v.base], ['Prétérit', v.past], ['Participe passé', v.pp]];
  const row = t => `<li><span lang="en">${esc(t)}</span>${canAudio() ? `<button class="spk" data-act="say" data-text="${esc(sayable(t))}" aria-label="Écouter" title="Écouter">${icon('spk')}</button>` : ''}</li>`;
  return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt" class="vmodal">
    <h2 id="mt"><span lang="en">to ${esc(v.base)}</span> <span class="chip ${v.irregular ? 'y' : ''}">${v.irregular ? 'irrégulier' : 'régulier'}</span></h2>
    <p>${wantFr() ? esc(v.fr) : ''}${wantAr() ? arSpan(v.ar) : ''}</p>
    <table class="forms"><thead><tr><th></th><th>Anglais</th>${wantFr() ? '<th>Se prononce</th>' : ''}${wantAr() ? '<th>النطق</th>' : ''}<th></th></tr></thead><tbody>
      ${forms.map(([n, f], i) => `<tr><th>${n}</th><td lang="en"><b>${esc(f)}</b></td>${wantFr() ? `<td>${esc(v.pf[i] || '')}</td>` : ''}${wantAr() ? `<td lang="ar" dir="rtl" class="pa">${esc(v.pa[i] || '')}</td>` : ''}<td>${canAudio() ? `<button class="spk" data-act="say" data-text="${esc(f.replace(' / ', ', '))}" aria-label="Écouter ${esc(f)}">${icon('spk')}</button>` : ''}</td></tr>`).join('')}
    </tbody></table>
    <label for="vtense" class="lbl">Temps</label>
    <select id="vtense">${VB.TENSES.map(t => `<option value="${t.id}" ${t.id === tid ? 'selected' : ''}>${t.name} : ${t.fr}</option>`).join('')}</select>
    <div class="key"><p class="lbl">Quand l’utiliser</p><p>${ex(T.use)}</p>
      ${tid === 'pastc' || tid === 'used' || tid === 'past' ? `<p class="small" style="margin-top:8px">${ex("L'imparfait français n'a pas un seul équivalent en anglais : action en cours dans le passé = past continuous (I was working) ; habitude passée = used to (I used to work) ; état ou description = past simple (I was tired, it was cold).")}</p>` : ''}</div>
    <div class="conj"><div><p class="lbl">Affirmation</p><ul>${C.aff.map(row).join('')}</ul></div>
      <div><p class="lbl">Négation</p><ul>${C.neg.map(row).join('')}</ul></div>
      <div><p class="lbl">Question</p><ul>${C.q.map(row).join('')}</ul></div></div>
    <p class="small mute">Les formes conjuguées n’ont pas d’enregistrement intégré : elles sont lues par la voix Claude ou celle du navigateur.</p>
    <div class="row-btns"><button class="btn ghost" data-act="close">Fermer</button></div></div></div>`;
}
function viewModal() {
  if (!modal) return '';
  if (modal.type === 'verb') return verbModal();
  if (modal.type === 'audio') return audioModal();
  if (modal.type === 'fiche') {
    const T = D.TAGS[modal.tag];
    return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${esc(T.name)}</h2><p>${ex(T.fiche)}</p>
      <ul class="ex">${T.ex.map(([en, fr]) => `<li><div><b lang="en">${esc(en)}</b><br><span class="small mute">${bi(fr)}</span></div>${spk(en)}</li>`).join('')}</ul>
      <div class="row-btns">${V.view !== 'lesson' && V.view !== 'test' ? `<button class="btn" data-act="train" data-tag="${modal.tag}">S’entraîner sur ce point</button>` : ''}<button class="btn ghost" data-act="close">Fermer</button></div></div></div>`;
  }
  if (modal.type === 'confirm') {
    return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${esc(modal.title)}</h2><p>${esc(modal.text)}</p>
      <div class="row-btns"><button class="btn" data-act="close">${esc(modal.no)}</button><button class="btn ghost" data-act="${modal.act}">${esc(modal.yes)}</button></div></div></div>`;
  }
  if (modal.type === 'io') {
    return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${modal.mode === 'export' ? 'Ta progression' : 'Importer une progression'}</h2>
      <p class="small mute">${modal.mode === 'export' ? (modal.copied ? 'Copiée dans le presse-papiers. Colle-la dans « Importer » sur ton autre appareil.' : 'Sélectionne ce texte et copie-le, puis colle-le dans « Importer » sur ton autre appareil.') : 'Colle ici le texte copié depuis un autre appareil. Il remplacera la progression actuelle.'}</p>
      <textarea id="io" rows="6" spellcheck="false" ${modal.mode === 'export' ? 'readonly' : ''}>${esc(modal.mode === 'export' ? JSON.stringify(S) : '')}</textarea>
      ${modal.err ? `<p style="color:var(--ko)">${esc(modal.err)}</p>` : ''}
      <div class="row-btns">${modal.mode === 'import' ? '<button class="btn" data-act="do-import">Importer</button>' : ''}<button class="btn ghost" data-act="close">Fermer</button></div></div></div>`;
  }
  return '';
}

// ---------- rendu principal ----------
function isTyping() { return document.activeElement && document.activeElement.id === 'say'; }
function render(top) {
  const v = V.view;
  const body = v === 'intro' ? viewIntro() : v === 'test' ? viewTest() : v === 'testres' ? viewTestRes() : v === 'lesson' ? viewLesson() : v === 'done' ? viewDone() : viewHome();
  const had = isTyping();
  app.innerHTML = body + viewModal();
  if (top) window.scrollTo(0, 0);
  const ta = document.getElementById('say');
  if (ta && !cur.checked && (had || top) && !modal) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
  syncAudioUI();
  fillArabic();
  player.prefetch([...new Set([...document.querySelectorAll('[data-act="say"],[data-act="say-word"]')].map(b => b.dataset.text))], S.accent);
}

// ---------- événements ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'close-bg' && e.target !== b) return;
  switch (act) {
    case 'test': modal = null; startTest(); break;
    case 'skip-test': skipTest(); break;
    case 'first-lesson': case 'lesson': startSession('daily'); break;
    case 'lesson-again': planned = null; startSession('daily'); break;
    case 'train': modal = null; startSession('tag', b.dataset.tag); break;
    case 'mistakes': startSession('mistakes'); break;
    case 'home': V = { view: 'home' }; planned = null; render(true); break;
    case 'theme': S.theme = b.dataset.v; planned = null; save(); render(); break;
    case 'tile': if (!cur.checked) { cur.built.push(+b.dataset.i); render(); } break;
    case 'untile': if (!cur.checked) { cur.built.splice(+b.dataset.k, 1); render(); } break;
    case 'typemode': cur.typing = true; cur.typed = cur.built.map(i => cur.tiles[i]).join(' '); render(true); break;
    case 'pick': if (!cur.checked) { cur.choice = b.dataset.v; render(); } break;
    case 'choose': if (!cur.checked) { cur.choice = +b.dataset.i; render(); } break;
    case 'check': doCheck(false); break;
    case 'idk': doCheck(true); break;
    case 'continue': doContinue(); break;
    case 'override': override(); break;
    case 'ai-valid': aiValid(); break;
    case 'ai-explain': aiExplain(); break;
    case 'say': case 'say-word': speak(b.dataset.text, 'normal', !!b.dataset.restart); break;
    case 'say-slow': speak(b.dataset.text, 'slow', !!b.dataset.restart); break;
    case 'words': { const t = b.dataset.text; if (openWords.has(t)) openWords.delete(t); else openWords.add(t); render(); break; }
    case 'audio-diag': player.reset(); modal = { type: 'audio', res: {} }; render(); break;
    case 'toast-close': player.clearError(); break;
    case 'audio-test': testEngine(b.dataset.eng); break;
    case 'heard': { S.heard = Object.assign({}, S.heard, { [b.dataset.eng]: b.dataset.v === '1' }); if (b.dataset.v === '1') delete player.broken[b.dataset.eng]; save(); render(); break; }
    case 'fiche': modal = { type: 'fiche', tag: b.dataset.tag }; render(); break;
    case 'verb': modal = { type: 'verb', verb: b.dataset.v, tense: 'ps' }; render(); break;
    case 'vfilter': V.vf = b.dataset.v; render(); break;
    case 'close': case 'close-bg': modal = null; render(); break;
    case 'ask-quit': modal = { type: 'confirm', title: 'Quitter la leçon ?', text: 'Les réponses déjà données sont gardées. La série du jour compte quand une leçon est terminée.', yes: 'Quitter', no: 'Continuer la leçon', act: 'quit' }; render(); break;
    case 'quit': quit(); break;
    case 'ask-quit-test': modal = { type: 'confirm', title: 'Quitter le mini-test ?', text: S.level === null ? 'Tu pourras le recommencer quand tu veux.' : 'Ton niveau actuel est conservé.', yes: 'Quitter', no: 'Continuer le test', act: 'quit-test' }; render(); break;
    case 'quit-test': modal = null; test = null; cur = null; V = { view: S.level === null ? 'intro' : 'home' }; render(true); break;
    case 'set-level': S.level = +b.dataset.v; planned = null; save(); render(); break;
    case 'level-up': S.level = Math.min(3, (S.level || 0) + 1); planned = null; save(); V.levelUp = false; render(); break;
    case 'dismiss-up': V.levelUp = false; render(); break;
    case 'export': modal = { type: 'io', mode: 'export' }; render();
      try { navigator.clipboard.writeText(JSON.stringify(S)).then(() => { if (modal && modal.mode === 'export') { modal.copied = true; render(); } }).catch(() => {}); } catch (err) { /* copie manuelle */ }
      break;
    case 'import': modal = { type: 'io', mode: 'import' }; render(); break;
    case 'do-import': {
      try { const x = JSON.parse(document.getElementById('io').value); if (!x || x.v !== 1) throw new Error(); S = Object.assign(E.blank(), x); save(); modal = null; planned = null; V = { view: S.level === null ? 'intro' : 'home' }; render(true); }
      catch (err) { modal.err = 'Ce texte n’est pas une progression valide.'; render(); }
      break;
    }
    case 'ask-reset': modal = { type: 'confirm', title: 'Tout effacer ?', text: 'Ta progression, ta série et ton carnet d’erreurs seront supprimés de cet appareil.', yes: 'Tout effacer', no: 'Annuler', act: 'reset' }; render(); break;
    case 'reset': { const keep = { goal: S.goal, rate: S.rate, lang: S.lang, accent: S.accent, engine: S.engine, heard: S.heard }; S = Object.assign(E.blank(), keep); save(); modal = null; planned = null; V = { view: 'intro' }; render(true); break; }
  }
});
// Garder le panneau des réglages ouvert quand la page est redessinée.
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('settings')) V.setOpen = e.target.open; }, true);
document.addEventListener('input', e => {
  if (e.target.id === 'vq') { V.vq = e.target.value; const l = document.getElementById('vlist'); if (l) l.innerHTML = verbButtons(); return; }
  if (e.target.id === 'say' && cur) {
    cur.typed = e.target.value;
    const c = document.getElementById('check'); if (c) c.disabled = !cur.typed.trim();
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'goal') { S.goal = +e.target.value; save(); render(); }
  if (e.target.id === 'rate') { S.rate = +e.target.value; save(); }
  if (e.target.id === 'vtense' && modal && modal.type === 'verb') { modal.tense = e.target.value; render(); }
  if (e.target.id === 'lang') { S.lang = e.target.value; arFailed = false; save(); render(); }
  if (e.target.id === 'accent') { S.accent = e.target.value === 'uk' ? 'uk' : 'us'; save(); }
  if (e.target.id === 'engine') { S.engine = e.target.value; player.reset(); save(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modal) { modal = null; render(); return; }
  if (e.key !== 'Enter' || e.shiftKey || modal || e.isComposing) return;
  if (V.view !== 'lesson' && V.view !== 'test') return;
  if (e.target.tagName === 'BUTTON' && e.target.id !== 'say') return;
  if (!cur) return;
  if (!cur.checked) { if (e.target.id === 'say' || e.target === document.body) { e.preventDefault(); doCheck(false); } }
  else if (V.view === 'lesson' && !cur.busy) { e.preventDefault(); doContinue(); }
});

// ---------- démarrage ----------
function start(data) {
  try {
    if (data && data.V && data.V.view === 'lesson' && data.sess && data.cur && byId(data.cur.id)) { V = data.V; sess = data.sess; cur = data.cur; cur.busy = false; }
    else if (data && data.V && data.V.view === 'test' && data.test && data.cur) { V = data.V; test = data.test; cur = data.cur; cur.busy = false; }
  } catch (e) { /* nouvel état */ }
  render(true);
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => JSON.parse(JSON.stringify({ V, sess, test, cur: cur && Object.assign({}, cur, { res: null, checked: false, busy: false, committed: false }) })));
  initClaude();
  initSync();
}
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
}
