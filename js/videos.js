/* Comprendre des vidéos : on regarde, on écoute, puis on raconte avec ses mots.

   Les trois vidéos de ce premier lot sont ORIGINALES : scénario du pack V5, voix américaine de synthèse (Piper,
   « Kristin », données LibriVox du domaine public), images dessinées pour l'appli. Ce n'est pas un locuteur humain,
   et l'appli le dit. Aucune vidéo, piste audio ni sous-titre d'un tiers n'est copié.

   La correction ne s'appuie que sur les points-clés validés ci-dessous (source de vérité). Elle accepte la
   reformulation : chaque point est reconnu par des familles de mots, pas par une phrase exacte.
   Ce que le moteur local ne sait pas juger (qualité de l'anglais, prononciation) est rendu « non évalué ». */
(function (root) {
'use strict';
const VERSION = 1;
const GRID = { main_idea: 'Idée principale', key_details: 'Détails importants', sequence: 'Ordre des événements', english_language: 'Qualité de l’anglais', delivery: 'Expression orale' };
const MARK = { ok: 'acquis', part: 'partiel', todo: 'à travailler', none: 'non évalué' };
const RIGHTS = { original: 'Vidéo originale de l’appli : scénario, voix de synthèse et images créés pour ce projet. Aucun contenu tiers.' };

/* point : { id, main?, fr (ce qu'il fallait comprendre, sans donner la phrase), model (une façon simple de le dire),
            need: [[famille de mots], …] toutes les familles doivent être présentes (anglais, et français en secours),
            wrong: [{ re, fr }] contresens connus : signalés seulement si le point n'est pas déjà bien restitué } */
const VIDEOS = [
  { id: 'a1-new-job', title: 'New at the office', titleFr: 'Nouvelle au bureau', level: 'A1', topic: 'daily', accent: 'us',
    voice: 'Voix américaine de synthèse (Kristin, Piper)', rights: 'original', src: 'video/a1-new-job.mp4', poster: 'video/a1-new-job.jpg', dur: 0,
    themeFr: 'Se présenter et parler de sa journée', listenFr: 'Écoute qui parle, comment elle va au travail et ce qu’elle fait aujourd’hui.',
    keywords: [['new', 'nouveau, nouvelle', 'جديد'], ['office', 'bureau', 'مكتب'], ['downtown', 'en centre-ville', 'في وسط المدينة'], ['meeting', 'réunion', 'اجتماع'], ['after', 'après', 'بعد']],
    cues: [
      ['Hi, I\'m Alex.', 'Salut, je m’appelle Alex.', 'مرحبًا، أنا أليكس.'],
      ['I\'m new here.', 'Je suis nouvelle ici.', 'أنا جديدة هنا.'],
      ['I work in a small office downtown.', 'Je travaille dans un petit bureau en centre-ville.', 'أعمل في مكتب صغير في وسط المدينة.'],
      ['Every morning, I take the bus.', 'Tous les matins, je prends le bus.', 'كل صباح أركب الحافلة.'],
      ['Today, I have a meeting at ten.', 'Aujourd’hui, j’ai une réunion à dix heures.', 'اليوم لدي اجتماع في العاشرة.'],
      ['After the meeting, I\'ll call my friend.', 'Après la réunion, j’appellerai mon amie.', 'بعد الاجتماع سأتصل بصديقتي.']],
    points: [
      { id: 'new', main: true, fr: 'Qui parle, et depuis quand elle est là', model: 'Alex is new at the office.', need: [['new', 'nouveau', 'nouvelle', 'just started', 'first day', 'first week', 'vient d\'arriver']] },
      { id: 'office', fr: 'Où elle travaille', model: 'She works in a small office downtown.', need: [['office', 'bureau'], ['downtown', 'city center', 'city centre', 'centre', 'center', 'in the city', 'in town']] },
      { id: 'bus', fr: 'Comment elle va au travail', model: 'She takes the bus every morning.', need: [['bus']],
        wrong: [{ re: 'train|metro|subway|car|bike|bicycle|on foot|walks?|voiture|vélo|à pied', fr: 'Pour aller au travail, elle prend le bus (pas un autre moyen de transport).' }] },
      { id: 'meeting', main: true, fr: 'Ce qu’elle a aujourd’hui, et à quelle heure', model: 'Today she has a meeting at ten.', need: [['meeting', 'réunion', 'reunion'], ['ten', '10', 'dix']],
        wrong: [{ re: '\\b(at|à) (nine|eleven|two|three|9|11|2|3)\\b|neuf heures|onze heures', fr: 'La réunion est à dix heures.' }] },
      { id: 'call', fr: 'Ce qu’elle fera après', model: 'After the meeting, she will call her friend.', need: [['call', 'phone', 'appel', 'téléphon', 'telephon'], ['friend', 'ami']],
        wrong: [{ re: 'brother|sister|boss|mother|father|frère|sœur|chef|mère|père', fr: 'Après la réunion, elle appelle une amie (pas quelqu’un de sa famille ni son chef).' }] }],
    questions: [
      { q: 'How does Alex go to work?', o: ['By bus', 'By train', 'By car'], a: 0, why: 'Elle dit : « Every morning, I take the bus. »' },
      { q: 'When is the meeting?', o: ['At nine', 'At ten', 'After lunch'], a: 1, why: '« Today, I have a meeting at ten. »' },
      { q: 'What will Alex do after the meeting?', o: ['Go home', 'Call a friend', 'Take the bus'], a: 1, why: '« After the meeting, I\'ll call my friend. »' }],
    useful: [['take the bus', 'prendre le bus', 'يركب الحافلة'], ['have a meeting', 'avoir une réunion', 'لديه اجتماع'], ['I\'m new here', 'je suis nouveau / nouvelle ici', 'أنا جديد هنا']] },

  { id: 'a2-lost-keys', ordered: true, title: 'Where are my keys?', titleFr: 'Où sont mes clés ?', level: 'A2', topic: 'daily', accent: 'us',
    voice: 'Voix américaine de synthèse (Kristin, Piper)', rights: 'original', src: 'video/a2-lost-keys.mp4', poster: 'video/a2-lost-keys.jpg', dur: 0,
    themeFr: 'Raconter un petit problème au passé', listenFr: 'Écoute ce qu’elle cherche, qui l’aide, et où l’histoire se termine.',
    keywords: [['keys', 'clés', 'مفاتيح'], ['look', 'regarder, chercher', 'ينظر، يبحث'], ['brother', 'frère', 'أخ'], ['kitchen', 'cuisine', 'مطبخ'], ['late', 'en retard', 'متأخر']],
    cues: [
      ['Yesterday morning, I couldn\'t find my keys.', 'Hier matin, je ne trouvais pas mes clés.', 'صباح أمس لم أجد مفاتيحي.'],
      ['I looked in my bag, on my desk, and near the door.', 'J’ai regardé dans mon sac, sur mon bureau et près de la porte.', 'بحثت في حقيبتي وعلى مكتبي وقرب الباب.'],
      ['My brother called while I was looking.', 'Mon frère a appelé pendant que je cherchais.', 'اتصل أخي بينما كنت أبحث.'],
      ['He asked me to check the kitchen.', 'Il m’a demandé de vérifier dans la cuisine.', 'طلب مني أن أتحقق من المطبخ.'],
      ['I found the keys next to the coffee machine.', 'J’ai trouvé les clés à côté de la machine à café.', 'وجدت المفاتيح بجانب آلة القهوة.'],
      ['I was late, but I finally got to work.', 'J’étais en retard, mais je suis finalement arrivée au travail.', 'تأخرت، لكنني وصلت أخيرًا إلى العمل.']],
    points: [
      { id: 'when', fr: 'Quand ça s’est passé', model: 'It happened yesterday morning.', need: [['yesterday', 'hier']] },
      { id: 'keys', main: true, fr: 'Ce qu’elle cherchait', model: 'She couldn\'t find her keys.', need: [['key', 'clé', 'cle', 'clef'], ['find', 'found', 'look', 'lost', 'lose', 'search', 'cherch', 'perdu', 'trouv', 'where']],
        wrong: [{ re: 'phone|wallet|bag was lost|lost (her|my|the) (phone|bag|wallet)|téléphone|portefeuille', fr: 'Ce qu’elle cherche, ce sont ses clés.' }] },
      { id: 'brother', fr: 'Qui a appelé, et ce qu’il a conseillé', model: 'Her brother called and told her to check the kitchen.', need: [['brother', 'frère', 'frere'], ['kitchen', 'cuisine']],
        wrong: [{ re: 'sister|friend|mother|father|boss|colleague|sœur|ami|mère|père|chef', fr: 'C’est son frère qui a appelé.' }] },
      { id: 'coffee', main: true, fr: 'Où étaient les clés', model: 'The keys were next to the coffee machine.', need: [['coffee', 'café', 'cafe']],
        wrong: [{ re: 'in (her|my|the) bag|on (her|my|the) desk|near the door|in (her|my|the) car|dans (son|mon|le) sac|sur (son|mon|le) bureau', fr: 'Les clés étaient à côté de la machine à café. Le sac, le bureau et la porte sont les endroits où elle a cherché d’abord.' }] },
      { id: 'late', fr: 'Comment l’histoire se termine', model: 'She was late, but she finally got to work.', need: [['late', 'retard']],
        wrong: [{ re: 'on time|early|stayed (at )?home|did(n\'t| not) go|à l\'heure|en avance', fr: 'Elle est arrivée au travail, mais en retard.' }] }],
    questions: [
      { q: 'Where were the keys?', o: ['In her bag', 'Next to the coffee machine', 'Near the door'], a: 1, why: '« I found the keys next to the coffee machine. »' },
      { q: 'Who called?', o: ['Her brother', 'Her boss', 'A friend'], a: 0, why: '« My brother called while I was looking. »' },
      { q: 'Did she get to work on time?', o: ['Yes, she was early', 'No, she was late', 'She stayed at home'], a: 1, why: '« I was late, but I finally got to work. »' }],
    useful: [['I couldn\'t find…', 'je ne trouvais pas…', 'لم أجد…'], ['next to', 'à côté de', 'بجانب'], ['get to work', 'arriver au travail', 'يصل إلى العمل']] },

  { id: 'b1-login-bug', ordered: true, title: 'A bug on the login page', titleFr: 'Un bug sur la page de connexion', level: 'B1', topic: 'it', accent: 'us',
    voice: 'Voix américaine de synthèse (Kristin, Piper)', rights: 'original', src: 'video/b1-login-bug.mp4', poster: 'video/b1-login-bug.jpg', dur: 0,
    themeFr: 'Expliquer un incident en réunion d’équipe', listenFr: 'Écoute quel est le problème, ce que l’équipe a vérifié, et ce qui est prévu ensuite. Scénario inventé, pas un incident réel.',
    keywords: [['issue', 'problème', 'مشكلة'], ['sign in', 'se connecter', 'يسجّل الدخول'], ['logs', 'journaux (traces de l’application)', 'سجلات'], ['roll back', 'revenir à la version précédente', 'يتراجع عن التغيير'], ['fix', 'correctif', 'إصلاح']],
    cues: [
      ['During our morning stand-up, I explained an issue with the login page.', 'Pendant notre point du matin, j’ai expliqué un problème sur la page de connexion.', 'خلال اجتماعنا الصباحي شرحت مشكلة في صفحة تسجيل الدخول.'],
      ['Some users could sign in, but others received an error.', 'Certains utilisateurs pouvaient se connecter, mais d’autres recevaient une erreur.', 'بعض المستخدمين استطاعوا الدخول، لكن آخرين تلقوا خطأ.'],
      ['I reviewed the application logs and noticed the problem happened after a recent update.', 'J’ai relu les journaux de l’application et remarqué que le problème arrivait après une mise à jour récente.', 'راجعت سجلات التطبيق ولاحظت أن المشكلة حدثت بعد تحديث حديث.'],
      ['We rolled back the change in our test environment and confirmed that the error disappeared.', 'Nous avons annulé le changement dans notre environnement de test et confirmé que l’erreur disparaissait.', 'تراجعنا عن التغيير في بيئة الاختبار وتأكدنا أن الخطأ اختفى.'],
      ['Next, I\'ll prepare a fix and ask a teammate to review it.', 'Ensuite, je préparerai un correctif et demanderai à un collègue de le relire.', 'بعد ذلك سأجهّز إصلاحًا وأطلب من زميل مراجعته.']],
    points: [
      { id: 'login', main: true, fr: 'Où se trouve le problème', model: 'There was an issue with the login page.', need: [['login', 'log in', 'sign in', 'sign-in', 'connexion', 'connect'], ['issue', 'problem', 'bug', 'error', 'problème', 'probleme', 'erreur', 'not work', 'didn\'t work', 'fail']] },
      { id: 'some', fr: 'Qui était touché', model: 'Some users could sign in, but others got an error.', need: [['some', 'not all', 'not every', 'others', 'part of', 'certain', 'pas tous', 'une partie', 'd\'autres'], ['user', 'people', 'customer', 'utilisateur', 'client', 'gens']],
        wrong: [{ re: 'all (the )?users|every user|everyone|nobody could|no one could|tous les utilisateurs|personne ne', fr: 'Seulement une partie des utilisateurs avait l’erreur : certains arrivaient à se connecter.' }] },
      { id: 'update', main: true, fr: 'Ce que les journaux ont montré', model: 'The logs showed that the problem started after a recent update.', need: [['update', 'release', 'deploy', 'new version', 'mise à jour', 'mise a jour', 'change'], ['log', 'journa', 'after', 'since', 'après', 'apres', 'depuis']] },
      { id: 'rollback', fr: 'Ce que l’équipe a essayé, et le résultat', model: 'They rolled back the change in the test environment and the error disappeared.', need: [['roll back', 'rolled back', 'rollback', 'revert', 'undo', 'undid', 'went back', 'previous version', 'removed the change', 'annul', 'revenu', 'retir'], ['test', 'staging', 'disappear', 'gone', 'fixed', 'worked', 'no more', 'no error', 'dispar', 'plus d\'erreur']],
        wrong: [{ re: 'in production|in prod\\b|en production', fr: 'Le retour en arrière a été fait dans l’environnement de test, pas en production.' }] },
      { id: 'next', fr: 'Ce qui est prévu ensuite', model: 'Next, she will prepare a fix and ask a teammate to review it.', need: [['fix', 'correct', 'patch', 'solution', 'repair'], ['review', 'teammate', 'colleague', 'check', 'relire', 'relecture', 'collègue', 'collegue', 'verif', 'vérif']] }],
    questions: [
      { q: 'What did the logs suggest?', o: ['The issue appeared after an update', 'The server was down', 'The users typed a wrong password'], a: 0, why: '« … the problem happened after a recent update. »' },
      { q: 'Where was the rollback tested?', o: ['In production', 'In the test environment', 'On a laptop'], a: 1, why: '« We rolled back the change in our test environment… »' },
      { q: 'What happens next?', o: ['Nothing, it is solved', 'A fix, then a review by a teammate', 'A meeting with the client'], a: 1, why: '« Next, I\'ll prepare a fix and ask a teammate to review it. »' }],
    useful: [['roll back a change', 'annuler un changement, revenir en arrière', 'يتراجع عن تغيير'], ['the error disappeared', 'l’erreur a disparu', 'اختفى الخطأ'], ['ask a teammate to review it', 'demander à un collègue de le relire', 'يطلب من زميل مراجعته']] }
];
// Sources externes repérées par le pack : rien n'est intégré tant que les droits et les points-clés ne sont pas validés extrait par extrait.
const CANDIDATES = [
  { id: 'voa-lets-learn-1', title: 'Let’s Learn English, niveau 1', source: 'VOA Learning English', url: 'https://learningenglish.voanews.com/p/5644.html', level: 'A0 à A2', status: 'à étudier' },
  { id: 'voa-lets-learn-2', title: 'Let’s Learn English, niveau 2', source: 'VOA Learning English', url: 'https://learningenglish.voanews.com/p/6765.html', level: 'A2 à B1', status: 'à étudier' },
  { id: 'voa-news-words', title: 'News Words', source: 'VOA Learning English', url: 'https://learningenglish.voanews.com/p/5631.html', level: 'A2 à B2', status: 'à étudier' }
];
/* Durées réelles des phrases (secondes), écrites par tools/gen_video.py dans video/timings.js. */
const TIMES = (typeof module === 'object' && module.exports) ? (() => { try { return require('../video/timings.js'); } catch (e) { return {}; } })() : (root.VIDEO_TIMINGS || {});
for (const v of VIDEOS) {
  const t = TIMES[v.id] || { dur: 0, cues: [] };
  v.dur = t.dur || 0;
  v.cues = v.cues.map(([en, fr, ar], i) => ({ en, fr, ar, t0: t.cues[i] ? t.cues[i][0] : 0, t1: t.cues[i] ? t.cues[i][1] : 0 }));
  v.keywords = v.keywords.map(([en, fr, ar]) => ({ en, fr, ar }));
  v.useful = v.useful.map(([en, fr, ar]) => ({ en, fr, ar }));
  v.script = v.cues.map(c => c.en).join(' ');
}
const get = id => VIDEOS.find(v => v.id === id) || null;

const norm = t => ' ' + String(t || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9àâäçéèêëîïôöùûüœ' -]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
// Un terme est reconnu avec ses terminaisons courantes : « key » reconnaît keys, « look » looked et looking,
// « cherch » cherchait. Les mots courts ne prennent que s, es, ed, d, ing, e : « bus » ne reconnaît pas busy.
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RX = {};
const at = (text, term) => { const re = RX[term] || (RX[term] = new RegExp(' ' + esc(term) + (term.length >= 5 ? "[a-zà-ÿ']{0,3}" : "(?:s|es|ed|d|ing|e)?") + '(?= )')); const m = re.exec(text); return m ? m.index : -1; };
const words = t => norm(t).trim().split(' ').filter(Boolean);
const FR_HINT = /\b(le|la|les|un|une|des|est|elle|il|je|et|dans|pour|avec|qui|que|pas|sur|son|ses|du|au|a|était|ont)\b/g;
const EN_HINT = /\b(the|is|was|she|he|her|his|and|in|to|a|at|with|they|it|has|have|of|on|for|but|i|my)\b/g;
function language(text) {
  if (/[؀-ۿ]/.test(text)) return 'ar';
  const n = norm(text), fr = (n.match(FR_HINT) || []).length + (/[àâçéèêëîïôùûœ]/.test(n) ? 2 : 0), en = (n.match(EN_HINT) || []).length;
  return fr > en ? 'fr' : 'en';
}
/* Analyse locale d'un résumé. Ne lit que les points-clés validés ; n'invente aucun fait.
   Renvoie { lang, words, enough, points:[{id, found, pos}], errors:[{point, fr}], grid, missing, copied } */
function analyse(video, text, o = {}) {
  const n = norm(text), lang = language(text), count = words(text).length, min = video.level === 'A1' ? 6 : 8;
  const res = { lang, words: count, enough: count >= min, points: [], errors: [], grid: {}, missing: [], copied: false, oral: !!o.oral };
  for (const p of video.points) {
    let pos = -1, found = true;
    for (const fam of p.need) { const hits = fam.map(t => at(n, t)).filter(i => i >= 0); if (!hits.length) { found = false; break; } pos = Math.max(pos, Math.min(...hits)); }
    res.points.push({ id: p.id, found, pos: found ? pos : -1 });
    if (!found) {
      for (const w of p.wrong || []) if (new RegExp('(^|[^a-zà-ÿ])(' + w.re + ')(?![a-zà-ÿ])', 'i').test(n)) { res.errors.push({ point: p.id, fr: w.fr }); break; }
      res.missing.push(p.id);
    }
  }
  // Résumé recopié mot pour mot (possible seulement après avoir vu les sous-titres) : on le dit, sans sanction.
  const sn = norm(video.script).trim().split(' '), un = n.trim().split(' ');
  if (un.length >= 8) { const set = new Set(); for (let i = 0; i + 5 <= sn.length; i++) set.add(sn.slice(i, i + 5).join(' ')); let same = 0; for (let i = 0; i + 5 <= un.length; i++) if (set.has(un.slice(i, i + 5).join(' '))) same++; res.copied = same / Math.max(1, un.length - 4) > 0.6; }
  res.unverifiable = lang === 'ar';
  if (res.unverifiable) res.enough = count >= 4;
  return grade(video, res);
}
/* Calcule la grille à partir des points retrouvés et des contresens. Appelée aussi après la relecture par Claude
   (res.language = 'ok' | 'part' | 'todo' quand l'anglais a pu être relu). */
function grade(video, res) {
  const G = res.grid = {};
  if (!res.enough || (res.unverifiable && !res.ai)) { for (const k of Object.keys(GRID)) G[k] = 'none'; return res; }
  const found = res.points.filter(p => p.found), mains = video.points.filter(p => p.main), mainFound = mains.filter(p => res.points.find(x => x.id === p.id).found).length;
  res.missing = res.points.filter(p => !p.found).map(p => p.id);
  G.main_idea = mainFound === mains.length ? 'ok' : mainFound ? 'part' : 'todo';
  const ratio = found.length / video.points.length;
  G.key_details = res.errors.length && ratio >= 0.6 ? 'part' : ratio >= 0.6 ? 'ok' : ratio >= 0.3 ? 'part' : 'todo';
  // L'ordre n'est jugé que pour un récit (video.ordered), et à partir de trois points retrouvés dont la place dans le texte est connue.
  const placed = found.filter(p => p.pos >= 0);
  if (!video.ordered || placed.length < 3) G.sequence = 'none';
  else { let inv = 0; for (let i = 1; i < placed.length; i++) if (placed[i].pos < placed[i - 1].pos) inv++; G.sequence = inv === 0 ? 'ok' : inv === 1 ? 'part' : 'todo'; }
  G.english_language = res.lang === 'en' && MARK[res.language] && res.language !== 'none' ? res.language : 'none';
  // L'expression orale n'est jamais notée : une transcription ne dit rien de fiable sur la prononciation.
  G.delivery = 'none';
  return res;
}
// Vérifie les données : tout ce que l'écran affiche doit exister, et chaque phrase modèle doit valider son propre point.
function validate(v) {
  if (!v || !/^[a-z0-9-]+$/.test(v.id || '')) return 'identifiant invalide';
  if (!['A1', 'A2', 'B1', 'B2', 'C1'].includes(v.level)) return 'niveau absent';
  if (v.accent !== 'us' && v.accent !== 'uk') return 'accent absent';
  if (!RIGHTS[v.rights]) return 'statut des droits absent';
  if (!v.src || !v.poster) return 'fichier absent';
  if (v.keywords.length < 3 || v.keywords.length > 5 || v.keywords.some(k => !k.en || !k.fr || !k.ar)) return 'mots-clés : 3 à 5, traduits';
  if (!v.cues.length || v.cues.some(c => !c.en || !c.fr || !c.ar)) return 'phrases non traduites';
  if (v.points.length < 3 || !v.points.some(p => p.main)) return 'points-clés insuffisants';
  for (const p of v.points) { if (!p.fr || !p.model || !p.need || !p.need.length) return 'point incomplet : ' + p.id;
    const r = analyse(v, v.points.map(x => x.model).join(' ')); if (!r.points.find(x => x.id === p.id).found) return 'la phrase modèle ne valide pas son point : ' + p.id; }
  if (v.questions.length < 2 || v.questions.some(q => !q.q || q.o.length < 3 || !(q.a >= 0 && q.a < q.o.length) || !q.why)) return 'questions incomplètes';
  return null;
}
const API = { VERSION, VIDEOS, CANDIDATES, GRID, MARK, RIGHTS, get, analyse, grade, validate, language, norm };
if (typeof module === 'object' && module.exports) module.exports = API; else root.Videos = API;
})(typeof self !== 'undefined' ? self : this);
