/* Interface : état, synchronisation, audio, séances d'exercices, puis écrans (accueil, parcours, leçon, exercice, révisions, profil).
   Design system : css/app.css. Contenu des leçons : js/lessons.js. */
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
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(E.blank(), { lessons: {}, rev: {}, fav: {}, vst: {} }, s); } catch (e) { /* stockage indisponible */ }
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
    if (V.view === 'profile') render();
  } catch (e) { /* on reste en local */ }
}

// ---------- Claude : correction libre, voix ----------
function initClaude() {
  if (!window.claude || !window.claude.use) return;
  window.claude.use('sample').then(s => { ai = s; if (!NO_NAV.has(V.view)) render(); }).catch(() => {});
  window.claude.use('tts').then(t => { if (!t) return; player.setTts(t); if (!NO_NAV.has(V.view) || (modal && modal.type === 'audio')) render(); }).catch(() => {});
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
// Fragments anglais : toujours isolés et écrits de gauche à droite, même au milieu d'un texte arabe.
const enBdi = t => `<bdi class="en" lang="en" dir="ltr">${esc(t)}</bdi>`;
// Textes des leçons : {…} marque un fragment anglais.
const rich = t => String(t == null ? '' : t).split(/\{([^}]*)\}/).map((x, i) => i % 2 ? enBdi(x) : esc(x)).join('');
// Texte arabe quelconque (traduction de Claude) : chaque passage en lettres latines est isolé.
const LAT = /[A-Za-z][A-Za-z0-9'’,\/+\-. …?!]*[A-Za-z0-9?!…]|[A-Za-z]/g;
function arRich(t) {
  t = String(t == null ? '' : t);
  let out = '', i = 0;
  for (const m of t.matchAll(LAT)) { out += esc(t.slice(i, m.index)) + enBdi(m[0]); i = m.index + m[0].length; }
  return out + esc(t.slice(i));
}
const arSpan = t => `<span class="ar" dir="rtl" lang="ar">${arRich(t)}</span>`;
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
  const frP = `<p class="fr" lang="fr">${esc(fr)}</p>`;
  if (!wantAr() || !fr) return frP;
  const ar = arCache[fr];
  const arPart = ar ? `<p class="ar" dir="rtl" lang="ar">${arRich(ar)}</p>` : `<p class="ar wait" dir="rtl" lang="ar" data-ar="${esc(fr)}">${aiOn() && !arFailed ? '… الترجمة' : ''}</p>`;
  return (wantFr() || !ar ? frP : '') + arPart;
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
    if (ar) { n.innerHTML = arRich(ar); n.classList.remove('wait'); n.removeAttribute('data-ar'); }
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
    t.innerHTML = `<p><b>Pas de son.</b> ${esc(st.error.text)}</p><div class="row-btns"><button class="btn cta" data-act="audio-diag">Diagnostic audio</button><button class="btn ghost" data-act="toast-close">Fermer</button></div>`;
  } else if (t) t.remove();
}
player.on(syncAudioUI);

// ---------- leçons ----------
function startSession(mode, tag, course) {
  const list = mode === 'daily' && planned ? planned : E.buildSession(S, D, { mode, tag, audio: canAudio() });
  if (!list.length) return;
  planned = null;
  // back : écran où revenir si l'élève quitte ; course : leçon du parcours dont ce sont les exercices.
  sess = { mode, tag, list, i: 0, results: [], xp: 0, remed: 0, course: course || null, back: NO_NAV.has(V.view) ? 'home' : V.view, backTag: V.tag || null };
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
  // Leçon validée à partir de 60 % de bonnes réponses à ses exercices.
  if (sess.course) { const r = lessonRec(sess.course, true), okN = sess.results.filter(x => x.ok).length; r.ex = E.day(); r.score = Math.round(okN / Math.max(1, sess.results.length) * 100); if (r.score >= 60) r.done = r.done || E.day(); r.step = Math.max(r.step || 0, 3); }
  const prog = E.levelProgress(S, D.ITEMS);
  save();
  V = { view: 'done', stamped, levelUp: prog.ready };
  render(true);
}
function quit() {
  if (cur && cur.checked) commit();
  const back = sess && sess.back, tag = sess && (sess.course || sess.backTag);
  sess = null; cur = null; modal = null; planned = null;
  V = back === 'course' && tag ? { view: 'course', tag, step: 3 } : { view: back && VIEWS[back] && !NO_NAV.has(back) ? back : 'home' };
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


// ---------- parcours et leçons : état réel ----------
const LS = window.Lessons;
const ALL_LESSONS = LS.PATH.flatMap(p => p.modules.flatMap((m, mi) => m.lessons.map(tag => ({ tag, level: p.level, module: m.title, mi }))));
function lessonRec(tag, create) { S.lessons = S.lessons || {}; return S.lessons[tag] || (create ? (S.lessons[tag] = { step: 0 }) : null); }
// Une leçon est « terminée » quand sa série d'exercices a été réussie à 60 % au moins une fois.
function lessonState(tag) {
  const r = lessonRec(tag), n = S.tags[tag] ? S.tags[tag].n : 0;
  const steps = r ? Math.min(5, (r.step || 0) + 1) : 0;
  if (r && r.done) return { status: 'done', pct: 100, steps: 5, n };
  if (r || n) return { status: 'doing', pct: Math.max(10, Math.round(Math.min(4, Math.max(steps, n ? 3 : 0)) / 5 * 100)), steps, n };
  return { status: 'new', pct: 0, steps: 0, n: 0 };
}
function nextLesson() {
  const L = S.level || 0, st = x => lessonState(x.tag).status;
  return ALL_LESSONS.find(x => x.level <= L && st(x) === 'doing' && lessonRec(x.tag))
    || ALL_LESSONS.find(x => x.level === L && st(x) !== 'done')
    || ALL_LESSONS.find(x => x.level <= L && st(x) !== 'done')
    || ALL_LESSONS.find(x => st(x) !== 'done') || null;
}
const lessonSize = tag => E.buildSession(S, D, { mode: 'tag', tag, audio: canAudio() }).length;
const lessonMinutes = tag => 3 + Math.round(lessonSize(tag) * 0.8);
const dueIds = () => Object.entries(S.items).filter(([id, x]) => x.box < 5 && x.due <= E.day() && D.ITEMS.some(i => i.id === id)).map(([id]) => id);
const masteredCount = () => Object.values(S.items).filter(x => x.box >= 3).length;
const recentAcc = () => { const last = S.hist.slice(-40); return last.length ? Math.round(last.filter(h => h.ok).length / last.length * 100) : null; };
const tagStatus = s => s == null ? ['Pas encore vu', 'new'] : s < 0.45 ? ['À retravailler', 'ko'] : s < 0.62 ? ['Fragile', 'warn'] : s < 0.8 ? ['En progrès', 'info'] : ['Solide', 'ok'];
const plural = (n, w, ws) => `${n} ${n > 1 ? (ws || w + 's') : w}`;

// ---------- composants réutilisables ----------
const badge = (text, kind = '') => `<span class="badge ${kind}">${text}</span>`;
const bar = (pct, kind = '', label = '') => `<div class="progress ${kind}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" ${label ? `aria-label="${esc(label)}"` : ''}><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%"></i></div>`;
const ring = (pct, inner) => `<div class="ring" style="--p:${Math.max(0, Math.min(100, pct))}" role="img" aria-label="${Math.round(pct)} %"><div>${inner}</div></div>`;
// Bloc bilingue : français et arabe dans deux blocs séparés, selon la langue choisie.
function biBlock(fr, ar, cls = '') {
  return `<div class="bi ${cls}">${wantFr() || !ar ? `<p class="fr" lang="fr">${rich(fr)}</p>` : ''}${wantAr() && ar ? `<p class="ar" lang="ar" dir="rtl">${rich(ar)}</p>` : ''}</div>`;
}
// Carte « phrase » : anglais, traductions, écoute, prononciation écrite.
function sayCard(en, fr, o = {}) {
  const ar = AR[fr];
  return `<li class="say-card"><p class="en-line" lang="en">${esc(en)}</p>
    ${wantFr() || !ar ? `<p class="tr-fr" lang="fr">${esc(fr)}</p>` : ''}${wantAr() && ar ? `<p class="ar" lang="ar" dir="rtl">${arRich(ar)}</p>` : ''}
    <div class="say-tools">${spk(en, { noPron: !o.pron })}</div></li>`;
}
function tabBar() {
  const tab = { verbs: 'practice', pron: 'practice', course: 'path' }[V.view] || V.view;
  const due = dueIds().length;
  const items = [['home', 'home', 'Accueil'], ['path', 'path', 'Parcours'], ['practice', 'play', 'Pratiquer'], ['review', 'refresh', 'Réviser'], ['profile', 'user', 'Profil']];
  return `<nav class="nav" aria-label="Navigation principale"><div class="nav-brand"><span class="logo" aria-hidden="true">${icon('cap')}</span><b>Anglais pas à pas</b></div>
    ${items.map(([v, ic, n]) => `<button data-act="go" data-v="${v}" ${tab === v ? 'aria-current="page"' : ''}>${icon(ic)}<span>${n}</span>${v === 'review' && due ? `<i class="dotn" aria-label="${due} à réviser">${due}</i>` : ''}</button>`).join('')}</nav>`;
}
function pageHead(title, sub, back) {
  return `<header class="page-head">${back ? `<button class="icon-btn" data-act="go" data-v="${back}" aria-label="Retour">${icon('back')}</button>` : ''}<div><h1>${esc(title)}</h1>${sub ? `<p class="mute">${sub}</p>` : ''}</div></header>`;
}
function weekStrip(stamp) {
  const today = E.day(), dow = (new Date().getDay() + 6) % 7, start = E.addDays(today, -dow);
  return `<div class="week" aria-label="Cette semaine">${DAYS.map((x, i) => { const d = E.addDays(start, i), on = !!(S.sd && S.sd[d]); return `<span class="${on ? 'on' : ''} ${d === today ? 'now' : ''} ${d > today ? 'fut' : ''} ${d === today && stamp ? 'stamp' : ''}" title="${d}"><small>${x}</small><i>${on ? icon('check') : ''}</i></span>`; }).join('')}</div>`;
}
function calendar() {
  const today = E.day(), dow = (new Date().getDay() + 6) % 7, start = E.addDays(today, -dow - 28);
  let h = DAYS.map(x => `<span class="h">${x}</span>`).join('');
  for (let i = 0; i < 35; i++) { const dd = E.addDays(start, i), on = !!(S.sd && S.sd[dd]); h += `<span class="${on ? 'on' : ''} ${dd === today ? 'now' : ''} ${dd > today ? 'fut' : ''}" title="${dd}">${+dd.slice(8)}</span>`; }
  return `<div class="cal" aria-label="Les 5 dernières semaines">${h}</div>`;
}
function tube(level, p, label = 'Tu es ici') {
  const pos = Math.min(3, level + (level < 3 ? p : 0));
  return `<div class="tube"><div class="rail"><i style="width:${(pos / 3 * 100).toFixed(1)}%"></i></div>
    <span class="you" style="left:${(12.5 + pos / 3 * 75).toFixed(1)}%">${esc(label)}</span>
    <ol class="stops">${D.LEVELS.map((L, i) => `<li class="${i < level ? 'done' : i === level ? 'here' : ''}"><span class="dot"></span><b>${L.code}</b><small>${L.name}</small></li>`).join('')}</ol></div>`;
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
// Illustration originale de la carte « leçon du jour » : deux bulles qui se répondent.
const ART = `<svg class="art" viewBox="0 0 160 130" aria-hidden="true"><circle cx="118" cy="34" r="30" fill="var(--sun)" opacity=".28"/><circle cx="34" cy="104" r="20" fill="var(--violet)" opacity=".16"/>
  <path d="M30 22h70a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14H62l-18 14v-14H30a14 14 0 0 1-14-14V36a14 14 0 0 1 14-14z" fill="var(--primary)"/>
  <text x="65" y="58" text-anchor="middle" font-family="var(--f1)" font-weight="800" font-size="24" fill="#fff">Hello</text>
  <path d="M84 70h46a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12h-4v12l-14-12H84a12 12 0 0 1-12-12V82a12 12 0 0 1 12-12z" fill="var(--card)" stroke="var(--line)" stroke-width="2"/>
  <path d="M90 92c5-9 9-9 13 0s8 9 13 0 8-9 12 0" fill="none" stroke="var(--violet)" stroke-width="3.5" stroke-linecap="round"/></svg>`;

// ---------- écrans : mini-test ----------
function viewIntro() {
  return `<div class="screen narrow intro">
    <div class="brand-row"><span class="logo" aria-hidden="true">${icon('cap')}</span><b>Anglais pas à pas</b></div>
    <section class="card hero-card">${ART}<h1>Trouvons d’abord ton niveau</h1>
      <p>12 questions au maximum, environ 4 minutes. Le test s’arrête tout seul quand les questions deviennent trop difficiles.</p>
      <div class="stack-s"><button class="btn cta big block" data-act="test">${icon('play')} Commencer le mini-test</button><button class="btn ghost block" data-act="skip-test">Je débute complètement</button></div></section>
    <ul class="feat">
      <li>${icon('path')}<div><b>Un parcours clair</b><p class="mute">Des leçons courtes, niveau par niveau, de A0 à B1.</p></div></li>
      <li>${icon('check')}<div><b>Chaque faute expliquée</b><p class="mute">Le mot fautif, la correction et la règle, en français et en arabe.</p></div></li>
      <li>${icon('spk')}<div><b>Tout s’écoute</b><p class="mute">Chaque phrase, à vitesse normale ou lente, avec la prononciation écrite.</p></div></li>
      <li>${icon('refresh')}<div><b>Des révisions au bon moment</b><p class="mute">Ce que tu oublies revient tout seul dans tes séances.</p></div></li>
    </ul></div>`;
}
function viewTestRes() {
  const L = lvl(S.level);
  const blocks = [0, 1, 2, 3].map(b => { const a = test ? test.ans.filter(x => x.l === b) : []; const okN = a.filter(x => x.ok).length; return `<div class="stat"><small>${D.LEVELS[b].code}</small><b>${a.length ? `${okN}/3` : '–'}</b><small>${a.length ? (okN >= 2 ? 'réussi' : 'à travailler') : 'non testé'}</small></div>`; }).join('');
  const wrong = test ? test.ans.filter(a => !a.ok) : [];
  const weak = [...new Set(wrong.map(a => a.t))].slice(0, 4);
  return `<div class="screen narrow">
    <section class="card hero-card"><p class="eyebrow">Résultat du mini-test</p><h1>Ton niveau de départ : ${L.code} · ${L.name}</h1>
      <p>${esc(L.desc)}${V.stopped ? ' Le test s’est arrêté quand les questions sont devenues trop difficiles : c’est normal.' : ''}</p>
      ${tube(S.level, 0)}<div class="stats4">${blocks}</div>
      <div class="stack-s"><button class="btn cta big block" data-act="first-lesson">${icon('play')} Commencer ma première leçon</button><button class="btn ghost block" data-act="go" data-v="home">Voir l’accueil</button></div></section>
    ${weak.length ? `<section class="card"><h2>Ce qu’on va travailler en premier</h2><div class="chips-wrap">${weak.map(t => `<button class="chip-btn" data-act="course" data-tag="${t}">${esc(D.TAGS[t].name)}</button>`).join('')}</div></section>` : '<section class="card"><h2>Aucune erreur : bravo !</h2></section>'}
    ${wrong.length ? `<section><h2>Tes réponses à revoir</h2><div class="notes">${wrong.map(a => {
      const it = byId(a.id), right = it.k === 'mcq' ? it.o[it.a] : E.answersOf(it.en)[0], why = a.res && a.res.errors && a.res.errors[0] ? a.res.errors[0].why : it.n;
      return `<div class="note"><span class="small mute">${esc(it.q || it.fr)}</span>${a.user ? `<div><s>${esc(a.user)}</s></div>` : '<div class="mute small">Pas de réponse</div>'}<div class="r" lang="en">${esc(right)}</div><p class="small">${esc(why)}</p></div>`;
    }).join('')}</div></section>` : ''}</div>`;
}

// ---------- écrans : exercice ----------
function exerciseBody(it) {
  const checked = cur.checked, res = cur.res;
  let h = `<div class="ex-meta">${badge(KIND[it.k], 'primary')}${V.view === 'lesson' && cur.why && WHY[cur.why] ? badge(WHY[cur.why], cur.why === 'weak' || cur.why === 'remed' ? 'sun' : '') : ''}${V.view === 'lesson' ? badge(esc(D.TAGS[it.t].name)) : ''}</div>`;
  if (it.k === 'mcq') {
    h += `<section class="card ex-card"><p class="prompt">${esc(it.q)}</p></section>
      <div class="opts" role="group" aria-label="Réponses">${it.o.map((o, i) => `<button data-act="choose" data-i="${i}" aria-pressed="${cur.choice === i}" ${checked ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  } else if (it.k === 'gap') {
    const right = E.answersOf(it.en)[0];
    const slot = checked ? `<span class="slot ${cur.ok ? 'good' : 'fixed'}">${esc(right)}</span>` : `<span class="slot ${cur.choice ? 'set' : ''}">${esc(cur.choice || ' ')}</span>`;
    h += `<section class="card ex-card"><p class="gapline" lang="en">${esc(it.s).replace('___', slot)}</p>
        ${checked ? `<div class="say-tools">${spk(it.s.replace('___', right))}</div>` : ''}
        <div class="tr-block">${wantFr() || !AR[it.fr] ? `<p class="tr-fr" lang="fr">${esc(it.fr)}</p>` : ''}${wantAr() && AR[it.fr] ? `<p class="ar" lang="ar" dir="rtl">${arRich(AR[it.fr])}</p>` : ''}</div></section>
      <div class="opts" role="group" aria-label="Réponses">${it.o.split('/').map(o => {
        const st = !checked ? '' : E.normText(o) === E.normText(right) ? 'good' : cur.choice === o ? 'bad' : 'dim';
        return `<button class="${st}" data-act="pick" data-v="${esc(o)}" aria-pressed="${cur.choice === o}" ${checked ? 'disabled' : ''} lang="en">${esc(o)}${st === 'good' ? icon('check') : st === 'bad' ? icon('x') : ''}</button>`;
      }).join('')}</div>`;
  } else if (it.k === 'listen') {
    const a = answersFor(it)[0];
    h += `<section class="card ex-card"><p class="prompt">Écoute, puis écris la phrase en anglais.</p><div class="play">
      <button class="btn primary" data-act="say" data-restart="1" data-text="${esc(a)}">${icon('spk')} Écouter</button><button class="btn soft" data-act="say-slow" data-restart="1" data-text="${esc(a)}">Plus lentement</button></div></section>` + typeBox('Écris ce que tu entends…');
  } else {
    h += `<section class="card ex-card"><div class="prompt-bi">${wantFr() || !AR[it.fr] ? `<p class="prompt" lang="fr">${esc(it.fr)}</p>` : ''}${wantAr() && AR[it.fr] ? `<p class="ar prompt-ar" lang="ar" dir="rtl">${arRich(AR[it.fr])}</p>` : ''}</div>`;
    if (it.k === 'fix') h += `<p class="sub">Cette phrase contient une erreur. Corrige-la :</p><p class="wrong-src" lang="en">${esc(it.w)}</p>${pronLine(it.w)}`;
    if (it.k === 'free') h += `<p class="sub">Écris une ou deux phrases en anglais. ${aiOn() ? 'Claude corrigera ta phrase, quelle qu’elle soit.' : 'Plusieurs réponses sont possibles.'}</p>`;
    h += '</section>';
    if (it.k === 'build' && !cur.typing) {
      h += `<div class="zone"><div class="answer" aria-label="Ta phrase">${cur.built.map((ti, k) => `<button class="tile" data-act="untile" data-k="${k}" ${checked ? 'disabled' : ''} lang="en">${esc(cur.tiles[ti])}</button>`).join('')}</div>
        <div class="bank">${cur.tiles.map((w, i) => `<button class="tile ${cur.built.includes(i) ? 'used' : ''}" data-act="tile" data-i="${i}" ${checked || cur.built.includes(i) ? 'disabled tabindex="-1"' : ''} lang="en">${esc(w)}</button>`).join('')}</div>
        ${checked ? '' : `<p class="center"><button class="link" data-act="typemode">Écrire au clavier plutôt</button></p>`}</div>`;
    } else h += typeBox(it.k === 'free' ? 'Ta phrase en anglais…' : 'En anglais…');
  }
  return h;
}
function typeBox(ph) {
  const it = byId(cur.id);
  return `<div class="zone"><label class="lbl" for="say">Ta réponse</label><textarea id="say" class="say" lang="en" rows="3" data-w="${it.k === 'fix' ? esc(it.w) : ''}" placeholder="${esc(ph)}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" ${cur.checked ? 'disabled' : ''}>${esc(cur.typed)}</textarea></div>`;
}
function dock(it) {
  if (cur.busy && !cur.checked) return `<footer class="dock"><div class="busy"><i></i>Claude lit ta phrase…</div></footer>`;
  if (!cur.checked) {
    const ready = it.k === 'fix' ? cur.typed.trim() && cur.typed.trim() !== it.w.trim() : userText(it).trim() || (it.k === 'mcq' && cur.choice != null);
    return `<footer class="dock"><button class="btn ghost" data-act="idk">Je ne sais pas</button><button class="btn primary big grow" id="check" data-act="check" ${ready ? '' : 'disabled'}>${V.view === 'test' ? 'Valider' : 'Vérifier'}</button></footer>`;
  }
  return `<footer class="dock ${cur.ok ? 'ok' : 'ko'}"><button class="btn ${cur.ok ? 'good' : 'primary'} big grow" id="continue" data-act="continue">Continuer ${icon('next')}</button></footer>`;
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
  let h = `<section class="fb ${ok ? 'ok' : 'ko'}" role="status"><h2>${icon(ok ? 'check' : 'info')}${title}</h2>`;
  if (r.aiFail) h += `<p class="small mute">${esc(r.aiFail)}</p>`;
  const ans = r.best || '';
  const line = (label, html, text) => `<div class="fb-line"><p class="lbl">${label}</p><p class="sent" lang="en">${html}</p>${text ? `<div class="say-tools">${spk(text)}</div>` : ''}</div>`;
  if (!ok && !r.skipped && cur.user && it.k !== 'gap') h += line('Ta réponse', r.mode === 'free' ? esc(cur.user) : marked(r.U, r.ops, 'u') || esc(cur.user));
  if (r.mode === 'free') {
    h += `<div class="fb-line"><p class="lbl">${ok ? 'Ta phrase est correcte. D’autres façons de le dire' : 'Exemples de bonnes réponses'}</p>${E.answersOf(it.en).slice(0, 3).map(a => `<p class="sent" lang="en">${esc(a)}</p><div class="say-tools">${spk(a)}</div>`).join('')}</div>`;
    if (r.missing && r.missing.length) h += `<p>Ta phrase ne répond pas encore à toute la consigne : relis-la et compare avec les exemples.</p>`;
    if (ok && !aiOn()) h += `<p class="small mute">Vérification simplifiée : je n’ai pas trouvé de faute connue dans ta phrase. Compare-la quand même avec les exemples.</p>`;
  } else if (it.k === 'gap') {
    if (!ok && !r.skipped && cur.user) h += `<p class="pairline" lang="en"><s>${esc(cur.user)}</s> → <em>${esc(E.answersOf(it.en)[0])}</em></p>`;
  } else if (ok) {
    h += line(it.k === 'listen' ? 'La phrase' : r.ai ? 'Ta phrase' : 'Réponse', esc(r.ai ? cur.user : ans), r.ai ? cur.user : ans);
    if (r.better) h += line('Encore plus naturel', esc(r.better), r.better);
  } else {
    h += line('Correction', r.skipped || it.k === 'mcq' ? esc(ans) : marked(r.A, r.ops, 'a') || esc(ans), ans);
    if (r.better) h += line('Encore plus naturel', esc(r.better), r.better);
  }
  if (it.fr && it.k !== 'free' && it.k !== 'mcq' && it.k !== 'gap') h += `<div class="fb-line"><p class="lbl">Traduction</p><div class="tr-block">${wantFr() || !AR[it.fr] ? `<p class="tr-fr" lang="fr">${esc(it.fr)}</p>` : ''}${wantAr() && AR[it.fr] ? `<p class="ar" lang="ar" dir="rtl">${arRich(AR[it.fr])}</p>` : ''}</div></div>`;
  if (r.errors && r.errors.length) {
    h += `<div class="fb-line"><p class="lbl">Pourquoi ?</p><ul class="why">${r.errors.map(e => `<li>${e.wrong || e.right ? `<span class="pair" lang="en">${e.wrong ? `<s>${esc(cap(e.wrong))}</s>` : ''}${e.wrong && e.right ? ' → ' : ''}${e.right ? `<em>${esc(cap(e.right))}</em>` : ''}</span>` : ''}${ex(cap(e.why))}</li>`).join('')}</ul></div>`;
  }
  if (r.minor && r.minor.length) h += r.minor.map(m => `<p class="small">${esc(m)}</p>`).join('');
  if (r.tip) h += `<p>${esc(r.tip)}</p>`;
  if (it.n) h += `<div class="key"><p class="lbl">${icon('bulb')}${ok ? 'Pourquoi c’est juste' : 'Le point clé'}</p>${ex(it.n)}${LS.LESSONS[it.t] ? `<button class="link" data-act="fiche" data-tag="${it.t}">Revoir la règle : ${esc(D.TAGS[it.t].name)}</button>` : ''}</div>`;
  if (cur.remedQueued && !ok) h += `<p class="small"><b>On refait un exercice sur ce point juste après.</b></p>`;
  if (cur.more) h += `<div class="ai-box">${esc(cur.more)}</div>`;
  if (cur.busy) h += `<div class="busy"><i></i>Claude réfléchit…</div>`;
  const extra = [];
  if (!ok && !r.skipped && cur.user && it.k !== 'gap' && it.k !== 'mcq') {
    if (aiOn() && it.k !== 'free') extra.push(`<button class="link" data-act="ai-valid">Ma réponse est-elle valable ?</button>`);
    else if (!aiOn()) extra.push(`<button class="link" data-act="override">Ma réponse était juste</button>`);
  }
  if (!ok && aiOn() && !cur.more) extra.push(`<button class="link" data-act="ai-explain">Explique-moi autrement</button>`);
  if (extra.length) h += `<div class="fb-acts">${extra.join('')}</div>`;
  return h + '</section>';
}
function segs(list, results, i) {
  return `<div class="segs" aria-hidden="true">${list.map((x, k) => `<span class="${k < results.length ? (results[k] ? 'ok' : 'ko') : k === i ? 'cur' : ''}"></span>`).join('')}</div>`;
}
function viewLesson() {
  const it = byId(cur.id), n = sess.list.length;
  return `<div class="screen narrow ex-screen"><header class="ex-top"><button class="icon-btn" data-act="ask-quit" aria-label="Quitter la séance">${icon('back')}</button>${segs(sess.list, sess.results.map(r => r.ok), sess.i)}<span class="count" aria-label="Exercice ${sess.i + 1} sur ${n}">${sess.i + 1} / ${n}</span></header>
    <div class="ex-body">${exerciseBody(it)}${cur.checked ? feedback(it) : ''}</div>${dock(it)}</div>`;
}
function viewTest() {
  const it = byId(cur.id), n = test.list.length;
  return `<div class="screen narrow ex-screen"><header class="ex-top"><button class="icon-btn" data-act="ask-quit-test" aria-label="Quitter le test">${icon('back')}</button>${segs(test.list, test.ans.map(() => true), test.i)}<span class="count">${test.i + 1} / ${n}</span></header>
    <div class="ex-body"><p class="small mute">Mini-test · niveau ${lvl(it.l).code} · pas de correction pendant le test, tout est expliqué à la fin.</p>${exerciseBody(it)}</div>${dock(it)}</div>`;
}
function viewDone() {
  const ok = sess.results.filter(r => r.ok).length, n = sess.results.length;
  const errs = sess.results.filter(r => !r.ok).flatMap(r => r.errors).filter(e => !e.generic);
  const byTag = {};
  for (const e of errs) if (e.tag && D.TAGS[e.tag]) (byTag[e.tag] = byTag[e.tag] || []).push(e);
  const keep = Object.keys(byTag).sort((a, b) => byTag[b].length - byTag[a].length).slice(0, 3);
  const P = E.levelProgress(S, D.ITEMS), L = S.level || 0, nx = nextLesson(), st = E.streakNow(S);
  const course = sess.course;
  return `<div class="screen narrow done">
    <section class="card hero-card center"><div class="medal ${ok === n ? 'gold' : ''}" aria-hidden="true">${icon(ok === n ? 'star' : 'check')}</div>
      <p class="eyebrow">${course ? 'Exercices de la leçon terminés' : 'Séance terminée'}</p>
      <h1>${ok === n ? 'Sans faute, bravo !' : ok >= n * 0.7 ? 'Belle séance !' : 'Terminé. C’est comme ça qu’on progresse.'}</h1>
      <div class="stats4"><div class="stat"><b>${ok} / ${n}</b><small>réponses justes</small></div><div class="stat"><b>+${sess.xp}</b><small>XP</small></div><div class="stat"><b>${st}</b><small>jour${st > 1 ? 's' : ''} de suite</small></div><div class="stat"><b>${Math.round(P.value * 100)} %</b><small>vers ${L < 3 ? lvl(L + 1).code : 'B1+'}</small></div></div>
      ${weekStrip(V.stamped)}</section>
    ${V.levelUp ? `<section class="card tint-sun"><h2>Tu es prêt(e) pour le niveau ${lvl(L + 1).code} !</h2><p>Plus de 80 % de réussite sur tes derniers exercices de niveau ${lvl(L).code}.</p><div class="row-btns"><button class="btn cta" data-act="level-up">Passer en ${lvl(L + 1).code}</button><button class="btn ghost" data-act="dismiss-up">Rester encore en ${lvl(L).code}</button></div></section>` : ''}
    <section class="card"><h2>À retenir</h2>${keep.length ? `<ul class="why">${keep.map(t => `<li><b>${esc(D.TAGS[t].name)}</b>${ex(cap(byTag[t][0].why))}<button class="link" data-act="fiche" data-tag="${t}">Revoir la règle</button></li>`).join('')}</ul>` : '<p class="mute">Aucune erreur sur cette séance.</p>'}</section>
    <section class="card tint-indigo"><p class="eyebrow">Et maintenant ?</p>
      ${course ? `<h2>${lessonState(course).status === 'done' ? 'Leçon validée. Termine par la synthèse' : 'Leçon pas encore validée'}</h2>${lessonState(course).status === 'done' ? '' : '<p>Il faut au moins 60 % de bonnes réponses pour valider la leçon. Relis la synthèse, puis refais les exercices.</p>'}<p class="mute">${esc(D.TAGS[course].name)} : ce qu’il faut retenir, en trois lignes.</p><div class="stack-s"><button class="btn cta big block" data-act="course" data-tag="${course}" data-step="4">Voir la synthèse ${icon('next')}</button><button class="btn ghost block" data-act="go" data-v="home">Retour à l’accueil</button></div>`
      : `${nx ? `<h2>Prochaine leçon : ${esc(D.TAGS[nx.tag].name)}</h2><p class="mute">${rich(LS.LESSONS[nx.tag].goal[0])}</p>` : '<h2>Toutes les leçons sont terminées</h2>'}
        <div class="stack-s">${nx ? `<button class="btn cta big block" data-act="course" data-tag="${nx.tag}">${lessonState(nx.tag).status === 'new' ? 'Commencer cette leçon' : 'Continuer cette leçon'} ${icon('next')}</button>` : ''}<button class="btn soft block" data-act="lesson-again">Encore une séance</button><button class="btn ghost block" data-act="go" data-v="home">Retour à l’accueil</button></div>`}</section></div>`;
}

// ---------- écrans : accueil ----------
function greeting() {
  const st = E.streakNow(S), doneToday = S.lastDay === E.day();
  if (!S.sessions && !Object.keys(S.items).length) return ['Bienvenue ! Prêt pour ta première leçon ?', 'Quelques minutes suffisent pour commencer.'];
  if (doneToday) return ['Belle séance aujourd’hui.', 'Ta série est validée. Tu peux continuer ou revenir demain.'];
  if (st >= 2) return [`${st} jours de suite. On garde le rythme ?`, 'Une leçon aujourd’hui prolonge ta série.'];
  return [['Prêt à progresser aujourd’hui ?', 'Dix minutes d’anglais aujourd’hui ?', 'Une leçon courte, un vrai progrès.'][new Date().getDay() % 3], 'Ta leçon t’attend juste en dessous.'];
}
function todayCard() {
  const nx = nextLesson();
  if (!nx) {
    return `<section class="card today">${ART}<p class="eyebrow">${icon('target')}Séance du jour</p><h2>Tout le parcours est terminé</h2><p class="mute">Continue avec une séance adaptée à tes erreurs.</p>
      <button class="btn cta big" data-act="lesson">${icon('play')} Lancer la séance</button></section>`;
  }
  const T = D.TAGS[nx.tag], Lz = LS.LESSONS[nx.tag], st = lessonState(nx.tag), n = lessonSize(nx.tag);
  return `<section class="card today">${ART}<p class="eyebrow">${icon('target')}Leçon du jour · ${lvl(nx.level).code}</p>
    <h2>${esc(T.name)}</h2>${biBlock(Lz.goal[0], Lz.goal[1], 'goal')}
    <p class="meta"><span>${icon('clock')}${lessonMinutes(nx.tag)} min</span><span>${icon('edit')}${plural(n, 'exercice')}</span><span>${st.status === 'new' ? 'Pas encore commencée' : `Étape ${Math.min(5, st.steps || 1)} sur 5`}</span></p>
    ${bar(st.pct, '', 'Avancement de la leçon')}
    <button class="btn cta big" data-act="course" data-tag="${nx.tag}">${icon('play')} ${st.status === 'new' ? 'Commencer ma leçon' : 'Continuer ma leçon'}</button></section>`;
}
function viewHome() {
  const L = S.level || 0, P = E.levelProgress(S, D.ITEMS), [h1, sub] = greeting();
  const st = E.streakNow(S), today = S.days[E.day()] || 0, g = S.goal || 40, due = dueIds().length, weak = E.weakTags(S, D.TAGS, L, 3);
  const lv = ALL_LESSONS.filter(x => x.level === L), lvDone = lv.filter(x => lessonState(x.tag).status === 'done').length;
  const sc = (act, attrs, ic, name, hint, tint) => `<button class="short ${tint}" data-act="${act}" ${attrs}><span class="ico">${icon(ic)}</span><b>${name}</b><small>${hint}</small></button>`;
  return `<div class="screen home">
    <header class="hello"><div><h1>${esc(h1)}</h1><p class="mute">${esc(sub)}</p></div>
      <button class="streak-chip" data-act="go" data-v="profile" aria-label="Série : ${plural(st, 'jour')}">${icon('flame')}<b>${st}</b></button></header>
    ${todayCard()}
    <button class="card path-mini" data-act="go" data-v="path"><span class="ico">${icon('path')}</span>
      <span class="grow"><b>Mon parcours : ${lvl(L).code} ${L < 3 ? '→ ' + lvl(L + 1).code : ''}</b>${bar(P.value * 100, 'ok', 'Progression vers le niveau suivant')}<small class="mute">${lvDone} leçon${lvDone > 1 ? 's' : ''} terminée${lvDone > 1 ? 's' : ''} sur ${lv.length} à ce niveau</small></span>
      ${badge(Math.round(P.value * 100) + ' %', 'ok')}</button>
    <div class="shorts">
      ${sc('go', 'data-v="path"', 'book', 'Grammaire', `${ALL_LESSONS.length} leçons`, 'tint-sky')}
      ${sc('go', 'data-v="verbs"', 'abc', 'Verbes', `${VB.VERBS.length} verbes`, 'tint-mint')}
      ${sc('go', 'data-v="pron"', 'mic', 'Prononciation', 'Écouter et répéter', 'tint-indigo')}
      ${sc('lesson', '', 'bolt', 'Séance libre', 'Adaptée à tes erreurs', 'tint-peach')}
    </div>
    <button class="card review-mini" data-act="go" data-v="review"><span class="ico">${icon('refresh')}</span>
      <span class="grow"><small class="mute">À réviser aujourd’hui</small><b>${due ? plural(due, 'phrase') : 'Rien à réviser pour l’instant'}</b>${weak.length ? `<small class="mute">Point fragile : ${esc(D.TAGS[weak[0]].name)}</small>` : ''}</span>${icon('chev')}</button>
    <section class="card motiv"><div class="motiv-top"><div><b>Cette semaine</b><p class="small mute">${S.lastDay === E.day() ? 'Série validée aujourd’hui.' : st ? 'Une séance aujourd’hui garde ta série.' : 'Termine une séance pour lancer ta série.'}</p></div><span class="xp">${icon('star')}<b>${today}</b> / ${g} XP</span></div>
      ${weekStrip(false)}${bar(Math.min(100, today / g * 100), 'sun', 'Objectif du jour')}</section>
  </div>`;
}

// ---------- écrans : parcours ----------
function viewPath() {
  const L = S.level || 0, sel = V.pl == null ? L : V.pl, P = E.levelProgress(S, D.ITEMS);
  const lvPath = LS.PATH.find(p => p.level === sel);
  const tabs = LS.CEFR.map((c, i) => `<button data-act="path-level" data-v="${i}" aria-pressed="${sel === i}" class="${i === L ? 'mine' : ''}">${c}</button>`).join('');
  let body;
  if (!lvPath) {
    body = `<section class="card center soon"><span class="ico big">${icon('clock')}</span><h2>Niveau ${LS.CEFR[sel]} : en préparation</h2><p class="mute">Les leçons de ce niveau ne sont pas encore écrites. Le parcours actuel va de A0 à B1.</p></section>`;
  } else {
    const all = lvPath.modules.flatMap(m => m.lessons), done = all.filter(t => lessonState(t).status === 'done').length;
    const nx = nextLesson();
    body = `<section class="card lv-head"><div class="grow"><p class="eyebrow">${sel === L ? 'Ton niveau actuel' : sel < L ? 'Niveau déjà atteint' : 'Niveau suivant'}</p><h2>${lvl(sel).code} · ${esc(lvl(sel).name)}</h2><p class="mute">${esc(lvl(sel).desc)}</p>
        ${bar(done / all.length * 100, 'ok', 'Leçons terminées')}<p class="small mute">${done} leçon${done > 1 ? 's' : ''} terminée${done > 1 ? 's' : ''} sur ${all.length}</p></div></section>
      ${lvPath.modules.map((m, mi) => `<section class="module"><header><span class="num">${mi + 1}</span><div><h3>${esc(m.title)}</h3><p class="small mute">${esc(m.goal)}</p></div></header>
        <ol class="steps">${m.lessons.map(t => {
          const st = lessonState(t), isNext = nx && nx.tag === t, later = sel > L && st.status === 'new';
          const cls = st.status === 'done' ? 'done' : isNext || st.status === 'doing' ? 'doing' : later ? 'later' : 'open';
          const lab = st.status === 'done' ? 'Terminée' : st.status === 'doing' ? `En cours · étape ${Math.min(5, st.steps || 1)} sur 5` : isNext ? 'À commencer maintenant' : later ? `Conseillée après le niveau ${lvl(sel - 1).code}` : 'Disponible';
          return `<li class="${cls}"><span class="node" aria-hidden="true">${st.status === 'done' ? icon('check') : cls === 'doing' ? icon('play') : ''}</span>
            <button class="step-card" data-act="course" data-tag="${t}"><span class="grow"><b>${esc(D.TAGS[t].name)}</b><small>${lab}</small></span>${icon('chev')}</button></li>`;
        }).join('')}</ol></section>`).join('')}
      <section class="card eval ${sel === L && P.ready ? 'tint-sun' : ''}"><span class="ico">${icon('flag')}</span><div class="grow"><h3>Évaluation du niveau ${lvl(sel).code}</h3>
        ${sel < L ? `<p class="small mute">Niveau validé.</p>` : sel > L ? `<p class="small mute">Elle s’ouvrira quand tu seras au niveau ${lvl(sel).code}. Rien n’est bloqué : tu peux déjà ouvrir ces leçons.</p>`
        : sel >= 3 ? `<p class="small mute">Dernier niveau disponible : on consolide.</p>`
        : `<p class="small mute">Passage en ${lvl(L + 1).code} proposé à partir de 80 % de réussite sur tes 15 derniers exercices de ce niveau. Aujourd’hui : ${P.n ? Math.round(P.acc * 100) + ' % sur ' + P.n : 'pas encore de réponse'}.</p>${bar(P.value * 100, 'ok', 'Progression vers le niveau suivant')}
          ${P.ready ? `<button class="btn cta" data-act="level-up">Passer en ${lvl(L + 1).code}</button>` : ''}`}
        <button class="link" data-act="test">Refaire le mini-test de niveau</button></div></section>`;
  }
  return `<div class="screen">${pageHead('Mon parcours', 'De A0 à C1, une leçon après l’autre.')}
    <div class="lv-tabs" role="group" aria-label="Niveaux">${tabs}</div>${body}</div>`;
}

// ---------- écrans : leçon en 5 étapes ----------
const STEPS = [['Comprendre', 'bulb'], ['Observer', 'eye'], ['Prononcer', 'mic'], ['S’entraîner', 'edit'], ['Retenir', 'star']];
function viewCourse() {
  const tag = V.tag, T = D.TAGS[tag], Lz = LS.LESSONS[tag], step = V.step || 0, st = lessonState(tag), rec = lessonRec(tag) || {};
  const info = ALL_LESSONS.find(x => x.tag === tag);
  let body = '';
  if (step === 0) {
    body = `<section class="card rule fr-rule ${wantFr() ? '' : 'hide'}"><p class="eyebrow">${icon('bulb')}La règle</p><ol class="rules">${Lz.rules.map(r => `<li lang="fr">${rich(r[0])}</li>`).join('')}</ol></section>
      ${wantAr() ? `<section class="card rule ar-rule" dir="rtl" lang="ar"><p class="eyebrow">${icon('bulb')}القاعدة</p><ol class="rules">${Lz.rules.map(r => `<li>${rich(r[1])}</li>`).join('')}</ol></section>` : ''}`;
  } else if (step === 1) {
    body = `<p class="hint">Lis chaque exemple, écoute-le, puis compare avec la traduction.</p><ul class="say-list">${T.ex.map(([en, fr]) => sayCard(en, fr)).join('')}</ul>`;
  } else if (step === 2) {
    body = `<p class="hint">Écoute, puis répète à voix haute. Les lettres françaises et arabes donnent une idée du son : l’écoute reste la référence.</p>
      <ul class="say-list">${T.ex.map(([en, fr]) => sayCard(en, fr, { pron: true })).join('')}</ul>
      <p class="note-box">${icon('mic')}<span>Le micro n’est pas accessible dans cette page : aucune note de prononciation n’est donc affichée. Répète après la voix, puis réécoute en vitesse lente pour comparer.</span></p>`;
  } else if (step === 3) {
    const n = lessonSize(tag), ts = S.tags[tag], [lab, kind] = tagStatus(ts && ts.n ? ts.s : null);
    body = `<section class="card center train"><span class="ico big">${icon('edit')}</span><h2>${plural(n, 'exercice')} sur ce point</h2><p class="mute">Du plus simple au plus libre, environ ${Math.round(n * 0.8)} minutes. Chaque erreur est expliquée.</p>
        ${ts && ts.n ? `<p>${badge(lab, kind)} <span class="small mute">${plural(ts.n, 'réponse')} déjà donnée${ts.n > 1 ? 's' : ''} sur ce point</span></p>` : ''}
        <button class="btn cta big" data-act="train" data-tag="${tag}" data-course="1">${icon('play')} ${rec.ex ? 'Refaire les exercices' : 'Commencer les exercices'}</button>
        ${rec.ex ? `<p class="small ${st.status === 'done' ? 'ok-t' : 'mute'}">${st.status === 'done' ? icon('check') : ''}Exercices faits le ${rec.ex.split('-').reverse().join('/')}${rec.score != null ? ` : ${rec.score} % de bonnes réponses` : ''}${st.status === 'done' ? '' : ' (60 % pour valider)'}</p>` : ''}</section>`;
  } else {
    const inRev = S.rev && S.rev[tag];
    body = `<section class="card keep"><p class="eyebrow">${icon('star')}À retenir</p>${biBlock(Lz.keep[0], Lz.keep[1], 'keep-text')}</section>
      <section class="card"><ul class="mini-list">${Lz.rules.slice(0, 3).map(r => `<li lang="fr">${rich(r[0])}</li>`).join('')}</ul></section>
      <div class="stack-s"><button class="btn ${inRev ? 'soft' : 'primary'} block" data-act="rev-toggle" data-tag="${tag}" aria-pressed="${!!inRev}">${icon('refresh')} ${inRev ? 'Dans tes révisions (retirer)' : 'Ajouter à mes révisions'}</button>
        ${st.status === 'done' ? `<p class="center ok-t">${icon('check')}Leçon terminée</p>` : `<p class="center small mute">La leçon sera marquée « terminée » quand tu auras réussi au moins 60 % de ses exercices.</p>`}</div>`;
  }
  const last = step === STEPS.length - 1;
  return `<div class="screen narrow course"><header class="page-head"><button class="icon-btn" data-act="go" data-v="path" aria-label="Retour au parcours">${icon('back')}</button><div><p class="eyebrow">Leçon · ${lvl(info ? info.level : 0).code}</p><h1>${esc(T.name)}</h1></div></header>
    ${biBlock(Lz.goal[0], Lz.goal[1], 'goal')}
    <div class="stepper" role="tablist" aria-label="Étapes de la leçon">${STEPS.map(([n, ic], i) => `<button role="tab" data-act="step" data-i="${i}" aria-selected="${i === step}" class="${(i < step && i !== 3) || (i === 3 && rec.done) ? 'seen' : ''}"><i>${i + 1}</i><span>${n}</span></button>`).join('')}</div>
    <div class="course-body" role="tabpanel">${body}</div>
    <footer class="dock">${step ? `<button class="btn ghost" data-act="step" data-i="${step - 1}">${icon('back')} Précédent</button>` : ''}
      ${last ? `<button class="btn primary big grow" data-act="go" data-v="path">Retour au parcours</button>` : step === 3 ? `<button class="btn ${rec.ex ? 'primary' : 'ghost'} big grow" data-act="step" data-i="4">${rec.ex ? 'Voir la synthèse' : 'Passer à la synthèse'} ${icon('next')}</button>` : `<button class="btn primary big grow" data-act="step" data-i="${step + 1}">${STEPS[step + 1][0]} ${icon('next')}</button>`}</footer></div>`;
}

// ---------- écrans : pratiquer, prononciation, verbes ----------
function viewPractice() {
  if (!planned) planned = E.buildSession(S, D, { audio: canAudio() });
  const row = (act, attrs, ic, name, hint, tint) => `<button class="card link-card" data-act="${act}" ${attrs}><span class="ico ${tint}">${icon(ic)}</span><span class="grow"><b>${name}</b><small class="mute">${hint}</small></span>${icon('chev')}</button>`;
  return `<div class="screen">${pageHead('Pratiquer', 'Choisis ta façon de t’entraîner aujourd’hui.')}
    <section class="card daily"><p class="eyebrow">${icon('bolt')}Séance du jour</p><h2>${planned.length} exercices adaptés à tes erreurs</h2><p class="mute">Environ ${Math.max(4, Math.round(planned.length * 0.8))} minutes.</p>${planSummary(planned)}
      <p class="lbl">Thème des phrases</p><div class="seg" role="group">${Object.entries(D.THEMES).map(([k, n]) => `<button data-act="theme" data-v="${k}" aria-pressed="${(S.theme || 'all') === k}">${n}</button>`).join('')}</div>
      <button class="btn primary big" data-act="lesson">${icon('play')} ${S.ll === E.day() ? 'Encore une séance' : 'Commencer la séance'}</button></section>
    <div class="list">${row('go', 'data-v="path"', 'book', 'Grammaire', `${ALL_LESSONS.length} leçons en 5 étapes, de A0 à B1`, 'tint-sky')}
      ${row('go', 'data-v="verbs"', 'abc', 'Verbes et conjugaison', `${VB.VERBS.length} verbes, 10 temps, formes irrégulières`, 'tint-mint')}
      ${row('go', 'data-v="pron"', 'mic', 'Prononciation', 'Écouter, ralentir, répéter mot par mot', 'tint-indigo')}
      ${S.mistakes.length ? row('mistakes', '', 'refresh', 'Refaire mes erreurs', `${plural(new Set(S.mistakes.map(m => m.id)).size, 'phrase')} dans ton carnet`, 'tint-peach') : ''}</div>
    <p class="small mute foot">${D.ITEMS.length} exercices · ${aiOn() ? 'Phrases libres corrigées par Claude.' : 'Phrases libres vérifiées de façon simplifiée (Claude indisponible ici).'} ${canAudio() ? '' : 'Aucune voix disponible : les exercices d’écoute sont désactivés.'}</p></div>`;
}
function viewPron() {
  const tag = V.ptag || (nextLesson() || ALL_LESSONS[0]).tag, T = D.TAGS[tag];
  return `<div class="screen narrow">${pageHead('Prononciation', 'Écoute, ralentis, répète.', 'practice')}
    <div class="field"><label class="lbl" for="ptag">Phrases de la leçon</label><select id="ptag">${ALL_LESSONS.map(x => `<option value="${x.tag}" ${x.tag === tag ? 'selected' : ''}>${lvl(x.level).code} · ${esc(D.TAGS[x.tag].name)}</option>`).join('')}</select></div>
    ${canAudio() ? '' : `<p class="note-box ko">${icon('info')}<span>Aucune voix n’est disponible ici. Ouvre Profil → Réglages → « Tester le son ».</span></p>`}
    <ul class="say-list">${T.ex.map(([en, fr]) => sayCard(en, fr, { pron: true })).join('')}</ul>
    <p class="note-box">${icon('mic')}<span><b>Répéter à voix haute.</b> Le micro n’est pas accessible dans cette page, donc l’appli n’affiche aucune note de prononciation : elle ne peut pas t’évaluer honnêtement. Touche « mots » pour entendre chaque mot séparément.</span></p>
    <button class="btn soft block" data-act="audio-diag">${icon('spk')} Tester le son</button></div>`;
}
const VB = window.Verbs;
const VST = { '': 'À apprendre', doing: 'En cours', known: 'Appris' };
const isFav = b => !!(S.fav && S.fav['v:' + b]);
const vstat = b => (S.vst && S.vst[b]) || '';
function verbList() {
  const q = (V.vq || '').trim().toLowerCase(), f = V.vf || 'all';
  return VB.VERBS.filter(v => (f === 'all' || (f === 'fav' ? isFav(v.base) : (f === 'irr') === v.irregular)) && (!q || v.base.includes(q) || v.past.includes(q) || v.pp.includes(q) || v.fr.toLowerCase().includes(q) || v.ar.includes(q)));
}
function verbButtons() {
  const l = verbList();
  return l.length ? l.map(v => `<li class="vrow"><button class="vmain" data-act="verb" data-v="${v.base}"><span class="grow"><b lang="en">${v.base}</b><small lang="en">${esc(v.past)} · ${esc(v.pp)}</small></span>
      <span class="vtr">${wantFr() ? `<small lang="fr">${esc(v.fr.split(/[,;(]/)[0].trim())}</small>` : ''}${wantAr() ? `<small class="ar-inline" lang="ar" dir="rtl">${esc(v.ar.split(/[،,]/)[0].trim())}</small>` : ''}</span>
      ${vstat(v.base) ? badge(VST[vstat(v.base)], vstat(v.base) === 'known' ? 'ok' : 'info') : ''}</button>
      <button class="icon-btn star ${isFav(v.base) ? 'on' : ''}" data-act="fav" data-k="v:${v.base}" aria-pressed="${isFav(v.base)}" aria-label="${isFav(v.base) ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${v.base}">${icon('star')}</button></li>`).join('')
    : `<li class="empty mute">${V.vf === 'fav' ? 'Aucun favori pour l’instant : touche l’étoile d’un verbe.' : 'Aucun verbe ne correspond.'}</li>`;
}
function viewVerbs() {
  const known = VB.VERBS.filter(v => vstat(v.base) === 'known').length;
  return `<div class="screen narrow">${pageHead('Verbes', `${VB.VERBS.length} verbes courants · ${known} marqué${known > 1 ? 's' : ''} « appris »`, 'practice')}
    <div class="vtools"><input id="vq" type="search" placeholder="Chercher : drink, boire, يشرب…" value="${esc(V.vq || '')}" aria-label="Chercher un verbe" autocomplete="off">
      <div class="seg" role="group">${[['all', 'Tous'], ['irr', 'Irréguliers'], ['reg', 'Réguliers'], ['fav', 'Favoris']].map(([k, n]) => `<button data-act="vfilter" data-v="${k}" aria-pressed="${(V.vf || 'all') === k}">${n}</button>`).join('')}</div></div>
    <ul class="vlist" id="vlist">${verbButtons()}</ul></div>`;
}
const sayable = t => t.replace('he / she / it', 'he');
function verbModal() {
  const v = VB.VERBS.find(x => x.base === modal.verb), tid = modal.tense || 'ps';
  const T = VB.TENSES.find(t => t.id === tid), C = VB.conjugate(v, tid);
  const forms = [['Base', v.base], ['Prétérit', v.past], ['Participe passé', v.pp]];
  const row = t => `<li><span lang="en">${esc(t)}</span>${canAudio() ? `<button class="spk" data-act="say" data-text="${esc(sayable(t))}" aria-label="Écouter" title="Écouter">${icon('spk')}</button>` : ''}</li>`;
  return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt" class="vmodal sheet">
    <header class="sheet-head"><div class="grow"><h2 id="mt"><span lang="en">to ${esc(v.base)}</span></h2><p>${badge(v.irregular ? 'irrégulier' : 'régulier', v.irregular ? 'sun' : '')}</p></div>
      <button class="icon-btn star ${isFav(v.base) ? 'on' : ''}" data-act="fav" data-k="v:${v.base}" aria-pressed="${isFav(v.base)}" aria-label="Favori">${icon('star')}</button><button class="icon-btn" data-act="close" aria-label="Fermer">${icon('x')}</button></header>
    <div class="tr-block">${wantFr() ? `<p class="tr-fr" lang="fr">${esc(v.fr)}</p>` : ''}${wantAr() ? `<p class="ar" lang="ar" dir="rtl">${esc(v.ar)}</p>` : ''}</div>
    <table class="forms"><thead><tr><th></th><th>Anglais</th>${wantFr() ? '<th>Se prononce</th>' : ''}${wantAr() ? '<th>النطق</th>' : ''}<th></th></tr></thead><tbody>
      ${forms.map(([n, f], i) => `<tr><th>${n}</th><td lang="en"><b>${esc(f)}</b></td>${wantFr() ? `<td>${esc(v.pf[i] || '')}</td>` : ''}${wantAr() ? `<td lang="ar" dir="rtl" class="pa">${esc(v.pa[i] || '')}</td>` : ''}<td>${canAudio() ? `<span class="aud"><button class="spk" data-act="say" data-text="${esc(f.replace(' / ', ', '))}" aria-label="Écouter ${esc(f)}">${icon('spk')}</button><button class="spk txt" data-act="say-slow" data-text="${esc(f.replace(' / ', ', '))}" aria-label="Écouter lentement ${esc(f)}">lent</button></span>` : ''}</td></tr>`).join('')}
    </tbody></table>
    <div><p class="lbl">Où j’en suis avec ce verbe</p><div class="seg" role="group">${Object.entries(VST).map(([k, n]) => `<button data-act="vstat" data-v="${k}" data-b="${v.base}" aria-pressed="${vstat(v.base) === k}">${n}</button>`).join('')}</div></div>
    <div class="field"><label for="vtense" class="lbl">Temps</label><select id="vtense">${VB.TENSES.map(t => `<option value="${t.id}" ${t.id === tid ? 'selected' : ''}>${t.name} : ${t.fr}</option>`).join('')}</select></div>
    <div class="key"><p class="lbl">${icon('bulb')}Quand l’utiliser</p>${ex(T.use)}
      ${tid === 'pastc' || tid === 'used' || tid === 'past' ? `<div class="small">${ex("L'imparfait français n'a pas un seul équivalent en anglais : action en cours dans le passé = past continuous (I was working) ; habitude passée = used to (I used to work) ; état ou description = past simple (I was tired, it was cold).")}</div>` : ''}</div>
    <div class="conj"><div><p class="lbl">Affirmation</p><ul>${C.aff.map(row).join('')}</ul></div>
      <div><p class="lbl">Négation</p><ul>${C.neg.map(row).join('')}</ul></div>
      <div><p class="lbl">Question</p><ul>${C.q.map(row).join('')}</ul></div></div>
    <p class="small mute">Les formes conjuguées n’ont pas d’enregistrement intégré : elles sont lues par la voix Claude ou celle du navigateur.</p></div></div>`;
}

// ---------- écrans : réviser ----------
function viewReview() {
  const due = dueIds().length, L = S.level || 0, weak = E.weakTags(S, D.TAGS, L, 6), rev = Object.keys(S.rev || {}).filter(t => D.TAGS[t]);
  const favs = VB.VERBS.filter(v => isFav(v.base));
  const mist = new Set(S.mistakes.map(m => m.id)).size;
  return `<div class="screen">${pageHead('Réviser', 'Ce que tu as appris, et ce qui doit revenir aujourd’hui.')}
    <div class="stats3"><div class="stat tint-peach"><b>${due}</b><small>à réviser aujourd’hui</small></div><div class="stat tint-ko"><b>${weak.length}</b><small>notion${weak.length > 1 ? 's' : ''} fragile${weak.length > 1 ? 's' : ''}</small></div><div class="stat tint-mint"><b>${masteredCount()}</b><small>phrases maîtrisées</small></div></div>
    <section class="card tint-indigo"><p class="eyebrow">${icon('refresh')}Répétition espacée</p><h2>${due ? `${plural(due, 'phrase')} à revoir aujourd’hui` : 'Aucune phrase à revoir aujourd’hui'}</h2>
      <p class="mute">${due ? 'Chaque phrase revient au bon moment : 1, 2, 4, 8 puis 16 jours après une bonne réponse.' : Object.keys(S.items).length ? 'Les prochaines révisions arriveront dans les jours qui viennent.' : 'Les phrases que tu travailles viendront ici quand il sera temps de les revoir.'}</p>
      ${due ? `<button class="btn primary big" data-act="review-go">${icon('play')} Lancer la révision</button>` : ''}</section>
    <section><h2>Notions à retravailler</h2>${weak.length ? `<ul class="list">${weak.map(t => { const ts = S.tags[t], [lab, kind] = tagStatus(ts.s); return `<li class="card rowcard"><span class="grow"><b>${esc(D.TAGS[t].name)}</b><small class="mute">${plural(ts.ko, 'erreur')} sur ${plural(ts.n, 'réponse')}</small>${bar(Math.max(6, ts.s * 100), kind)}</span>${badge(lab, kind)}<div class="row-btns"><button class="btn soft" data-act="fiche" data-tag="${t}">Règle</button><button class="btn primary" data-act="train" data-tag="${t}">S’entraîner</button></div></li>`; }).join('')}</ul>` : `<p class="mute">Aucune notion fragile repérée pour l’instant. Elles apparaissent ici dès que tu te trompes plusieurs fois sur le même point.</p>`}</section>
    ${rev.length ? `<section><h2>Leçons que tu veux revoir</h2><div class="chips-wrap">${rev.map(t => `<button class="chip-btn" data-act="course" data-tag="${t}">${esc(D.TAGS[t].name)}</button>`).join('')}</div></section>` : ''}
    ${favs.length ? `<section><h2>Verbes favoris</h2><div class="chips-wrap">${favs.map(v => `<button class="chip-btn" data-act="verb" data-v="${v.base}" lang="en">${v.base}</button>`).join('')}</div></section>` : ''}
    <section><h2>Carnet d’erreurs</h2>${S.mistakes.length ? `<div class="notes">${S.mistakes.slice(0, 6).map(m => `<div class="note"><span class="small mute">${esc((D.TAGS[m.tag] || {}).name || '')}</span><div lang="en"><s>${esc(m.user)}</s></div><div class="r" lang="en">${esc(m.right)}</div><p class="small">${esc(m.why)}</p></div>`).join('')}</div>
      <button class="btn soft" data-act="mistakes">${icon('refresh')} Refaire mes ${mist > 1 ? mist + ' ' : ''}erreurs</button>` : `<p class="mute">Rien pour l’instant. Chaque erreur viendra s’écrire ici, avec sa correction et son explication.</p>`}</section></div>`;
}

// ---------- écrans : profil et progression ----------
function viewProfile() {
  const L = S.level || 0, P = E.levelProgress(S, D.ITEMS), st = E.streakNow(S), acc = recentAcc(), active = Object.keys(S.sd || {}).length;
  const doneL = ALL_LESSONS.filter(x => lessonState(x.tag).status === 'done').length, today = S.days[E.day()] || 0, g = S.goal || 40;
  const okN = Object.values(S.items).reduce((a, x) => a + x.ok, 0), knownV = VB.VERBS.filter(v => vstat(v.base) === 'known').length;
  const seen = Object.keys(D.TAGS).filter(t => S.tags[t] && S.tags[t].n >= 2);
  const strong = seen.filter(t => S.tags[t].s >= 0.7).sort((a, b) => S.tags[b].s - S.tags[a].s).slice(0, 4);
  const weak = seen.filter(t => S.tags[t].s < 0.62).sort((a, b) => S.tags[a].s - S.tags[b].s).slice(0, 4);
  const skill = t => `<li><span class="grow">${esc(D.TAGS[t].name)}</span><b>${Math.round(S.tags[t].s * 100)} %</b></li>`;
  const sel = (id, label, opts, val) => `<div class="field"><label class="lbl" for="${id}">${label}</label><select id="${id}">${opts.map(([v, n]) => `<option value="${v}" ${String(val) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
  return `<div class="screen">${pageHead('Ma progression', 'Tout est calculé à partir de tes réponses.')}
    <section class="card overview">${ring(P.value * 100, `<b>${lvl(L).code}</b><small>${Math.round(P.value * 100)} %${L < 3 ? ' vers ' + lvl(L + 1).code : ''}</small>`)}
      <ul class="kpis"><li>${icon('book')}<b>${doneL} / ${ALL_LESSONS.length}</b><small>leçons terminées</small></li><li>${icon('check')}<b>${masteredCount()}</b><small>phrases maîtrisées</small></li>
        <li>${icon('target')}<b>${acc == null ? '–' : acc + ' %'}</b><small>de réussite récente</small></li><li>${icon('abc')}<b>${knownV}</b><small>verbe${knownV > 1 ? 's' : ''} marqué${knownV > 1 ? 's' : ''} « appris »</small></li></ul></section>
    <section class="card"><div class="motiv-top"><div><h2>${icon('flame', 'icon flame')} ${plural(st, 'jour')} de suite</h2><p class="small mute">Record : ${plural(S.best, 'jour')} · ${plural(active, 'jour')} d’entraînement au total · ${okN} réponse${okN > 1 ? 's' : ''} juste${okN > 1 ? 's' : ''}</p></div><span class="xp">${icon('star')}<b>${today}</b> / ${g} XP</span></div>
      ${weekStrip(false)}${bar(Math.min(100, today / g * 100), 'sun', 'Objectif du jour')}
      <details class="more"><summary>Voir les 5 dernières semaines</summary>${calendar()}</details></section>
    <div class="grid-2"><section class="card"><h2>Points forts</h2>${strong.length ? `<ul class="skill-list ok">${strong.map(skill).join('')}</ul>` : '<p class="mute small">Ils apparaîtront après quelques séances.</p>'}</section>
      <section class="card"><h2>À travailler</h2>${weak.length ? `<ul class="skill-list ko">${weak.map(skill).join('')}</ul><button class="link" data-act="go" data-v="review">Ouvrir mes révisions</button>` : '<p class="mute small">Rien de fragile pour l’instant.</p>'}</section></div>
    <p class="small mute">Les pourcentages par notion sont une moyenne glissante de tes réponses : chaque bonne réponse la fait monter, chaque erreur la fait baisser.</p>
    <details class="card settings" ${V.setOpen ? 'open' : ''}><summary><h2>Réglages</h2></summary><div class="set-grid">
      ${sel('lang', 'Langue des explications', [['fr+ar', 'Français + arabe'], ['fr', 'Français seulement'], ['ar', 'Arabe seulement']], S.lang || 'fr+ar')}
      ${sel('mode', 'Apparence', [['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Comme l’appareil']], S.mode || 'light')}
      ${sel('goal', 'Objectif quotidien', [20, 40, 80, 150].map(x => [x, x + ' XP' + (x === 40 ? ' (conseillé)' : '')]), S.goal)}
      ${sel('accent', 'Accent', [['us', 'Américain (US)'], ['uk', 'Britannique (UK)']], S.accent === 'uk' ? 'uk' : 'us')}
      ${sel('rate', 'Vitesse de la voix', [[0.75, 'Lente'], [0.9, 'Posée'], [1, 'Normale']], S.rate)}
      ${sel('engine', 'Voix utilisée', [['auto', 'Automatique (conseillé)'], ['file', 'Enregistrements intégrés'], ['claude', 'Voix Claude'], ['browser', 'Voix du navigateur']], S.engine || 'auto')}
      <div class="field"><p class="lbl">Son</p><button class="btn soft" data-act="audio-diag">${icon('spk')} Tester le son</button></div>
      <div class="field"><p class="lbl">Niveau</p><div class="seg">${D.LEVELS.map((x, i) => `<button data-act="set-level" data-v="${i}" aria-pressed="${S.level === i}">${x.code}</button>`).join('')}</div><button class="link" data-act="test">Refaire le mini-test</button></div>
      <p class="small mute wide">Traductions arabes et prononciations écrites : aides approximatives, non relues par un locuteur arabophone.${aiOn() ? '' : ' Les explications de correction en arabe demandent Claude (indisponible ici).'}</p>
      <div class="field wide"><p class="lbl">Sauvegarde</p><p class="small mute">${db ? (synced ? 'Ta progression est enregistrée dans ce navigateur et synchronisée avec ton compte.' : 'Ta progression est enregistrée dans ce navigateur ; synchronisation avec ton compte en cours.') : 'Ta progression est enregistrée dans ce navigateur. Copie-la pour la transférer sur un autre appareil.'}</p>
        <div class="row-btns"><button class="btn soft" data-act="export">Copier ma progression</button><button class="btn soft" data-act="import">Importer</button><button class="btn ghost danger" data-act="ask-reset">Tout effacer</button></div></div>
    </div></details></div>`;
}

// ---------- fenêtres ----------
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
      <p class="small">Tu as entendu « ${esc(TEST_PHRASE)} » ?</p><div class="row-btns"><button class="btn primary" data-act="heard" data-eng="${eng}" data-v="1" aria-pressed="${h === true}">Oui</button><button class="btn ghost" data-act="heard" data-eng="${eng}" data-v="0" aria-pressed="${h === false}">Non</button></div>`;
    else if (r) st = `<p class="small ko-t">Échec : ${esc(r.msg)} <span class="mute">(${esc(r.code)})</span></p>`;
    if (h === false && !(r && r.busy)) st += '<p class="small mute">Cette voix est évitée en mode automatique.</p>';
    return `<li><div class="grow"><b>${ENGINE_NAME[eng]}</b><p class="small mute">${info[eng]}</p>${st}</div>${av[eng] ? `<button class="btn soft" data-act="audio-test" data-eng="${eng}" ${r && r.busy ? 'disabled' : ''}>Tester</button>` : ''}</li>`;
  }).join('');
  const logRows = player.log.slice(0, 8).map(l => `<li>${new Date(l.at).toLocaleTimeString('fr-FR')} · ${ENGINE_NAME[l.engine]} · ${l.ok ? 'démarrée en ' + l.ms + ' ms' : 'échec ' + esc(l.code)} · « ${esc(l.text.slice(0, 40))} »</li>`).join('');
  return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt" class="sheet"><header class="sheet-head"><h2 id="mt" class="grow">Diagnostic audio</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${icon('x')}</button></header>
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
function viewModal() {
  if (!modal) return '';
  if (modal.type === 'verb') return verbModal();
  if (modal.type === 'audio') return audioModal();
  if (modal.type === 'fiche') {
    const T = D.TAGS[modal.tag], Lz = LS.LESSONS[modal.tag], inSession = V.view === 'lesson' || V.view === 'test';
    return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt" class="sheet"><header class="sheet-head"><div class="grow"><p class="eyebrow">La règle</p><h2 id="mt">${esc(T.name)}</h2></div><button class="icon-btn" data-act="close" aria-label="Fermer">${icon('x')}</button></header>
      ${wantFr() ? `<ol class="rules">${Lz.rules.map(r => `<li lang="fr">${rich(r[0])}</li>`).join('')}</ol>` : ''}
      ${wantAr() ? `<ol class="rules ar-rules" dir="rtl" lang="ar">${Lz.rules.map(r => `<li>${rich(r[1])}</li>`).join('')}</ol>` : ''}
      <ul class="say-list">${T.ex.map(([en, fr]) => sayCard(en, fr)).join('')}</ul>
      <div class="row-btns">${inSession ? '' : `<button class="btn primary" data-act="course" data-tag="${modal.tag}">Ouvrir la leçon</button><button class="btn soft" data-act="train" data-tag="${modal.tag}">S’entraîner</button>`}<button class="btn ghost" data-act="close">${inSession ? 'Revenir à l’exercice' : 'Fermer'}</button></div></div></div>`;
  }
  if (modal.type === 'confirm') {
    return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt" class="sheet small-sheet"><h2 id="mt">${esc(modal.title)}</h2><p>${esc(modal.text)}</p>
      <div class="row-btns"><button class="btn primary" data-act="close">${esc(modal.no)}</button><button class="btn ghost danger" data-act="${modal.act}">${esc(modal.yes)}</button></div></div></div>`;
  }
  if (modal.type === 'io') {
    return `<div class="modal" data-act="close-bg"><div role="dialog" aria-modal="true" aria-labelledby="mt" class="sheet"><h2 id="mt">${modal.mode === 'export' ? 'Ta progression' : 'Importer une progression'}</h2>
      <p class="small mute">${modal.mode === 'export' ? (modal.copied ? 'Copiée dans le presse-papiers. Colle-la dans « Importer » sur ton autre appareil.' : 'Sélectionne ce texte et copie-le, puis colle-le dans « Importer » sur ton autre appareil.') : 'Colle ici le texte copié depuis un autre appareil. Il remplacera la progression actuelle.'}</p>
      <textarea id="io" rows="6" spellcheck="false" aria-label="Progression" ${modal.mode === 'export' ? 'readonly' : ''}>${esc(modal.mode === 'export' ? JSON.stringify(S) : '')}</textarea>
      ${modal.err ? `<p class="ko-t">${esc(modal.err)}</p>` : ''}
      <div class="row-btns">${modal.mode === 'import' ? '<button class="btn primary" data-act="do-import">Importer</button>' : ''}<button class="btn ghost" data-act="close">Fermer</button></div></div></div>`;
  }
  return '';
}

// ---------- rendu principal, navigation ----------
const VIEWS = { intro: viewIntro, test: viewTest, testres: viewTestRes, lesson: viewLesson, done: viewDone, home: viewHome, path: viewPath, course: viewCourse, practice: viewPractice, pron: viewPron, verbs: viewVerbs, review: viewReview, profile: viewProfile };
const NO_NAV = new Set(['intro', 'test', 'testres', 'lesson', 'done']);
const HASH = { home: 'accueil', path: 'parcours', practice: 'pratiquer', review: 'reviser', profile: 'profil', verbs: 'verbes', pron: 'prononciation', course: 'lecon' };
function applyMode() {
  const m = S.mode || 'light';
  const dark = m === 'dark' || (m === 'auto' && (document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)));
  document.documentElement.dataset.app = dark ? 'dark' : 'light';
}
function isTyping() { return document.activeElement && document.activeElement.id === 'say'; }
function render(top) {
  const v = VIEWS[V.view] ? V.view : 'home';
  applyMode();
  const had = isTyping();
  const set = document.querySelector('details.settings'); if (set && v === 'profile') V.setOpen = set.open; // l'événement toggle arrive parfois après le redessin
  app.className = 'shell' + (NO_NAV.has(v) ? ' no-nav' : '');
  app.innerHTML = (NO_NAV.has(v) ? '' : tabBar()) + `<div class="main" data-view="${v}">${VIEWS[v]()}</div>` + viewModal();
  if (top) window.scrollTo(0, 0);
  if (HASH[v] && location.hash !== '#' + HASH[v]) { try { history.replaceState(null, '', '#' + HASH[v]); } catch (e) { /* cadre sans historique */ } }
  const ta = document.getElementById('say');
  if (ta && !cur.checked && (had || top) && !modal) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
  syncAudioUI();
  fillArabic();
  player.prefetch([...new Set([...document.querySelectorAll('[data-act="say"],[data-act="say-word"]')].map(b => b.dataset.text))], S.accent);
}
function go(view, extra) {
  if (view === 'home' || view === 'practice') planned = null;
  V = Object.assign({ view }, extra || {});
  modal = null;
  render(true);
}
function openCourse(tag, step) {
  if (!LS.LESSONS[tag]) return;
  const r = lessonRec(tag, true);
  const s = step != null ? +step : r.done ? 0 : Math.min(3, r.step || 0);
  r.step = Math.max(r.step || 0, s); r.opened = r.opened || E.day();
  save();
  go('course', { tag, step: s });
}

// ---------- événements ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'close-bg' && e.target !== b) return;
  switch (act) {
    case 'go': go(b.dataset.v); break;
    case 'test': modal = null; startTest(); break;
    case 'skip-test': skipTest(); break;
    case 'first-lesson': { const nx = nextLesson(); if (nx) openCourse(nx.tag); else startSession('daily'); break; }
    case 'lesson': startSession('daily'); break;
    case 'lesson-again': planned = null; startSession('daily'); break;
    case 'review-go': startSession('review'); break;
    case 'train': modal = null; startSession('tag', b.dataset.tag, b.dataset.course ? b.dataset.tag : null); break;
    case 'mistakes': startSession('mistakes'); break;
    case 'course': openCourse(b.dataset.tag, b.dataset.step); break;
    case 'step': { const i = +b.dataset.i, r = lessonRec(V.tag, true); r.step = Math.max(r.step || 0, i); save(); V.step = i; render(true); break; }
    case 'rev-toggle': { S.rev = S.rev || {}; if (S.rev[b.dataset.tag]) delete S.rev[b.dataset.tag]; else S.rev[b.dataset.tag] = E.day(); save(); render(); break; }
    case 'path-level': V.pl = +b.dataset.v; render(); break;
    case 'fav': { S.fav = S.fav || {}; const k = b.dataset.k; if (S.fav[k]) delete S.fav[k]; else S.fav[k] = 1; save(); render(); break; }
    case 'vstat': { S.vst = S.vst || {}; if (b.dataset.v) S.vst[b.dataset.b] = b.dataset.v; else delete S.vst[b.dataset.b]; save(); render(); break; }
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
    case 'ask-quit': modal = { type: 'confirm', title: 'Quitter la séance ?', text: 'Les réponses déjà données sont gardées. La série du jour compte quand une séance est terminée.', yes: 'Quitter', no: 'Continuer la séance', act: 'quit' }; render(); break;
    case 'quit': quit(); break;
    case 'ask-quit-test': modal = { type: 'confirm', title: 'Quitter le mini-test ?', text: S.level === null ? 'Tu pourras le recommencer quand tu veux.' : 'Ton niveau actuel est conservé.', yes: 'Quitter', no: 'Continuer le test', act: 'quit-test' }; render(); break;
    case 'quit-test': modal = null; test = null; cur = null; V = { view: S.level === null ? 'intro' : 'home' }; render(true); break;
    case 'set-level': S.level = +b.dataset.v; planned = null; save(); render(); break;
    case 'level-up': S.level = Math.min(3, (S.level || 0) + 1); planned = null; save(); V.levelUp = false; V.pl = null; render(); break;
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
    case 'ask-reset': modal = { type: 'confirm', title: 'Tout effacer ?', text: 'Ta progression, ta série, tes favoris et ton carnet d’erreurs seront supprimés de cet appareil.', yes: 'Tout effacer', no: 'Annuler', act: 'reset' }; render(); break;
    case 'reset': { const keep = { goal: S.goal, rate: S.rate, lang: S.lang, accent: S.accent, engine: S.engine, heard: S.heard, mode: S.mode }; S = Object.assign(E.blank(), keep); save(); modal = null; planned = null; V = { view: 'intro' }; render(true); break; }
  }
});
// Garder le panneau des réglages ouvert quand la page est redessinée.
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('settings')) V.setOpen = e.target.open; }, true);
document.addEventListener('input', e => {
  if (e.target.id === 'vq') { V.vq = e.target.value; const l = document.getElementById('vlist'); if (l) l.innerHTML = verbButtons(); return; }
  if (e.target.id === 'say' && cur) {
    cur.typed = e.target.value;
    const c = document.getElementById('check'); if (c) { const w = e.target.dataset.w || ''; c.disabled = !cur.typed.trim() || cur.typed.trim() === w.trim(); }
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'goal') { S.goal = +e.target.value; save(); render(); }
  if (e.target.id === 'rate') { S.rate = +e.target.value; save(); }
  if (e.target.id === 'vtense' && modal && modal.type === 'verb') { modal.tense = e.target.value; render(); }
  if (e.target.id === 'ptag') { V.ptag = e.target.value; render(); }
  if (e.target.id === 'lang') { S.lang = e.target.value; arFailed = false; save(); render(); }
  if (e.target.id === 'mode') { S.mode = e.target.value; save(); render(); }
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
// Bouton « retour » du navigateur et liens directs (#parcours, #verbes…).
window.addEventListener('hashchange', () => {
  if (NO_NAV.has(V.view)) return;
  const name = location.hash.slice(1), view = Object.keys(HASH).find(k => HASH[k] === name);
  if (!view || view === V.view || (view === 'course' && !V.tag)) return;
  go(view, view === 'course' ? { tag: V.tag, step: V.step } : null);
});

// ---------- démarrage ----------
function start(data) {
  try {
    if (data && data.V && data.V.view === 'lesson' && data.sess && data.cur && byId(data.cur.id)) { V = data.V; sess = data.sess; cur = data.cur; cur.busy = false; }
    else if (data && data.V && data.V.view === 'test' && data.test && data.cur) { V = data.V; test = data.test; cur = data.cur; cur.busy = false; }
    else if (S.level !== null) { const view = Object.keys(HASH).find(k => HASH[k] === location.hash.slice(1)); if (view && view !== 'course') V = { view }; }
  } catch (e) { /* nouvel état */ }
  render(true);
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => JSON.parse(JSON.stringify({ V, sess, test, cur: cur && Object.assign({}, cur, { res: null, checked: false, busy: false, committed: false }) })));
  initClaude();
  initSync();
}
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
}
