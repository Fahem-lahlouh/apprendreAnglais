/* Pack V4 : cartes illustrées (contenu, garde-fous de publication, recherche, volume), 100 verbes (formes contrôlées),
   lien avec le dictionnaire, import contrôlé des listes candidates, anciens profils. */
'use strict';
const fs = require('fs'), path = require('path');
const PX = require('../js/pictures.js'), VB = require('../js/verbs.js'), D = require('../js/dict.js'), CD = require('../js/cards.js'), Pron = require('../js/pron.js');
const IMP = require('../tools/import-check.js');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log(' ✗ ' + n); } };
const AR = /[؀-ۿ]/;

// ---------- les 16 cartes
ok(PX.CARDS.length === 16, '16 cartes publiées (obtenu : ' + PX.CARDS.length + ')');
ok(new Set(PX.CARDS.map(c => c.id)).size === PX.CARDS.length, 'identifiants uniques');
const ids = new Set();
for (const c of PX.CARDS) {
  const err = PX.validate(c, ids); ids.add(c.id);
  ok(!err, `${c.id} : carte valide (${err})`);
  const f = path.join(ROOT, c.img);
  ok(fs.existsSync(f) && fs.statSync(f).size > 2000, `${c.id} : image présente`);
  const b = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(16);
  ok(b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP', `${c.id} : vrai fichier WebP`);
  ok(fs.existsSync(f) && fs.statSync(f).size < 120000, `${c.id} : image légère (< 120 Ko)`);
  ok(c.fr && AR.test(c.ar) && !AR.test(c.fr), `${c.id} : français et arabe`);
  ok(c.alt.fr.includes(c.fr) && !/\d/.test(c.alt.fr) && c.alt.ar.includes(c.ar), `${c.id} : le texte alternatif donne le sens (${c.alt.fr})`);
  ok(c.ex.length >= 2, `${c.id} : deux exemples`);
  ok(new RegExp('\\b(' + c.en + '|' + c.lemma + ')', 'i').test(c.ex[0].en), `${c.id} : le premier exemple contient le mot (${c.ex[0].en})`);
  for (const e of c.ex) {
    ok(e.en && e.fr && AR.test(e.ar), `${c.id} : exemple traduit en français et en arabe`);
    for (const w of D.tokens(e.en).map(t => t.w)) {
      const r = D.lookup(w, e.en);
      ok(r.known, `${c.id} : « ${w} » connu du dictionnaire`);
    }
  }
  const pr = Pron.pronounce(c.en);
  ok(pr && pr.fr && AR.test(pr.ar), `${c.id} : prononciation écrite en lettres françaises et arabes`);
  ok(PX.THEMES[c.theme], `${c.id} : thème connu`);
  ok(/^(A0|A1|A2|B1)$/.test(c.level), `${c.id} : niveau`);
  ok(c.status === 'relu', `${c.id} : statut « relu », pas « validé par un natif »`);
}
ok(PX.get('watch').fr === 'montre' && /montre/.test(PX.get('watch').alt.fr), 'watch : la carte est la montre, pas le verbe regarder');

// ---------- garde-fous : rien d'incomplet ne peut être publié (T20)
const good = PX.get('apple'), clone = o => JSON.parse(JSON.stringify(o));
const bad = (mut, n) => { const c = clone(good); c.id = 'zz' + n.replace(/\W/g, ''); mut(c); ok(typeof PX.validate(c, new Set()) === 'string', 'refusé : ' + n); };
bad(c => { c.fr = ''; }, 'traduction française vide');
bad(c => { c.ar = ''; }, 'traduction arabe vide');
bad(c => { c.ar = 'a_completer'; }, 'traduction arabe non remplie');
bad(c => { c.level = 'a_determiner'; }, 'niveau non décidé');
bad(c => { c.level = 'C9'; }, 'niveau inventé');
bad(c => { c.img = ''; }, 'image absente');
bad(c => { c.img = 'a_creer'; }, 'image à créer');
bad(c => { c.alt.fr = 'image 1'; }, 'texte alternatif vide de sens');
bad(c => { c.ex = []; }, 'aucun exemple');
bad(c => { c.ex[0].ar = ''; }, 'exemple sans arabe');
bad(c => { c.ex.forEach(e => { e.en = 'I like tea.'; }); }, 'exemple sans le mot');
bad(c => { c.status = 'brouillon'; }, 'brouillon');
bad(c => { c.theme = 'licornes'; }, 'thème inconnu');
ok(typeof PX.validate(clone(good), new Set(['apple'])) === 'string', 'refusé : identifiant en double');
ok(!PX.shown(Object.assign(clone(good), { status: 'brouillon' })) && PX.shown(good), 'un brouillon n’est jamais affiché');

// ---------- recherche et filtres
const S = (o) => PX.search(PX.CARDS, o).map(c => c.id);
ok(S({ q: 'apple' }).join() === 'apple', 'recherche anglais');
ok(S({ q: 'pomme' }).join() === 'apple', 'recherche français');
ok(S({ q: 'velo' }).includes('bicycle'), 'recherche sans accent (velo)');
ok(S({ q: 'قطار' }).join() === 'train', 'recherche arabe');
ok(S({ q: 'تفاحة' }).join() === 'apple', 'recherche arabe (2)');
ok(S({ q: 'zzzz' }).length === 0, 'recherche sans résultat');
for (const t of ['home', 'transport', 'it', 'food', 'clothing', 'travel', 'daily']) {
  const r = PX.search(PX.CARDS, { theme: t });
  ok(r.length > 0 && r.every(c => c.theme === t), `thème ${t} : seulement ce thème (${r.length})`);
}
ok(S({ theme: 'it' }).sort().join() === 'headphones,laptop', 'thème informatique : laptop et headphones');
ok(S({}).length === 16, 'sans filtre : tout');

// ---------- volume : 500, 2 000 et 10 000 cartes de synthèse (T17)
for (const n of [500, 2000, 10000]) {
  const big = [];
  for (let i = 0; i < n; i++) { const b = PX.CARDS[i % 16]; big.push(Object.assign({}, b, { id: b.id + i, en: b.en + i, fr: b.fr + ' ' + i })); }
  const t0 = process.hrtime.bigint();
  const r1 = PX.search(big, { q: 'pomme 49' }), r2 = PX.search(big, { theme: 'it' }), r3 = PX.search(big, { q: 'قطار' });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  ok(r1.length > 0 && r2.length === big.filter(c => c.theme === 'it').length && r2.length >= n / 16, `${n} cartes : résultats`);
  ok(r3.every(c => c.fr.startsWith('train')), `${n} cartes : recherche arabe exacte`);
  ok(ms < (n > 5000 ? 400 : 150), `${n} cartes : trois recherches en ${ms.toFixed(1)} ms`);
}

// ---------- dictionnaire : la carte suit le sens (T13, T25)
ok(D.lookup('watch', 'My watch is broken.').pic === 'watch', 'watch (nom) → carte illustrée de la montre');
ok(!D.lookup('watch', 'I watch a film.').pic && D.lookup('watch', 'I watch a film.').pos === 'v', 'watch (verbe) → pas la photo de la montre');
ok(D.lookup('book', 'I read a book.').pic === 'book', 'book (nom) → carte du livre');
ok(!D.lookup('book', 'I want to book a room.').pic, 'book (verbe réserver) → pas la photo du livre');
ok(D.lookup('keys', 'Where are my keys?').pic === 'keys', 'keys → carte des clés');
ok(D.lookup('apples', 'I eat two apples.').pic === 'apple', 'apples → carte de la pomme');
ok(D.lookup('train', 'The train is late.').pic === 'train', 'train (nom) → carte du train');

for (const k in D.BASE) { const seen = new Set(); for (const x of D.BASE[k]) { ok(!seen.has(x.pos + x.fr), `glossaire ${k} : pas de sens en double`); seen.add(x.pos + x.fr); } }

// ---------- verbes : 100 publiés, formes contrôlées
ok(VB.VERBS.length === 100, '100 verbes publiés (obtenu : ' + VB.VERBS.length + ')');
ok(new Set(VB.VERBS.map(v => v.base)).size === VB.VERBS.length, 'aucun verbe en double');
const V = b => VB.VERBS.find(v => v.base === b);
const FORMS = { bring: 'brought brought', choose: 'chose chosen', drive: 'drove driven', fall: 'fell fallen', feel: 'felt felt', forget: 'forgot forgotten', keep: 'kept kept', lose: 'lost lost',
  show: 'showed shown', spend: 'spent spent', teach: 'taught taught', wear: 'wore worn', win: 'won won', catch: 'caught caught', cut: 'cut cut', hold: 'held held', ride: 'rode ridden',
  grow: 'grew grown', throw: 'threw thrown', stand: 'stood stood', go: 'went gone', read: 'read read', stop: 'stopped stopped', plan: 'planned planned', study: 'studied studied',
  copy: 'copied copied', travel: 'traveled traveled', cancel: 'canceled canceled', agree: 'agreed agreed', decide: 'decided decided', open: 'opened opened', visit: 'visited visited', stay: 'stayed stayed', enjoy: 'enjoyed enjoyed' };
for (const b in FORMS) ok(V(b) && V(b).past + ' ' + V(b).pp === FORMS[b], `${b} : ${FORMS[b]} (obtenu : ${V(b) && V(b).past + ' ' + V(b).pp})`);
ok(/^was/.test(V('be').past) && V('be').pp === 'been', 'be : was / were, been');
ok(/got/.test(V('get').past) && /got/.test(V('get').pp), 'get : got, got / gotten');
for (const b of ['bring', 'choose', 'drive', 'cut', 'show', 'win', 'read', 'go', 'be']) ok(V(b).irregular, b + ' : irrégulier');
for (const b of ['open', 'stop', 'plan', 'study', 'copy', 'travel', 'agree', 'add', 'visit']) ok(!V(b).irregular, b + ' : régulier');
const ING = { lie: 'lying', die: 'dying', tie: 'tying', stop: 'stopping', plan: 'planning', win: 'winning', cut: 'cutting', forget: 'forgetting', run: 'running', sit: 'sitting', put: 'putting', begin: 'beginning',
  drive: 'driving', ride: 'riding', choose: 'choosing', lose: 'losing', close: 'closing', move: 'moving', save: 'saving', share: 'sharing', decide: 'deciding', arrive: 'arriving', change: 'changing',
  agree: 'agreeing', see: 'seeing', be: 'being', travel: 'traveling', cancel: 'canceling', open: 'opening', answer: 'answering', visit: 'visiting', remember: 'remembering', study: 'studying', copy: 'copying',
  stay: 'staying', enjoy: 'enjoying', play: 'playing', fall: 'falling', feel: 'feeling', keep: 'keeping', teach: 'teaching', wear: 'wearing', show: 'showing', grow: 'growing', throw: 'throwing',
  walk: 'walking', cook: 'cooking', clean: 'cleaning', turn: 'turning', return: 'returning', search: 'searching', click: 'clicking', add: 'adding', download: 'downloading', explain: 'explaining',
  bring: 'bringing', catch: 'catching', hold: 'holding', spend: 'spending', stand: 'standing', go: 'going', read: 'reading', make: 'making', write: 'writing' };
for (const b in ING) ok(VB.ing(b) === ING[b], `${b} → ${ING[b]} (obtenu : ${VB.ing(b)})`);
const S3 = { study: 'studies', copy: 'copies', stay: 'stays', enjoy: 'enjoys', catch: 'catches', teach: 'teaches', search: 'searches', go: 'goes', have: 'has', drive: 'drives', lose: 'loses', choose: 'chooses', cut: 'cuts', agree: 'agrees', fall: 'falls' };
for (const b in S3) ok(VB.s3(b) === S3[b], `${b} → ${S3[b]} (obtenu : ${VB.s3(b)})`);
for (const v of VB.VERBS) {
  ok(v.fr && AR.test(v.ar), `${v.base} : traduction française et arabe`);
  ok(v.pf.length === 3 && v.pa.length === 3 && v.pa.every(x => AR.test(x)), `${v.base} : trois prononciations écrites, dans les deux alphabets`);
  ok(/^[a-z]+$/.test(v.base) && /^[a-z]+( \/ [a-z]+)?$/.test(v.past) && /^[a-z]+( \/ [a-z]+)?$/.test(v.pp), `${v.base} : formes bien écrites`);
  for (const t of VB.TENSES) { const c = VB.conjugate(v, t.id); ok(c && c.aff.length === 5 && c.neg.length === 5 && c.q.length === 5 && !/undefined/.test(c.aff.join() + c.neg.join() + c.q.join()), `${v.base} ${t.id} : conjugaison complète`); }
  ok(D.lookup(v.base, 'I want to ' + v.base + '.').known, `${v.base} : connu du dictionnaire`);
  for (const f of [VB.ing(v.base), VB.s3(v.base)]) ok(D.analyse(f).some(a => a.lemma === v.base), `${f} → ${v.base}`);
}
const cj = (b, t) => VB.conjugate(V(b), t);
ok(cj('drive', 'past').aff[2] === 'he / she / it drove' && cj('drive', 'perf').aff[2] === 'he / she / it has driven' && cj('drive', 'past').neg[0] === "I didn't drive", 'drive : drove au prétérit, driven au parfait, didn’t drive');
ok(cj('stop', 'pc').aff[0] === 'I am stopping' && cj('study', 'ps').aff[2] === 'he / she / it studies', 'I am stopping ; he studies');
ok(D.analyse('travelling').some(a => a.lemma === 'travel') && D.analyse('traveling').some(a => a.lemma === 'travel'), 'traveling (US) et travelling (UK) reconnus');
ok(D.analyse('cancelled').some(a => a.lemma === 'cancel') && D.analyse('canceled').some(a => a.lemma === 'cancel'), 'canceled (US) et cancelled (UK) reconnus');

// Les 50 verbes d’avant la V4 : même place, mêmes formes, mêmes traductions (rien d’écrasé).
const OLD50 = `be|was / were|been|être|كان / يكون
have|had|had|avoir|يملك
do|did|done|faire|يفعل
go|went|gone|aller|يذهب
come|came|come|venir|يأتي
get|got|gotten|obtenir, recevoir|يحصل على
make|made|made|faire, fabriquer|يصنع
take|took|taken|prendre|يأخذ
give|gave|given|donner|يعطي
see|saw|seen|voir|يرى
know|knew|known|savoir, connaître|يعرف
think|thought|thought|penser|يفكر
say|said|said|dire|يقول
tell|told|told|dire à, raconter|يخبر
speak|spoke|spoken|parler|يتكلم
write|wrote|written|écrire|يكتب
read|read|read|lire|يقرأ
eat|ate|eaten|manger|يأكل
drink|drank|drunk|boire|يشرب
buy|bought|bought|acheter|يشتري
pay|paid|paid|payer|يدفع
send|sent|sent|envoyer|يرسل
find|found|found|trouver|يجد
leave|left|left|partir, quitter|يغادر
meet|met|met|rencontrer|يلتقي
understand|understood|understood|comprendre|يفهم
begin|began|begun|commencer|يبدأ
run|ran|run|courir ; exécuter (un programme)|يجري ؛ يشغّل
build|built|built|construire ; compiler|يبني
break|broke|broken|casser|يكسر
work|worked|worked|travailler ; fonctionner|يعمل
want|wanted|wanted|vouloir|يريد
need|needed|needed|avoir besoin de|يحتاج
like|liked|liked|aimer|يحب
live|lived|lived|habiter, vivre|يسكن، يعيش
use|used|used|utiliser|يستعمل
try|tried|tried|essayer|يحاول
ask|asked|asked|demander|يسأل، يطلب
call|called|called|appeler|يتصل، ينادي
start|started|started|commencer, démarrer|يبدأ
finish|finished|finished|finir|ينهي
wait|waited|waited|attendre|ينتظر
help|helped|helped|aider|يساعد
listen|listened|listened|écouter (listen to)|يستمع
look|looked|looked|regarder (look at) ; chercher (look for)|ينظر
fix|fixed|fixed|réparer, corriger|يصلح
check|checked|checked|vérifier|يتحقق
test|tested|tested|tester|يختبر
deploy|deployed|deployed|déployer|ينشر
update|updated|updated|mettre à jour|يحدّث`.split('\n');
ok(OLD50.length === 50, 'liste témoin : 50 verbes');
OLD50.forEach((l, i) => { const v = VB.VERBS[i]; ok([v.base, v.past, v.pp, v.fr, v.ar].join('|') === l, 'verbe d’origine inchangé : ' + l.split('|')[0]); });

// ---------- import contrôlé (T10) : rien n'est écrasé, les collisions sont signalées
const R = IMP.report();
ok(R.verbs.total === 204 && R.words.total === 174, 'les deux listes du pack sont lues en entier (204 verbes, 174 mots)');
ok(R.verbs.published.length + R.verbs.differs.length === 50, '50 verbes du fichier sont déjà publiés et signalés comme collisions');
ok(R.verbs.ready.length === 0 && R.verbs.incomplete.length === 154, '154 verbes candidates incomplets : aucun n’est publié');
ok(R.verbs.incomplete.every(x => !V(x.lemma)), 'aucune ligne incomplète n’est entrée dans l’application');
ok(R.words.incomplete.length === 174 && R.words.incomplete.every(x => x.missing.includes('image') && x.missing.includes('level')), 'les 174 mots candidats restent hors de l’application (ni image ni niveau)');
ok(R.words.incomplete.every(x => !PX.CARDS.some(c => c.en === x.word)), 'aucun mot candidat affiché en carte');
const before = JSON.stringify(VB.VERBS);
const sim = IMP.checkVerbs(IMP.parseCSV('lemma,french,arabic,past,past_participle,pron_fr,pron_ar\ngo,aller,يذهب,goed,goed,x,y\ngo,aller,يذهب,went,gone,x,y\nlie,mentir,يكذب,lied,lied,laï,لاي\n,vide,x,x,x,x,x\nsing,chanter,يغني,a_reviser,a_reviser,a_completer,a_completer\n'));
ok(sim.differs.length === 1 && sim.differs[0].lemma === 'go' && /goed ≠ went/.test(sim.differs[0].diff.join()), 'collision avec écart : « go / goed » signalé, fiche publiée gardée');
ok(sim.duplicates.length === 1 && sim.invalid.length === 1 && sim.incomplete.length === 1 && sim.ready.length === 1 && sim.ready[0].lemma === 'lie', 'doublon, ligne vide, ligne incomplète et ligne complète classés');
ok(JSON.stringify(VB.VERBS) === before && V('go').past === 'went', 'le contrôle ne modifie aucun verbe publié');
ok(IMP.parseCSV('a,b\n"x, y","il dit ""oui"""\n')[0].a === 'x, y' && IMP.parseCSV('a,b\n"x, y","il dit ""oui"""\n')[0].b === 'il dit "oui"', 'lecture CSV : guillemets et virgules');

// ---------- anciens profils : favoris, statuts et révisions gardés ; les cartes illustrées s'ajoutent à côté (T23)
const old = { v: 2, cards: {}, xp: 120 };
CD.toggleFav(old, 'verb:go'); CD.setStatus(old, 'verb:go', 'known'); CD.record(old, 'verb:go', true, 'p'); CD.toggleFav(old, 'lex:bug.defect'); CD.setStatus(old, 'word:server', 'hard');
const snap = JSON.stringify(old.cards);
CD.migrate(old);
ok(JSON.stringify(old.cards) === snap && old.xp === 120, 'profil existant : cartes, favoris et points inchangés');
const v1 = CD.migrate({ v: 1, fav: { 'v:drink': true }, vst: { go: 'known' }, rev: {}, xp: 40 });
ok(CD.isFav(v1, 'verb:drink') && CD.status(v1, 'verb:go') === 'known' && v1.xp === 40, 'très ancien profil : favoris et verbes appris repris');
CD.toggleFav(old, 'pic:apple'); CD.setStatus(old, 'pic:apple', 'known');
ok(CD.isFav(old, 'pic:apple') && CD.status(old, 'pic:apple') === 'known' && CD.isFav(old, 'verb:go') && CD.status(old, 'verb:go') === 'known' && CD.status(old, 'word:server') === 'hard', 'nouvelle carte ajoutée sans toucher aux anciennes');
CD.toggleFav(old, 'pic:apple');
ok(!CD.isFav(old, 'pic:apple') && CD.status(old, 'pic:apple') === 'known', 'appris reste indépendant du favori');
CD.toggleFav(old, 'pic:apple'); ok(CD.favs(old).filter(x => x === 'pic:apple').length === 1 && CD.favs(old).filter(x => x === 'verb:go').length === 1, 'pas de doublon de favori');

console.log(`${pass} réussis, ${fail} échoués (images, verbes, import)`);
process.exit(fail ? 1 : 0);
