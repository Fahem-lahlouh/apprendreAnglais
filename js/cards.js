/* Cartes d'apprentissage : un identifiant unique par notion (mot ou sens, expression, verbe, règle, comparaison de temps),
   avec un favori indépendant du statut, une révision espacée, la migration des anciennes sauvegardes et la fusion de
   deux sauvegardes (deux appareils). Sans interface : testable dans Node (tests/cards.test.js).

   Identifiants : lex:<id du sens> · verb:<base> · rule:<notion de grammaire> · tense:<comparaison> · phrase:<exercice> (favori seul,
   la révision des phrases reste dans S.items, gérée par js/engine.js).
   Carte : { fav, ft, st, box, due, n, ok, ko, last, pn, pok, an, aok }
     fav/ft  favori et date du dernier changement        st   statut choisi à la main ('' | doing | hard | known | review)
     box/due boîte de Leitner (0 à 5) et date de révision  pn/pok reconnaissance (QCM)   an/aok production (phrase écrite) */
(function (root) {
'use strict';
const VERSION = 2;
const INTERVAL = [0, 1, 2, 4, 8, 16];
const STATUS = { new: 'À découvrir', doing: 'En cours', hard: 'Difficile', known: 'Appris', review: 'À réviser', master: 'Maîtrisé' };
const MANUAL = ['', 'doing', 'hard', 'known', 'review'];
const pad = n => String(n).padStart(2, '0');
const day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function addDays(s, n) { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d + n)); }
const clone = x => JSON.parse(JSON.stringify(x));

const get = (S, id) => (S.cards && S.cards[id]) || null;
function touch(S, id) {
  S.cards = S.cards || {};
  return S.cards[id] || (S.cards[id] = { fav: false, ft: 0, st: '', box: 0, due: null, n: 0, ok: 0, ko: 0, last: 0, pn: 0, pok: 0, an: 0, aok: 0 });
}
function toggleFav(S, id, now = Date.now()) { const c = touch(S, id); c.fav = !c.fav; c.ft = now; return c.fav; }
const isFav = (S, id) => !!(get(S, id) && get(S, id).fav);
const favs = S => Object.keys(S.cards || {}).filter(id => S.cards[id].fav);

// Statut choisi par l'élève. Il ne touche jamais au favori, et « Maîtrisé » ne se choisit pas : il se gagne par les réponses.
function setStatus(S, id, st, today = day()) {
  if (!MANUAL.includes(st)) return null;
  const c = touch(S, id);
  c.st = st; c.last = c.last || 0;
  if (st === 'review' || st === 'hard') c.due = today;
  if (st === 'known') { c.box = Math.max(c.box, 3); if (!c.due || c.due <= today) c.due = addDays(today, INTERVAL[c.box]); }
  if (st === 'doing' && !c.due) c.due = addDays(today, 1);
  return c;
}
// Réponse à un exercice sur la carte. mode : 'p' reconnaissance, 'a' production.
function record(S, id, ok, mode, today = day(), now = Date.now()) {
  const c = touch(S, id);
  c.n++; ok ? c.ok++ : c.ko++; c.last = now;
  if (mode === 'p') { c.pn++; if (ok) c.pok++; } else { c.an++; if (ok) c.aok++; }
  c.box = ok ? Math.min(c.box + 1, 5) : 1;
  c.due = addDays(today, INTERVAL[c.box]);
  if (c.st === 'review' || (c.st === 'hard' && ok && c.box >= 3) || (c.st === 'known' && !ok)) c.st = '';
  return c;
}
function status(S, id, today = day()) {
  const c = get(S, id);
  if (!c || (!c.n && !c.st && !c.due)) return 'new';
  if (c.st === 'hard') return 'hard';
  if (c.due && c.due <= today) return 'review';
  if (c.box >= 5) return 'master';
  if (c.n >= 3 && c.ko > c.ok) return 'hard';
  if (c.box >= 3 || c.st === 'known') return 'known';
  return 'doing';
}
// Cartes à revoir aujourd'hui, les plus fragiles d'abord. exists(id) écarte les cartes dont le contenu n'existe plus.
function dueList(S, today = day(), exists) {
  return Object.keys(S.cards || {}).filter(id => { const c = S.cards[id]; return c.due && c.due <= today && (!exists || exists(id)); })
    .sort((a, b) => S.cards[a].box - S.cards[b].box || (S.cards[a].due < S.cards[b].due ? -1 : S.cards[a].due > S.cards[b].due ? 1 : a < b ? -1 : 1));
}
function schedule(S, id, today = day()) { const c = touch(S, id); if (!c.due || c.due > today) c.due = today; return c; }
function snooze(S, id, days, today = day()) { const c = touch(S, id); c.due = addDays(today, Math.max(1, days)); return c; }
function unschedule(S, id) { const c = get(S, id); if (c) { c.due = null; if (c.st === 'review') c.st = ''; } return c; }

// ---------- migration des sauvegardes ----------
// v1 : favoris de verbes dans S.fav['v:take'], statuts dans S.vst.take, leçons à revoir dans S.rev.there.
function migrate(S) {
  if (!S || typeof S !== 'object') return S;
  S.cards = S.cards || {};
  S.scen = S.scen || {};
  S.lessons = S.lessons || {};
  for (const k of Object.keys(S.fav || {})) if (S.fav[k] && k.startsWith('v:')) { const c = touch(S, 'verb:' + k.slice(2)); c.fav = true; }
  for (const [b, st] of Object.entries(S.vst || {})) {
    const c = touch(S, 'verb:' + b);
    if (st === 'known') { c.st = 'known'; c.box = Math.max(c.box, 3); } else if (st === 'doing') c.st = 'doing';
  }
  for (const [t, d] of Object.entries(S.rev || {})) if (d) { const c = touch(S, 'rule:' + t); if (!c.due) c.due = typeof d === 'string' ? d : day(); }
  delete S.fav; delete S.vst; delete S.rev;
  S.v = VERSION;
  return S;
}
// Une sauvegarde importée ou reçue du compte : forme minimale exigée avant de l'accepter.
function validate(x) {
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(x)) return 'Ce texte n’est pas une sauvegarde.';
  if (x.v !== 1 && x.v !== 2) return 'Version de sauvegarde inconnue.';
  if (!(x.level === null || [0, 1, 2, 3].includes(x.level))) return 'Niveau invalide.';
  for (const k of ['items', 'tags', 'days']) if (!obj(x[k])) return `Sauvegarde incomplète (${k}).`;
  for (const k of ['hist', 'mistakes']) if (!Array.isArray(x[k])) return `Sauvegarde incomplète (${k}).`;
  for (const st of Object.values(x.items)) if (!obj(st) || typeof st.box !== 'number' || typeof st.n !== 'number') return 'Sauvegarde abîmée (phrases).';
  for (const c of Object.values(x.cards || {})) if (!obj(c) || typeof c.box !== 'number') return 'Sauvegarde abîmée (cartes).';
  return null;
}

// ---------- fusion de deux sauvegardes ----------
// Règle : rien n'est effacé en silence. Les réglages viennent de la sauvegarde la plus récente ; chaque phrase, carte, notion
// et leçon garde sa version la plus récente ou la plus avancée ; les journaux sont réunis. Le résultat ne dépend pas de l'ordre.
function merge(A, B) {
  A = migrate(clone(A)); B = migrate(clone(B));
  const newer = (B.updated || 0) > (A.updated || 0) ? B : A, older = newer === A ? B : A;
  const M = Object.assign({}, clone(older), clone(newer));
  const pick = (a, b, later) => !a ? b : !b ? a : later(a, b) ? a : b;
  const union = (x, y, f) => { const o = {}; for (const k of [...new Set(Object.keys(x || {}).concat(Object.keys(y || {})))].sort()) o[k] = clone(f((x || {})[k], (y || {})[k])); return o; };
  const byLast = (a, b) => (a.last || 0) > (b.last || 0) || ((a.last || 0) === (b.last || 0) && (a.n || 0) >= (b.n || 0));
  M.items = union(A.items, B.items, (a, b) => pick(a, b, byLast));
  M.cards = union(A.cards, B.cards, (a, b) => {
    if (!a || !b) return a || b;
    const c = Object.assign({}, byLast(a, b) ? a : b), f = (a.ft || 0) === (b.ft || 0) ? { fav: a.fav || b.fav, ft: a.ft || 0 } : (a.ft || 0) > (b.ft || 0) ? a : b;
    c.fav = !!f.fav; c.ft = f.ft || 0;
    return c;
  });
  M.tags = union(A.tags, B.tags, (a, b) => pick(a, b, (x, y) => (x.n || 0) > (y.n || 0) || ((x.n || 0) === (y.n || 0) && (x.s || 0) >= (y.s || 0))));
  M.days = union(A.days, B.days, (a, b) => Math.max(a || 0, b || 0));
  M.sd = union(A.sd, B.sd, (a, b) => a || b);
  M.lessons = union(A.lessons, B.lessons, (a, b) => {
    if (!a || !b) return a || b;
    const o = Object.assign({}, a, b);
    o.step = Math.max(a.step || 0, b.step || 0);
    if (a.done || b.done) o.done = [a.done, b.done].filter(Boolean).sort()[0];
    if (a.score != null || b.score != null) o.score = Math.max(a.score || 0, b.score || 0);
    if (a.ex || b.ex) o.ex = [a.ex, b.ex].filter(Boolean).sort().pop();
    return o;
  });
  M.scen = union(A.scen, B.scen, (a, b) => pick(a, b, (x, y) => (x.done ? 1 : 0) > (y.done ? 1 : 0) || ((x.done ? 1 : 0) === (y.done ? 1 : 0) && (x.t || 0) >= (y.t || 0))));
  M.extra = union(A.extra, B.extra, (a, b) => [...new Set((a || []).concat(b || []))].slice(-5));
  const log = (x, y, n, desc) => { const seen = new Set(), o = []; for (const e of (x || []).concat(y || [])) { const k = e.t + '|' + e.id; if (!seen.has(k)) { seen.add(k); o.push(e); } } o.sort((p, q) => desc ? q.t - p.t : p.t - q.t); return desc ? o.slice(0, n) : o.slice(-n); };
  M.hist = log(A.hist, B.hist, 150, false);
  M.mistakes = log(A.mistakes, B.mistakes, 40, true);
  M.xp = Math.max(A.xp || 0, B.xp || 0);
  M.best = Math.max(A.best || 0, B.best || 0);
  M.sessions = Math.max(A.sessions || 0, B.sessions || 0);
  const last = (A.lastDay || '') >= (B.lastDay || '') ? A : B, other = last === A ? B : A;
  M.lastDay = last.lastDay || null;
  M.streak = last.lastDay === other.lastDay ? Math.max(A.streak || 0, B.streak || 0) : last.streak || 0;
  if (A.level !== null && B.level !== null && A.level !== undefined && B.level !== undefined) M.level = newer.level;
  else M.level = A.level != null ? A.level : B.level != null ? B.level : null;
  M.updated = Math.max(A.updated || 0, B.updated || 0);
  M.v = VERSION;
  return M;
}

const Cards = { VERSION, STATUS, MANUAL, INTERVAL, day, addDays, get, touch, toggleFav, isFav, favs, setStatus, record, status, dueList, schedule, snooze, unschedule, migrate, validate, merge };
if (typeof module !== 'undefined' && module.exports) module.exports = Cards;
else root.Cards = Cards;
})(typeof self !== 'undefined' ? self : this);
