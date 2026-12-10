/* Moteur : normalisation, correction expliquée, adaptation, série de jours.
   Pur JavaScript, sans dépendance : utilisable dans la page et testable avec Node. */
(function (root) {
'use strict';

const W = s => new Set(s.split(' '));
const SUBJ = W('i you he she it we they');
const S3P = W('he she it');
const BE = W('am is are was were');
const BEP = W('am is are');
const DOF = W('do does did');
const MODALS = W('can could will would should must might may shall');
const AFTER_BASE = new Set([...DOF, ...MODALS, 'to']);
const PREPS = W('in on at to for from by with of about since during until into near');
const ARTS = W('a an the');
const POSS = W('my your his her its our their');
const PRON = W('he she it they him them');
const WHQ = W('where when how why what');
const FREQ = W('always usually often sometimes never rarely');
const ADJ = W('big small large little red black white blue green yellow new old young nice good bad great cheap expensive beautiful long short tall hot cold important interesting happy tired ready late early busy free easy difficult fast slow quiet noisy clean dirty comfortable delicious modern pretty full empty useful hungry thirsty sunny');
const ADJ_S_OK = W('news goods colds blues greens whites frees slows longs');
const COMP = { big:'bigger', small:'smaller', cheap:'cheaper', fast:'faster', old:'older', young:'younger', tall:'taller', long:'longer', short:'shorter', hot:'hotter', cold:'colder', easy:'easier', nice:'nicer', large:'larger', near:'nearer', quick:'quicker', slow:'slower', early:'earlier', late:'later', busy:'busier', happy:'happier', good:'better', bad:'worse', far:'further', high:'higher', low:'lower', close:'closer', safe:'safer', warm:'warmer' };
const COMPV = new Set(Object.values(COMP));
const JOBS = W('teacher nurse doctor engineer accountant student manager developer waiter waitress driver lawyer architect cook chef secretary assistant designer journalist pharmacist consultant cashier farmer mechanic plumber electrician artist writer salesman saleswoman receptionist programmer dentist baker builder cleaner translator nanny photographer');
const UNC = W('information advice luggage baggage furniture news homework equipment feedback knowledge software traffic work');
const UNC_PL = { informations:'information', advices:'advice', luggages:'luggage', baggages:'baggage', furnitures:'furniture', homeworks:'homework', equipments:'equipment', feedbacks:'feedback', knowledges:'knowledge', softwares:'software' };
const MUCH_N = W('money time luggage information advice work traffic water milk bread');
const PLC = W('people bags days hours rooms tickets nights times euros dollars pounds children questions meetings emails suitcases minutes weeks years months friends apples cars trains books men women brothers sisters');
const DUR = W('year years day days month months week weeks hour hours minute minutes');
const NUMW = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const NUMSET = new Set([...NUMW, ...TENS.filter(Boolean), 'hundred']);
const CONFUSE = new Set(['then|than', 'were|where', 'wear|where', 'of|off', 'to|too', 'lose|loose', 'quite|quiet', 'live|life', 'their|there', 'here|hear', 'four|for', 'want|went', 'will|well', 'work|walk', 'bed|bad', 'sheep|ship', 'leave|live', 'buy|by']);

const IRR = {
  be:['was','been'], have:['had','had'], do:['did','done'], go:['went','gone'], get:['got','got'], buy:['bought','bought'],
  take:['took','taken'], make:['made','made'], see:['saw','seen'], come:['came','come'], eat:['ate','eaten'],
  drink:['drank','drunk'], find:['found','found'], give:['gave','given'], leave:['left','left'], meet:['met','met'],
  pay:['paid','paid'], say:['said','said'], send:['sent','sent'], sleep:['slept','slept'], speak:['spoke','spoken'],
  spend:['spent','spent'], tell:['told','told'], think:['thought','thought'], write:['wrote','written'], know:['knew','known'],
  lose:['lost','lost'], sit:['sat','sat'], stand:['stood','stood'], understand:['understood','understood'], begin:['began','begun'],
  bring:['brought','brought'], catch:['caught','caught'], choose:['chose','chosen'], drive:['drove','driven'], fly:['flew','flown'],
  forget:['forgot','forgotten'], hear:['heard','heard'], keep:['kept','kept'], put:['put','put'], read:['read','read'],
  run:['ran','run'], sell:['sold','sold'], swim:['swam','swum'], teach:['taught','taught'], wake:['woke','woken'],
  wear:['wore','worn'], win:['won','won'], feel:['felt','felt'], fall:['fell','fallen'], become:['became','become'],
  build:['built','built'], break:['broke','broken'], cost:['cost','cost'], cut:['cut','cut'], let:['let','let'],
  lend:['lent','lent'], mean:['meant','meant'], sing:['sang','sung'], grow:['grew','grown'], ring:['rang','rung'], show:['showed','shown']
};
const VERBS = new Set([...Object.keys(IRR), ...('work live like love want need play watch start finish call help visit travel stay arrive open close cook study use wait ask answer book rain prefer hate enjoy change check order learn walk try move talk believe remember dance return rent cancel repeat agree carry clean wash smoke receive reserve look listen').split(' ')]);
const DOUBLE = { stop:'stopped', plan:'planned', shop:'shopped', travel:'travelled', prefer:'preferred', chat:'chatted', drop:'dropped' };
const PAST2BASE = {};
for (const b of Object.keys(IRR)) if (b !== 'be') PAST2BASE[IRR[b][0]] = b;

const FALSE = {
  actually: "Faux ami : actually = en fait. « Actuellement » se dit currently ou at the moment.",
  reunion: "Faux ami : reunion = des retrouvailles. Une réunion de travail = a meeting.",
  formation: "« Une formation » (professionnelle) se dit training.",
  library: "Faux ami : library = bibliothèque. Une librairie = a bookshop.",
  journey: "Faux ami : journey = un trajet, un voyage. Une journée = a day.",
  travel: "travel = voyager. Le travail = work, un travail = a job.",
  eventually: "Faux ami : eventually = finalement. « Éventuellement » = possibly, maybe.",
  sensible: "Faux ami : sensible = raisonnable. « Sensible » se dit sensitive.",
  stage: "« Un stage » se dit an internship."
};

const PREP_WHY = {
  at: "at s'utilise pour une heure précise (at ten) ou un lieu précis où l'on fait quelque chose (at the airport, at work, at home).",
  on: "on s'utilise pour un jour ou une date (on Monday, on 5 May) et pour un étage (on the second floor).",
  in: "in s'utilise pour un mois, une année, une ville, un pays ou une partie de la journée (in July, in 2020, in London, in the morning).",
  to: "to indique la destination : go to London, go to work.",
  by: "by + moyen de transport ou de paiement : by bus, by train, by card.",
  for: "for indique une durée (for three years) ; attendre quelque chose = wait for something.",
  since: "since indique un point de départ (since 2020, since Monday) ; pour une durée, on utilise for.",
  from: "from = de (provenance) : I am from France, from home.",
  with: "with = avec.",
  about: "about = au sujet de, à propos de.",
  of: "of = de (appartenance, quantité) : a glass of water."
};

// ---------- utilitaires ----------
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function s3(v) {
  if (v === 'have') return 'has';
  if (v === 'be') return 'is';
  if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  return v + 's';
}
function ed(v) {
  if (DOUBLE[v]) return DOUBLE[v];
  if (/e$/.test(v)) return v + 'd';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied';
  return v + 'ed';
}
const pastOf = v => (IRR[v] ? IRR[v][0] : ed(v));
const ppOf = v => (IRR[v] ? IRR[v][1] : ed(v));
function baseOfS3(w) {
  if (w === 'has') return 'have';
  for (const c of [w.slice(0, -1), w.slice(0, -2), w.slice(0, -3) + 'y']) if (VERBS.has(c) && s3(c) === w) return c;
  return null;
}
function baseOfPast(w) {
  if (PAST2BASE[w]) return PAST2BASE[w];
  if (!/ed$/.test(w)) return null;
  for (const c of [w.slice(0, -2), w.slice(0, -1), w.slice(0, -3) + 'y', w.slice(0, -3)]) if (VERBS.has(c) && ed(c) === w) return c;
  return null;
}
// participe « régularisé » à tort : buyed, goed, haved
const REAL_ED = W('bed seed red need feed speed shed wed fed led');
function wrongRegular(w) {
  if (!/ed$/.test(w) || REAL_ED.has(w)) return null;
  for (const c of [w.slice(0, -2), w.slice(0, -1)]) if (IRR[c] && c !== 'be') return c;
  return null;
}
function wantsAn(w) {
  if (!w) return false;
  if (/^(hour|honest|honou?r|heir)/.test(w)) return true;
  if (/^\d/.test(w)) return /^(8|11|18|80)/.test(w);
  if (!/^[aeiou]/.test(w)) return false;
  return !/^(uni(?!m|n)|use|usu|uti|eu|ewe|one|once|ur[aeiou]|uk)/.test(w);
}
const beOf = s => (s === 'i' ? 'am' : S3P.has(s) ? 'is' : 'are');
function numWords(n) {
  if (n < 20) return NUMW[n];
  const t = Math.floor(n / 10), u = n % 10;
  return TENS[t] + (u ? ' ' + NUMW[u] : '');
}
const isNum = w => !!w && (NUMSET.has(w) || /^\d+$/.test(w));

// ---------- normalisation ----------
const CONTR = { "i'm":'i am', "you're":'you are', "we're":'we are', "they're":'they are', "he's":'he is', "she's":'she is', "it's":'it is', "that's":'that is', "there's":'there is', "what's":'what is', "where's":'where is', "who's":'who is', "how's":'how is', "here's":'here is', "let's":'let us', "i've":'i have', "you've":'you have', "we've":'we have', "they've":'they have', "i'll":'i will', "you'll":'you will', "he'll":'he will', "she'll":'she will', "it'll":'it will', "we'll":'we will', "they'll":'they will', "i'd":'i would', "you'd":'you would', "he'd":'he would', "she'd":'she would', "we'd":'we would', "they'd":'they would', "can't":'can not', cannot:'can not', "won't":'will not', "shan't":'shall not' };
const VARS = { traveled:'travelled', traveling:'travelling', traveler:'traveller', color:'colour', favorite:'favourite', center:'centre', theater:'theatre', realize:'realise', organize:'organise', apologize:'apologise', gray:'grey', okay:'ok', mr:'mr', 'e-mail':'email', emails:'emails', coworker:'colleague', 'co-worker':'colleague' };

function normWord(raw) {
  let w = raw.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”«»"]/g, '');
  w = w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '').replace(/^'+|'+$/g, '');
  if (!w || w === "o'clock" || w === 'oclock') return [];
  if (VARS[w]) w = VARS[w];
  if (CONTR[w]) return CONTR[w].split(' ');
  if (/n't$/.test(w)) return [w.slice(0, -3), 'not'];
  const out = [];
  for (let p of w.split(/[-–]/)) {
    if (!p) continue;
    if (/^\d+$/.test(p) && +p < 100) { out.push(...numWords(+p).split(' ')); continue; }
    if (VARS[p]) p = VARS[p];
    out.push(p);
  }
  return out;
}
function tokenize(str) {
  const disp = String(str || '').replace(/([?!.,;:])(?=\S)/g, '$1 ').trim().split(/\s+/).filter(Boolean);
  const toks = [];
  disp.forEach((d, di) => normWord(d).forEach(w => toks.push({ w, di })));
  return { disp, toks, words: toks.map(t => t.w) };
}
const normText = s => tokenize(s).words.join(' ');

// (x) facultatif, [a/b] au choix
function expand(s) {
  let m = s.match(/\(([^()]*)\)/);
  if (m) return [...expand(s.replace(m[0], m[1])), ...expand(s.replace(m[0], ''))];
  m = s.match(/\[([^\[\]]*)\]/);
  if (m) return m[1].split('/').flatMap(o => expand(s.replace(m[0], o)));
  return [s.replace(/\s+/g, ' ').replace(/\s+([,.?!])/g, '$1').trim()];
}
function answersOf(en) {
  const seen = new Set(), out = [];
  for (const a of String(en).split('|').flatMap(expand)) if (!seen.has(a)) { seen.add(a); out.push(a); }
  return out;
}

// ---------- alignement ----------
function related(x, y) {
  if (x === y) return true;
  const sets = [ARTS, PREPS, BE, DOF, POSS, PRON, MODALS];
  if (sets.some(S => S.has(x) && S.has(y))) return true;
  if (s3(x) === y || s3(y) === x || pastOf(x) === y || pastOf(y) === x || ppOf(x) === y || ppOf(y) === x) return true;
  if (x + 'ing' === y || y + 'ing' === x) return true;
  const L = Math.max(x.length, y.length);
  return Math.min(x.length, y.length) >= 3 && lev(x, y) <= (L >= 6 ? 2 : 1);
}
function align(u, a) {
  const n = u.length, m = a.length;
  const D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) D[i][0] = i;
  for (let j = 0; j <= m; j++) D[0][j] = j;
  const c = (i, j) => (u[i - 1] === a[j - 1] ? 0 : related(u[i - 1], a[j - 1]) ? 0.6 : 1.05);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + c(i, j));
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && Math.abs(D[i][j] - (D[i - 1][j - 1] + c(i, j))) < 1e-9) {
      ops.push({ op: u[i - 1] === a[j - 1] ? 'eq' : 'sub', u: u[i - 1], a: a[j - 1], ui: i - 1, ai: j - 1 }); i--; j--;
    } else if (i > 0 && Math.abs(D[i][j] - (D[i - 1][j] + 1)) < 1e-9) {
      ops.push({ op: 'ins', u: u[i - 1], ui: i - 1, ai: j }); i--;
    } else {
      ops.push({ op: 'del', a: a[j - 1], ai: j - 1, ui: i }); j--;
    }
  }
  ops.reverse();
  return { cost: D[n][m], ops };
}
const sameBag = (x, y) => x.length === y.length && [...x].sort().join(' ') === [...y].sort().join(' ');
function isTypo(u, a) {
  if (u.length < 4 || a.length < 4) return false;
  if (CONFUSE.has(u + '|' + a) || CONFUSE.has(a + '|' + u)) return false;
  if (u + 's' === a || a + 's' === u || u + 'd' === a || a + 'd' === u || s3(u) === a || s3(a) === u || pastOf(u) === a || pastOf(a) === u) return false;
  if (COMP[u] === a || COMP[a] === u) return false;
  return lev(u, a) === 1;
}

// ---------- détecteurs sans référence (marchent aussi sur une phrase libre) ----------
function patterns(t) {
  const E = [];
  const add = (tag, wrong, right, why) => E.push({ tag, wrong, right, why });
  for (let i = 0; i < t.length; i++) {
    const w = t[i], n1 = t[i + 1], n2 = t[i + 2], p = t[i - 1];
    // âge avec have
    if (SUBJ.has(w) && (n1 === 'have' || n1 === 'has') && isNum(n2)) {
      let j = i + 2; while (isNum(t[j])) j++;
      if (t[j] === 'years' || t[j] === 'year') {
        const nb = t.slice(i + 2, j).join(' ');
        add('be', t.slice(i, j + 1).join(' '), `${w} ${beOf(w)} ${nb} (years old)`, "Pour l'âge, l'anglais utilise be (être), pas have : I am 30 ou I am 30 years old. Jamais « I have 30 years ».");
      }
    }
    if (BE.has(w) && n1 === 'agree') add('be', `${w} agree`, 'agree', "agree est déjà un verbe : I agree (je suis d'accord), sans am/is/are.");
    // accord sujet + be
    if (SUBJ.has(w) && BEP.has(n1) && n1 !== beOf(w) && !(w === 'you' && p && VERBS.has(p)))
      add('be', `${w} ${n1}`, `${w} ${beOf(w)}`, "be se conjugue : I am, you/we/they are, he/she/it is.");
    if (SUBJ.has(w) && (n1 === 'was' || n1 === 'were') && n1 !== ((w === 'i' || S3P.has(w)) ? 'was' : 'were'))
      add('past', `${w} ${n1}`, `${w} ${(w === 'i' || S3P.has(w)) ? 'was' : 'were'}`, "Au passé : I/he/she/it was, you/we/they were.");
    // be + verbe conjugué (I am work)
    if (SUBJ.has(w) && w !== 'it' && BEP.has(n1) && n2 && VERBS.has(n2) && !/^(open|close|like|clean|agree)$/.test(n2))
      add('ps', `${w} ${n1} ${n2}`, `${w} ${S3P.has(w) ? s3(n2) : n2}`, "Pas de be devant un verbe : I work, she lives (ou be + -ing pour une action en cours : I am working).");
    // he/she/it + base verbale
    if (S3P.has(w) && n1 && VERBS.has(n1) && n1 !== 'be' && !(p && (AFTER_BASE.has(p) || VERBS.has(p) || baseOfPast(p))))
      add(n1 === 'do' ? 'do' : 'ps', `${w} ${n1}`, `${w} ${s3(n1)}`, n1 === 'have' ? "have devient has avec he, she, it : she has." : n1 === 'do' ? "Avec he, she, it, do devient does : she does not work, does he speak…?" : "Au présent simple, avec he, she ou it, le verbe prend un -s : she works, he lives, it costs.");
    // auxiliaire + verbe en -s / au passé / + to
    if (AFTER_BASE.has(w)) {
      let j = i + 1;
      if (t[j] === 'not') j++;
      if ((DOF.has(w) || MODALS.has(w)) && SUBJ.has(t[j]) && w !== 'to') j++;
      const v = t[j], neg = t[i + 1] === 'not' ? ' not' : '';
      const b3 = v && baseOfS3(v);
      if (b3 && v !== 'does' && v !== 'is' && !(w === 'to' && !VERBS.has(b3))) {
        const mid = t.slice(i + 1, j).join(' ');
        add(DOF.has(w) ? 'do' : w === 'to' ? 'ps' : 'polite', `${w} ${mid ? mid + ' ' : ''}${v}`, `${w} ${mid ? mid + ' ' : ''}${b3}`, `Après ${w}${neg}, le verbe reste à la base verbale, sans -s : ${w} ${mid ? mid + ' ' : ''}${b3}.`);
      }
      if (w === 'did' && v) {
        const bp = baseOfPast(v);
        if (bp && bp !== v) {
          const mid = t.slice(i + 1, j).join(' ');
          add('past', `did ${mid ? mid + ' ' : ''}${v}`, `did ${mid ? mid + ' ' : ''}${bp}`, `Après did, le verbe reste à la base verbale : did porte déjà le passé (did you ${bp}, pas did you ${v}).`);
        }
      }
      if (MODALS.has(w) && v === 'to') {
        const tag = w === 'will' ? 'fut' : (w === 'must' || w === 'should') ? 'mod' : 'polite';
        add(tag, `${t.slice(i, j + 1).join(' ')}`, `${t.slice(i, j).join(' ')}`, `Après ${w}, on met directement le verbe, sans to : ${w} ${t[j + 1] || '…'}.`);
      }
    }
    // inversion à la française : How much costs the ticket?
    if (WHQ.has(w)) {
      let j = i + 1;
      if ((w === 'how' && /^(much|long|often|far)$/.test(n1)) || (w === 'what' && /^(time|day)$/.test(n1))) j++;
      const v = t[j], b = v && (baseOfS3(v) || (VERBS.has(v) ? v : null));
      if ((w !== 'what' || j > i + 1) && b && !DOF.has(v) && !BE.has(v) && !MODALS.has(v) && v !== 'have' && v !== 'has' && (ARTS.has(t[j + 1]) || POSS.has(t[j + 1]) || t[j + 1] === 'this' || t[j + 1] === 'that')) {
        let k = j + 1; while (k < t.length && k < j + 4 && !WHQ.has(t[k]) && !PREPS.has(t[k])) k++;
        const subj = t.slice(j + 1, k).join(' ');
        add('do', t.slice(i, k).join(' '), `${t.slice(i, j).join(' ')} ${v === b ? 'do' : 'does'} ${subj} ${b}`, "En anglais, on n'inverse pas le verbe et le sujet comme en français : la question passe par do/does. How much does the ticket cost? Where does your brother live?");
      }
    }
    // want / need / would like + to + verbe
    if ((/^(want|wants|need|needs)$/.test(w) || (w === 'like' && p === 'would')) && n1 && VERBS.has(n1) && !BE.has(n1))
      add('polite', `${w} ${n1}`, `${w} to ${n1}`, `Après ${w === 'like' ? 'would like' : w}, on met to devant le verbe : ${w === 'like' ? 'would like' : w} to ${n1}.`);
    // a / an
    if (w === 'a' && n1 && wantsAn(n1) && !isNum(n1)) add('art', `a ${n1}`, `an ${n1}`, "Devant un son voyelle, a devient an : an apple, an hour, an engineer.");
    if (w === 'an' && n1 && !wantsAn(n1) && /^[a-z]/.test(n1)) add('art', `an ${n1}`, `a ${n1}`, "Devant un son consonne, on écrit a : a car, a useful app, a university.");
    // métier sans article
    if (BEP.has(w) && n1 && JOBS.has(n1) && (SUBJ.has(p) || (p && !ARTS.has(p))))
      add('art', `${w} ${n1}`, `${w} ${wantsAn(n1) ? 'an' : 'a'} ${n1}`, "Pour un métier, l'anglais met toujours a/an : I am a teacher, she is an engineer.");
    // comparatifs
    if (w === 'more' && n1 && COMP[n1]) add('comp', `more ${n1}`, COMP[n1], `Avec un adjectif court, on ajoute -er au lieu de more : ${n1} → ${COMP[n1]}.`);
    if (w === 'more' && n1 && COMPV.has(n1)) add('comp', `more ${n1}`, n1, `Pas de more avec un adjectif déjà en -er : on dit ${n1}, pas more ${n1}.`);
    if (COMPV.has(w) && (n1 === 'that' || n1 === 'then')) add('comp', `${w} ${n1}`, `${w} than`, "« plus… que » se dit … than : cheaper than, bigger than.");
    // since + durée
    if (w === 'since' && isNum(n1)) {
      let j = i + 1; while (isNum(t[j])) j++;
      if (DUR.has(t[j])) add('perf', `since ${t.slice(i + 1, j + 1).join(' ')}`, `for ${t.slice(i + 1, j + 1).join(' ')}`, "Pour une durée (trois ans, deux heures), on utilise for. since s'emploie avec un point de départ : since 2020, since Monday.");
    }
    // have + prétérit irrégulier
    if ((w === 'have' || w === 'has') && n1 && PAST2BASE[n1]) {
      const b = PAST2BASE[n1];
      if (ppOf(b) !== n1) add('perf', `${w} ${n1}`, `${w} ${ppOf(b)}`, `Après have/has, on met le participe passé : ${b} → ${ppOf(b)} (have ${ppOf(b)}, pas have ${n1}).`);
    }
    // prétérit régularisé à tort
    const wr = wrongRegular(w);
    if (wr) add('past', w, pastOf(wr), `${wr} est un verbe irrégulier : ${wr} → ${pastOf(wr)} (pas ${w}).`);
    // adjectif au pluriel
    if (/s$/.test(w) && !ADJ_S_OK.has(w) && ADJ.has(w.slice(0, -1)) && !ADJ.has(w) && !VERBS.has(w.slice(0, -1)))
      add('ord', w, w.slice(0, -1), "En anglais, l'adjectif est invariable : il ne prend jamais de -s (two big rooms).");
    // indénombrables
    if ((w === 'a' || w === 'an') && n1 && UNC.has(n1))
      add('qty', `${w} ${n1}`, n1 === 'work' ? 'a job' : `some ${n1}`, n1 === 'work' ? "Un travail (un emploi) se dit a job ; work est indénombrable : I'm looking for a job." : `${n1} est indénombrable en anglais : pas de a/an. On dit some ${n1} (ou a piece of ${n1}).`);
    if (UNC_PL[w]) add('qty', w, UNC_PL[w], `${UNC_PL[w]} est indénombrable en anglais : jamais de -s.`);
    if (w === 'how' && n1 === 'many' && MUCH_N.has(n2)) add('qty', `how many ${n2}`, `how much ${n2}`, "much avec un indénombrable (time, money, luggage) ; many avec un pluriel (people, bags).");
    if ((w === 'how' && n1 === 'much' && PLC.has(n2))) add('qty', `how much ${n2}`, `how many ${n2}`, "many avec un pluriel dénombrable (people, bags, days) ; much avec un indénombrable.");
    if (w === 'much' && p !== 'how' && PLC.has(n1)) add('qty', `much ${n1}`, `many ${n1}`, "many avec un pluriel dénombrable : many people, many days.");
    // there is + pluriel
    if (w === 'there' && n1 === 'is' && ((isNum(n2) && n2 !== 'one') || PLC.has(n2) || ((n2 === 'many' || n2 === 'some') && PLC.has(t[i + 3]))))
      add('there', 'there is', 'there are', "Devant un pluriel : there are (there are two banks).");
    if (w === 'reunion' || w === 'formation') add('voc', w, w === 'reunion' ? 'meeting' : 'training', FALSE[w]);
  }
  return E;
}

// ---------- détecteurs avec la réponse attendue ----------
const count = (arr, set) => arr.filter(x => set.has(x)).length;
function chunk(aw, k, len = 3) { return aw.slice(Math.max(0, k), k + len).join(' '); }

function refDetect(u, a, ctx) {
  const E = [];
  const add = (tag, wrong, right, why) => E.push({ tag, wrong, right, why });
  const neg = a.includes('not');
  // auxiliaire do/does/did manquant
  if (count(a, DOF) > count(u, DOF)) {
    const k = a.findIndex(x => DOF.has(x)), aux = a[k];
    const past = aux === 'did';
    const why = neg
      ? `Pour une négation ${past ? 'au passé' : 'au présent'}, il faut l'auxiliaire ${aux} + not + base verbale : ${chunk(a, k - 1, 4)}.`
      : `Pour poser une question ${past ? 'au passé' : 'au présent'}, il faut l'auxiliaire ${aux} : ${chunk(a, Math.max(0, k - 2), 5)}…${aux === 'does' ? ' (does avec he/she/it, et le verbe perd son -s)' : ''}`;
    add(past ? 'past' : 'do', u.includes('no') && neg ? 'no' : '', chunk(a, k, 5), why + (u.includes('no') && neg ? ' La négation d\u2019un verbe se fait avec not, pas no.' : ''));
  }
  // do en trop avec be ou un modal
  if (count(u, DOF) > count(a, DOF) && (a.some(x => BE.has(x)) || a.some(x => MODALS.has(x))))
    add('do', u.find(x => DOF.has(x)), '', "Pas de do avec be ni avec can, will, must… : on inverse directement (Are you…? Can you…?).");
  // be manquant devant -ing
  const ka = a.findIndex((x, i) => BE.has(x) && /ing$/.test(a[i + 1] || ''));
  if (ka >= 0) {
    const ving = a[ka + 1], base = ving.replace(/ing$/, '');
    if (u.includes(ving) && count(u, BE) < count(a, BE)) add('cont', ving, `${a[ka]} ${ving}`, "Le présent en -ing se construit toujours avec be : I am working, she is waiting.");
    else if (!u.includes(ving) && u.some(x => x.startsWith(base.slice(0, 3)) && !/ing$/.test(x)))
      add('cont', u.find(x => x.startsWith(base.slice(0, 3))), `${a[ka]} ${ving}`, "Pour une action en cours (maintenant, en ce moment), on utilise be + -ing : What are you doing? It is raining.");
  }
  // il y a
  if (a.includes('there') && !u.includes('there') && (u.includes('has') || u.includes('have')))
    add('there', u.includes('has') ? 'it has' : 'have', `there ${a[a.indexOf('there') + 1]}`, "« Il y a » se dit there is (singulier) / there are (pluriel). it has veut dire « il possède ».");
  // present perfect attendu
  const kh = a.findIndex((x, i) => (x === 'have' || x === 'has') && a.slice(i + 1, i + 3).some(y => y !== 'got' && (PAST2BASE[y] && ppOf(PAST2BASE[y]) === y) || /ed$/.test(y) || ['been', 'gone', 'done', 'seen', 'taken', 'flown', 'eaten', 'written', 'known', 'spoken'].includes(y)));
  if (kh >= 0 && !u.includes('have') && !u.includes('has')) {
    const why = a.includes('since') || a.includes('for')
      ? "Action commencée dans le passé qui continue aujourd'hui (depuis…) → present perfect : I have worked here for three years. Le présent seul est un calque du français."
      : a.includes('just') ? "« venir de + infinitif » se dit have just + participe passé : We have just finished."
      : "Pour une expérience (déjà, jamais), on utilise have + participe passé : I have been to New York, I have never flown.";
    add('perf', '', chunk(a, kh, 3), why);
  }
  // futur attendu
  const fut = a.includes('will') || a.join(' ').includes('going to');
  if (fut && !u.includes('will') && !u.join(' ').includes('going to'))
    add('fut', '', a.includes('will') ? chunk(a, a.indexOf('will'), 2) : 'going to', "Pour parler du futur : will + verbe (ou be going to + verbe). Le présent simple ne suffit pas : I will call you tomorrow.");
  // politesse
  if (u.includes('want') && !a.includes('want') && (a.includes('would') || a.includes('could') || a.includes('can')))
    add('polite', 'want', 'would like', "I want sonne brusque. Pour demander poliment : I would like (I'd like) = je voudrais.");
  // their / there
  if (a.includes('their') && u.includes('there') && !a.includes('there'))
    add('poss', 'there', 'their', "their = leur (possession) ; there = là. Leur bureau = their office.");
  // faux amis
  for (const w of u) if (FALSE[w] && !a.includes(w)) add('voc', w, '', FALSE[w]);
  return E;
}

// ---------- détecteurs mot à mot ----------
function opWhy(o, u, a, tag) {
  const { op } = o;
  if (op === 'sub') {
    const x = o.u, y = o.a, prev = a[o.ai - 1];
    if (FALSE[x]) return { tag: 'voc', why: FALSE[x] };
    if (DOF.has(x) && DOF.has(y)) return { tag: 'do', why: y === 'did' ? 'Au passé, on utilise did avec tous les sujets.' : 'does avec he/she/it (ou un nom singulier), do avec I/you/we/they.' };
    if (VERBS.has(x) && s3(x) === y) return { tag: 'ps', why: `3e personne du singulier (he, she, it ou un nom singulier) : le verbe prend -s au présent → ${y}.` };
    if (VERBS.has(y) && s3(y) === x) return { tag: AFTER_BASE.has(prev) ? 'do' : 'ps', why: AFTER_BASE.has(prev) ? `Après ${prev}, le verbe reste à la base verbale, sans -s : ${prev} ${y}.` : `Pas de -s ici : le -s ne s'ajoute qu'avec he, she, it (I/you/we/they ${y}).` };
    if (VERBS.has(x) && pastOf(x) === y) return { tag: 'past', why: `Action passée et terminée → prétérit : ${x} → ${y}${IRR[x] ? ' (verbe irrégulier)' : ''}.` };
    const wr = wrongRegular(x);
    if (wr && pastOf(wr) === y) return { tag: 'past', why: `${wr} est irrégulier : ${wr} → ${y} (pas ${x}).` };
    if (VERBS.has(y) && (pastOf(y) === x || baseOfPast(x) === y)) return { tag: 'past', why: prev === 'did' ? `Après did, le verbe reste à la base verbale : did … ${y}.` : AFTER_BASE.has(prev) ? `Après ${prev}, base verbale : ${y}.` : `Ici on attend la base verbale ${y}, pas le passé ${x}.` };
    if (PAST2BASE[x] && ppOf(PAST2BASE[x]) === y) return { tag: 'perf', why: `Après have/has, on met le participe passé : ${PAST2BASE[x]} → ${y}.` };
    if (/ing$/.test(x) && x.replace(/ing$/, '') === y) return { tag: 'cont', why: `Ici, pas de -ing : ${prev && AFTER_BASE.has(prev) ? `après ${prev}, base verbale` : 'on attend la forme simple'} (${y}).` };
    if (/ing$/.test(y) && y.replace(/ing$/, '') === x) return { tag: 'cont', why: `Action en cours → be + -ing : ${prev || ''} ${y}.` };
    if (BE.has(x) && BE.has(y)) return { tag: (x === 'was' || x === 'were' || y === 'was' || y === 'were') && !(BEP.has(x) && BEP.has(y)) ? 'past' : 'be', why: (y === 'was' || y === 'were') ? 'Au passé : I/he/she/it was, you/we/they were.' : "be se conjugue : I am, you/we/they are, he/she/it is. there is + singulier, there are + pluriel." };
    if ((x === 'a' || x === 'an') && (y === 'a' || y === 'an')) return { tag: 'art', why: y === 'an' ? 'an devant un son voyelle (an apple, an hour).' : 'a devant un son consonne (a car, a useful app).' };
    if (ARTS.has(x) && ARTS.has(y)) return { tag: 'art', why: y === 'the' ? 'On parle de quelque chose de précis, déjà connu ou unique → the.' : "Première mention, ou une chose parmi d'autres → a/an." };
    if (PREPS.has(x) && PREPS.has(y)) return { tag: 'prep', why: PREP_WHY[y] || `On dit « ${chunk(a, o.ai - 1, 3)} ».` };
    if (x === 'there' && y === 'their') return { tag: 'poss', why: 'their = leur (possession) ; there = là.' };
    if (POSS.has(x) && POSS.has(y)) return { tag: 'poss', why: y === 'his' || y === 'her' ? "Le possessif dépend du possesseur : his = à lui, her = à elle (Anna and her brother, Paul and his wife)." : `Le bon possessif ici est ${y}.` };
    if (PRON.has(x) && PRON.has(y)) return { tag: 'poss', why: y === 'it' ? 'Pour un objet, un lieu ou un animal : it (pas he ou she).' : `Le bon pronom ici est ${y}.` };
    if ((x === 'much' || x === 'many') && (y === 'much' || y === 'many')) return { tag: 'qty', why: 'many + pluriel (many people) ; much + indénombrable (much time).' };
    if ((x === 'some' || x === 'any') && (y === 'some' || y === 'any')) return { tag: 'qty', why: y === 'any' ? 'any dans les questions et les négations.' : 'some dans les phrases affirmatives.' };
    if (x === 'want' && y === 'would') return { tag: 'polite', why: 'Pour demander poliment : I would like (je voudrais) plutôt que I want.' };
    if (COMP[x] === y) return { tag: 'comp', why: `Comparatif d'un adjectif court : ${x} → ${y}.` };
    if ((x === 'that' || x === 'then') && y === 'than') return { tag: 'comp', why: '« que » dans une comparaison se dit than : cheaper than.' };
    if (x === 'you' && y === 'your') return { tag: 'poss', why: 'your = ton, ta, tes, votre ; you = tu, vous.' };
    if (WHQ.has(y) || y === 'which') return { tag: 'wh', why: y === 'what' ? 'Quelle heure, quel nom… : What time…? What is your name?' : y === 'how' ? 'How much (prix), How many (nombre), How long (durée).' : `Le mot interrogatif ici est ${y}.` };
    if (MODALS.has(x) && MODALS.has(y)) return { tag: y === 'will' ? 'fut' : y === 'should' || y === 'must' ? 'mod' : 'polite', why: `Le sens demande ${y} ici.` };
    if (Math.min(x.length, y.length) >= 3 && lev(x, y) <= 2) return { tag, generic: true, why: `Orthographe : « ${y} » (et non « ${x} »).` };
    return { tag, generic: true, why: `On attend « ${y} » ici, pas « ${x} ».` };
  }
  if (op === 'del') {
    const y = o.a, next = a[o.ai + 1], prev = a[o.ai - 1];
    if (y === 'a' || y === 'an') return { tag: 'art', why: JOBS.has(next) ? 'Pour un métier, a/an est obligatoire : I am a nurse.' : 'Il manque l’article : un nom singulier dénombrable a besoin de a/an.' };
    if (y === 'the') return { tag: 'art', why: 'Il manque the : on parle de quelque chose de précis (the train, the station).' };
    if (BE.has(y)) return /ing$/.test(next || '') ? { tag: 'cont', why: 'Le présent en -ing a besoin de be : I am working.' } : { tag: 'be', why: `Il manque le verbe be (${y}) : en anglais, il faut toujours un verbe.` };
    if ((y === 'it' || y === 'there') && o.ai <= 1) return { tag: y === 'there' ? 'there' : 'be', why: y === 'it' ? 'Le sujet est obligatoire en anglais : it is cold, it is late (le « il » impersonnel = it).' : 'il y a = there is / there are.' };
    if (SUBJ.has(y)) return { tag, why: `Il manque le sujet ${y} : il est toujours obligatoire en anglais.` };
    if (y === 'to') return { tag, why: prev === 'go' || prev === 'went' || prev === 'going' ? 'Aller à un endroit : go to + lieu.' : `Il faut to ici : ${chunk(a, o.ai - 1, 3)}.` };
    if (y === 'for' && (prev === 'waiting' || prev === 'wait')) return { tag: 'prep', why: 'Attendre quelque chose = wait for something.' };
    if (y === 'not') return { tag, why: 'Il manque not pour la négation.' };
    if (y === 'will') return { tag: 'fut', why: 'Futur : will + verbe.' };
    if (PREPS.has(y)) return { tag: 'prep', why: (PREP_WHY[y] || '') + ` Il manque « ${y} ».` };
    if (y === 'some' || y === 'any') return { tag: 'qty', why: `Il manque « ${y} ».` };
    if (FREQ.has(y) || y === 'very' || y === 'much') return { tag, generic: true, why: `Il manque « ${y} ».` };
    return { tag, generic: true, why: `Il manque le mot « ${y} ».` };
  }
  // ins
  const x = o.u, nx = u[o.ui + 1];
  if (x === 'the') return { tag: 'art', why: "Pas de the pour parler de quelque chose en général (I like coffee), ni devant work, home, bed, last year (go to work)." };
  if (x === 'a' || x === 'an') return { tag: 'art', why: 'Pas de a/an ici : pluriel, indénombrable ou expression sans article.' };
  if (DOF.has(x)) return { tag: 'do', why: 'Pas de do ici : avec be, can, will… ou quand le verbe est déjà conjugué, on n’ajoute pas do.' };
  if (BE.has(x)) return { tag: 'be', why: VERBS.has(nx) ? `Pas de be devant un verbe conjugué : on dit « … ${nx} », sans ${x}.` : `Le verbe « ${x} » est en trop.` };
  if (x === 'to') return { tag, why: '« to » est en trop ici.' };
  if (x === 'of') return { tag, why: '« of » est en trop : pas de « de » ici en anglais (much time, a lot of time).' };
  if (x === 'more') return { tag: 'comp', why: 'more est en trop : un adjectif court prend -er (bigger, cheaper).' };
  return { tag, generic: true, why: `Le mot « ${x} » est en trop.` };
}

function orderErr(u, a) {
  // adjectif après le nom
  for (let i = 0; i < a.length - 1; i++) {
    if (ADJ.has(a[i])) {
      const k = u.indexOf(a[i]);
      if (k > 0 && u[k - 1] === a[i + 1]) return { tag: 'ord', wrong: `${a[i + 1]} ${a[i]}`, right: `${a[i]} ${a[i + 1]}`, why: "En anglais, l'adjectif se place avant le nom : a big city, a black cat." };
    }
  }
  const f = a.find(x => FREQ.has(x));
  if (f && u.indexOf(f) !== a.indexOf(f)) return { tag: 'ord', wrong: f, right: chunk(a, a.indexOf(f) - 1, 3), why: 'Les adverbes de fréquence (always, usually, never…) se placent avant le verbe, mais après be : I usually take the bus, I am always late.' };
  if (a.join(' ').includes('very much') && u.join(' ') !== a.join(' ')) return { tag: 'ord', wrong: 'very much', right: chunk(a, a.indexOf('very') - 1, 3), why: 'very much se place à la fin, après le complément : I like tea very much.' };
  const aux = new Set([...BEP, ...DOF, ...MODALS, 'have', 'has']);
  const qa = aux.has(a[0]) ? 0 : (aux.has(a[1]) ? 1 : aux.has(a[2]) ? 2 : -1);
  if (isQ(a) && qa >= 0 && (SUBJ.has(a[qa + 1]) || a[qa + 1] === 'there') && u.indexOf(a[qa + 1]) < u.indexOf(a[qa]))
    return { tag: a[qa + 1] === 'there' ? 'there' : 'wh', wrong: `${a[qa + 1]} ${a[qa]}`, right: `${a[qa]} ${a[qa + 1]}`, why: a[qa + 1] === 'there' ? "Question avec « il y a » : on inverse → Is there…? Are there…?" : "Dans une question, l'auxiliaire (is, are, do, can…) se place avant le sujet : Are you ready? Where do you live?" };
  return { tag: 'ord', wrong: '', right: '', why: 'Les bons mots, mais pas dans le bon ordre. En anglais : sujet + verbe + complément, et l’adjectif avant le nom.' };
}

const QSTART = new Set([...BEP, ...DOF, ...MODALS, ...WHQ, 'have', 'has', 'who', 'which']);
const isQ = a => QSTART.has(a[0]) && !(a[0] === 'how' && a[1] === 'about');
function moveWhy(w, a, ai) {
  const ctx = chunk(a, Math.max(0, ai - 2), 5);
  if (ADJ.has(w)) return { tag: 'ord', wrong: w, right: ctx, why: `L'adjectif se place avant le nom : ${ctx}.` };
  if (FREQ.has(w)) return { tag: 'ord', wrong: w, right: ctx, why: `${w} se place avant le verbe (mais après be) : ${ctx}.` };
  if (w === 'very' || w === 'much') return { tag: 'ord', wrong: 'very much', right: ctx, why: 'very much se place à la fin, après le complément : I like tea very much.' };
  if (isQ(a) && (SUBJ.has(w) || BEP.has(w) || DOF.has(w) || MODALS.has(w))) return { tag: 'wh', wrong: w, right: ctx, why: `Dans une question, l'auxiliaire passe devant le sujet : ${ctx}.` };
  return { tag: 'ord', wrong: w, right: ctx, why: `« ${w} » n'est pas à la bonne place : ${ctx}.` };
}

function diagnose(u, a, ops, tag) {
  const errs = [];
  const add = e => { if (!errs.some(x => x.why === e.why && x.right === e.right)) errs.push(e); };
  if (sameBag(u, a)) { add(orderErr(u, a)); return errs; }
  patterns(u).forEach(add);
  refDetect(u, a).forEach(add);
  const covered = new Set(errs.flatMap(e => `${e.wrong} ${e.right}`.split(/[\s()]+/).filter(Boolean)));
  const bad = ops.filter(o => o.op !== 'eq');
  const done = new Set();
  const us = u.join(' '), as = a.join(' ');
  if (as.includes('very much') && us.includes('very much') && u.indexOf('very') !== a.indexOf('very')) {
    add({ tag: 'ord', wrong: 'very much', right: chunk(a, a.indexOf('very') - 2, 4), why: 'very much se place à la fin, après le complément : I like tea very much.' });
    bad.filter(o => o.op === 'ins' || o.op === 'del').forEach(o => { if (a.includes(o.u || o.a)) done.add(o); });
  }
  // mots déplacés (supprimés à un endroit, ajoutés ailleurs)
  for (const d of bad.filter(o => o.op === 'del')) {
    const i = bad.find(o => o.op === 'ins' && o.u === d.a && !done.has(o));
    if (i) { done.add(i); done.add(d); if (!covered.has(d.a)) add(moveWhy(d.a, a, d.ai)); }
  }
  // inversions de deux mots voisins
  for (let k = 0; k < bad.length - 1; k++) {
    const x = bad[k], y = bad[k + 1];
    if (x.op === 'sub' && y.op === 'sub' && y.ui === x.ui + 1 && x.u === y.a && y.u === x.a) {
      done.add(x); done.add(y);
      add(Object.assign(orderErr([x.u, y.u], [x.a, y.a]), { wrong: `${x.u} ${y.u}`, right: `${x.a} ${y.a}` }));
    }
  }
  for (const o of bad) {
    if (done.has(o)) continue;
    if ((o.u && covered.has(o.u)) || (o.a && covered.has(o.a))) continue;
    const r = opWhy(o, u, a, tag);
    add({ tag: r.tag || tag, wrong: o.u || '', right: o.a || '', why: r.why, generic: !!r.generic });
  }
  const gen = errs.filter(e => e.generic);
  if (gen.length && errs.length - gen.length >= 2) gen.forEach(g => errs.splice(errs.indexOf(g), 1));
  else if (gen.length > 2) {
    const keep = errs.filter(e => !e.generic);
    errs.length = 0; keep.forEach(e => errs.push(e));
    errs.push({ tag, wrong: '', right: '', generic: true, why: 'Plusieurs mots s\u2019éloignent de la phrase attendue : compare les deux versions mot à mot, puis relis le point clé.' });
  }
  if (!errs.length) add({ tag, wrong: '', right: '', generic: true, why: 'La phrase attendue est un peu différente : compare les deux versions.' });
  return errs.slice(0, 4);
}

// ---------- vérification d'une réponse ----------
function check(answers, user, opts = {}) {
  const U = tokenize(user);
  const res = { ok: false, typo: false, errors: [], minor: [], user, U };
  if (!U.words.length) { res.empty = true; res.best = answers[0]; res.A = tokenize(answers[0]); res.ops = []; return res; }
  let best = null;
  for (const ans of answers) {
    const A = tokenize(ans), al = align(U.words, A.words);
    if (!best || al.cost < best.al.cost) best = { ans, A, al };
    if (al.cost === 0) break;
  }
  res.best = best.ans; res.A = best.A; res.ops = best.al.ops; res.cost = best.al.cost;
  const bad = best.al.ops.filter(o => o.op !== 'eq');
  if (!bad.length) res.ok = true;
  else if (bad.every(o => o.op === 'sub' && isTypo(o.u, o.a))) {
    res.ok = true; res.typo = true;
    res.minor = bad.map(o => `Petite faute de frappe : « ${o.u} » s'écrit « ${o.a} ».`);
  } else res.errors = diagnose(U.words, best.A.words, best.al.ops, opts.tag || null);
  if (/(^|[\s,.!?])i(?=[\s',.!?]|$)/.test(user)) res.minor.push('Le pronom I (je) s’écrit toujours avec une majuscule.');
  return res;
}

// Phrase libre sans IA : modèles proches + détecteurs + mots attendus
function checkFree(item, user) {
  const ans = answersOf(item.en);
  const r = check(ans, user, { tag: item.t });
  if (r.ok || r.empty) return Object.assign(r, { mode: 'model' });
  const words = r.U.words;
  const near = r.cost <= Math.max(2, Math.ceil(r.A.words.length * 0.3));
  const errs = patterns(words);
  for (const e of near ? r.errors.filter(e => !e.generic) : []) if (!errs.some(x => x.why === e.why)) errs.push(e);
  const txt = ' ' + words.join(' ') + ' ';
  const missing = (item.keys || []).filter(k => !new RegExp(k.includes('\\') ? k : `\\b(${k})\\b`, 'i').test(txt));
  return Object.assign(r, { mode: 'free', ok: !errs.length && !missing.length, errors: errs.slice(0, 4), missing, ops: [] });
}

// ---------- étiquettes à remettre en ordre ----------
const FW = W('the a an it this there we you he she they my our their can could do does did where what how is are am yesterday look have i would will when who which');
function tilesFor(item, rnd = Math.random) {
  const first = answersOf(item.en)[0];
  const words = first.split(/\s+/).map(w => w.replace(/^[^\w']+|[^\w']+$/g, '')).filter(Boolean);
  if (words.length && words[0] !== 'I' && FW.has(words[0].toLowerCase())) words[0] = words[0].toLowerCase();
  const all = words.concat((item.d || '').split(' ').filter(Boolean));
  let t;
  for (let n = 0; n < 6; n++) {
    t = all.map((w, i) => ({ w, i, r: rnd() })).sort((x, y) => x.r - y.r);
    if (t.map(x => x.w).join(' ') !== all.join(' ')) break;
  }
  return t.map(x => x.w);
}

// ---------- dates locales ----------
function day(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function addDays(s, n) { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d + n)); }

// ---------- progression ----------
const INTERVAL = [0, 1, 2, 4, 8, 16];
function blank() {
  return { v: 1, level: null, placement: null, xp: 0, streak: 0, best: 0, lastDay: null, days: {}, sd: {}, goal: 40, theme: 'all', rate: 0.9, accent: 'us', engine: 'auto', heard: {}, lang: 'fr+ar',
    tags: {}, items: {}, hist: [], mistakes: [], sessions: 0, updated: 0 };
}
function tagStat(S, t) { return S.tags[t] || (S.tags[t] = { s: 0.5, n: 0, ko: 0 }); }
function record(S, item, ok, errTags, today = day()) {
  const st = S.items[item.id] || (S.items[item.id] = { box: 0, due: today, n: 0, ok: 0, ko: 0, last: 0 });
  st.n++; ok ? st.ok++ : st.ko++; st.last = Date.now();
  st.box = ok ? Math.min(st.box + 1, 5) : 1;
  st.due = addDays(today, INTERVAL[st.box]);
  const ts = tagStat(S, item.t);
  ts.n++; ts.s = ts.s * 0.7 + (ok ? 0.3 : 0); if (!ok) ts.ko++;
  for (const t of new Set(errTags || [])) if (t && t !== item.t && t !== 'voc') { const o = tagStat(S, t); o.s = o.s * 0.85; o.n++; o.ko++; }
  S.hist.push({ t: Date.now(), id: item.id, l: item.l, ok });
  if (S.hist.length > 150) S.hist.splice(0, S.hist.length - 150);
  const g = ok ? 10 : 2;
  S.xp += g; S.days[today] = (S.days[today] || 0) + g;
  return g;
}
function addMistake(S, item, user, right, errs) {
  S.mistakes.unshift({ t: Date.now(), id: item.id, user: String(user).slice(0, 200), right, why: (errs[0] && errs[0].why) || item.n || '', tag: (errs[0] && errs[0].tag) || item.t });
  if (S.mistakes.length > 40) S.mistakes.length = 40;
}
function touchStreak(S, today = day()) {
  S.sd = S.sd || {}; S.sd[today] = 1;
  if (S.lastDay === today) return false;
  S.streak = S.lastDay === addDays(today, -1) ? S.streak + 1 : 1;
  S.best = Math.max(S.best, S.streak); S.lastDay = today;
  return true;
}
function streakNow(S, today = day()) { return S.lastDay === today || S.lastDay === addDays(today, -1) ? S.streak : 0; }

function weakTags(S, TAGS, level, k = 3) {
  return Object.keys(TAGS).filter(t => TAGS[t].l <= level + 1 && S.tags[t] && S.tags[t].n >= 1 && S.tags[t].s < 0.62)
    .sort((x, y) => S.tags[x].s - S.tags[y].s).slice(0, k);
}
function levelProgress(S, ITEMS) {
  const L = S.level || 0;
  const at = ITEMS.filter(i => i.l === L);
  const seen = at.filter(i => S.items[i.id]).length / Math.max(1, at.length);
  const rec = S.hist.filter(h => h.l === L).slice(-30);
  const acc = rec.length ? rec.filter(h => h.ok).length / rec.length : 0;
  return { seen, acc, n: rec.length, value: Math.min(1, seen * 0.5 + (rec.length >= 10 ? acc : acc * rec.length / 10) * 0.5),
    ready: L < 3 && seen >= 0.6 && rec.length >= 15 && acc >= 0.8 };
}

// Composition d'une leçon adaptée
function buildSession(S, D, opts = {}) {
  const today = opts.today || day(), rnd = opts.rnd || Math.random;
  const L = S.level || 0, n = opts.n || 10;
  const prog = levelProgress(S, D.ITEMS);
  const maxL = Math.min(3, L + (prog.seen > 0.75 ? 1 : 0));
  const okTheme = it => S.theme === 'all' || !S.theme || it.th === S.theme || opts.mode === 'tag';
  const pool = D.ITEMS.filter(it => it.l <= (opts.mode === 'tag' ? Math.min(3, L + 1) : maxL) && okTheme(it) && (opts.audio || it.k !== 'listen'));
  const out = [], used = new Set();
  const st = it => S.items[it.id];
  const take = (it, why) => { if (it && !used.has(it.id) && out.length < n) { used.add(it.id); out.push({ id: it.id, why }); } };
  const fresh = arr => arr.map(it => ({ it, r: (st(it) ? st(it).last / 1e13 + 0.5 : 0) + rnd() * 0.3 })).sort((x, y) => x.r - y.r).map(x => x.it);

  if (opts.mode === 'tag') {
    const tagPool = pool.filter(it => it.t === opts.tag && it.k !== 'free');
    fresh(tagPool).sort((x, y) => x.l - y.l).slice(0, n - 1).forEach(it => take(it, 'focus'));
    take(fresh(pool.filter(it => it.t === opts.tag && it.k === 'free'))[0], 'focus');
    fresh(pool.filter(it => it.t === opts.tag)).forEach(it => take(it, 'focus'));
  } else if (opts.mode === 'review') {
    // uniquement les phrases dont la révision est due (répétition espacée), les plus fragiles d'abord
    D.ITEMS.filter(it => st(it) && st(it).box < 5 && st(it).due <= today && (opts.audio || it.k !== 'listen'))
      .sort((x, y) => st(x).box - st(y).box || (st(x).due < st(y).due ? -1 : 1)).forEach(it => take(it, 'review'));
  } else if (opts.mode === 'mistakes') {
    const ids = [...new Set(S.mistakes.map(m => m.id))];
    ids.map(id => D.ITEMS.find(i => i.id === id)).filter(Boolean).forEach(it => take(it, 'review'));
  } else {
    // 1. révisions dues (répétition espacée)
    pool.filter(it => st(it) && st(it).box < 5 && st(it).due <= today)
      .sort((x, y) => st(x).box - st(y).box || (st(x).due < st(y).due ? -1 : 1)).slice(0, 3).forEach(it => take(it, 'review'));
    // 2. points faibles
    for (const t of weakTags(S, D.TAGS, L, 2)) fresh(pool.filter(it => it.t === t && it.k !== 'free' && !used.has(it.id))).slice(0, 2).forEach(it => take(it, 'weak'));
    // 3. nouveautés : niveau actuel d'abord
    const unseen = pool.filter(it => !st(it) && it.k !== 'free');
    for (const lv of [L, L - 1, L - 2, L - 3, L + 1]) fresh(unseen.filter(it => it.l === lv)).forEach(it => { if (out.length < n - 1) take(it, 'new'); });
    // 4. compléter avec ce qui n'a pas été vu depuis longtemps
    fresh(pool.filter(it => it.k !== 'free')).forEach(it => { if (out.length < n - 1) take(it, 'review'); });
    // 5. une situation libre pour finir
    const fr = pool.filter(it => it.k === 'free');
    take(fresh(fr.filter(it => !st(it)))[0] || fresh(fr)[0], 'free');
  }
  const rank = { build: 0, gap: 1, fix: 2, tr: 2, listen: 3, free: 9 };
  return out.map(x => ({ x, r: (rank[D.ITEMS.find(i => i.id === x.id).k] || 2) + rnd() * 1.6 })).sort((p, q) => p.r - q.r).map(p => p.x);
}
// Un exercice de rattrapage sur le même point
function similar(S, D, item, exclude, audio) {
  const c = D.ITEMS.filter(it => it.t === item.t && !exclude.has(it.id) && it.k !== 'free' && it.l <= Math.max(item.l, S.level || 0) && (audio || it.k !== 'listen'));
  const easy = it => (it.k === 'build' || it.k === 'gap' ? 1 : 0);
  c.sort((x, y) => ((S.items[x.id] || {}).n || 0) - ((S.items[y.id] || {}).n || 0) || easy(y) - easy(x));
  return c[0] || null;
}
// Niveau d'après le mini-test : blocs de 3 questions par niveau
function placementLevel(results) {
  let lvl = 0;
  for (let b = 0; b < 4; b++) {
    const r = results.filter(x => x.l === b);
    if (r.length < 3 || r.filter(x => x.ok).length < 2) break;
    lvl = b + 1;
  }
  return Math.min(lvl, 3);
}

const Engine = { tokenize, normText, expand, answersOf, align, check, checkFree, patterns, diagnose, tilesFor, day, addDays, blank,
  record, addMistake, touchStreak, streakNow, weakTags, levelProgress, buildSession, similar, placementLevel, tagStat, lev, s3, pastOf };
if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
