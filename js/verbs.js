/* Verbes et conjugaison.
   Chaque verbe : base | prétérit | participe passé | français | arabe | prononciation en lettres françaises
   (base, prétérit, participe) | prononciation en lettres arabes (base, prétérit, participe).
   Les tableaux de conjugaison sont calculés par conjugate() à partir des trois formes.
   Prononciations et traductions arabes : aides approximatives, non relues par un locuteur arabophone. */
(function (root) {
'use strict';
const RAW = `
be|was / were|been|être|كان / يكون|bi, oueuz / oueur, binn|بي، وَز / وِر، بِن
have|had|had|avoir|يملك|hav, had, had|هاڤ، هاد، هاد
do|did|done|faire|يفعل|dou, did, deunn|دو، دِد، دَن
go|went|gone|aller|يذهب|gô, ouènnt, gonn|ڨو، وَنت، ڨون
come|came|come|venir|يأتي|keum, kèïm, keum|كَم، كَيم، كَم
get|got|gotten|obtenir, recevoir|يحصل على|guètt, gott, GO-teunn|ڨَت، ڨات، ڨاتَن
make|made|made|faire, fabriquer|يصنع|mèïk, mèïd, mèïd|مَيك، مَيد، مَيد
take|took|taken|prendre|يأخذ|tèïk, touk, TÈÏ-keunn|تَيك، تُك، تَيكَن
give|gave|given|donner|يعطي|guiv, guèïv, GUI-veunn|ڨِڤ، ڨَيڤ، ڨِڤَن
see|saw|seen|voir|يرى|sî, sô, sîn|سي، سو، سين
know|knew|known|savoir, connaître|يعرف|nô, nou, nôn|نو، نو، نون
think|thought|thought|penser|يفكر|sinnk, sôt, sôt|ثِنك، ثوت، ثوت
say|said|said|dire|يقول|sèï, sèd, sèd|سَي، سَد، سَد
tell|told|told|dire à, raconter|يخبر|tèl, tôld, tôld|تَل، تولد، تولد
speak|spoke|spoken|parler|يتكلم|spîk, spôk, SPÔ-keunn|سپيك، سپوك، سپوكَن
write|wrote|written|écrire|يكتب|raït, rôt, RI-teunn|رايت، روت، رِتَن
read|read|read|lire|يقرأ|rîd, rèd, rèd|ريد، رَد، رَد
eat|ate|eaten|manger|يأكل|ît, èït, Î-teunn|إيت، أَيت، إيتَن
drink|drank|drunk|boire|يشرب|drinnk, drannk, dreunnk|درِنك، درانك، درَنك
buy|bought|bought|acheter|يشتري|baï, bôt, bôt|باي، بوت، بوت
pay|paid|paid|payer|يدفع|pèï, pèïd, pèïd|پَي، پَيد، پَيد
send|sent|sent|envoyer|يرسل|sènd, sènnt, sènnt|سَند، سَنت، سَنت
find|found|found|trouver|يجد|faïnd, faound, faound|فايند، فاوند، فاوند
leave|left|left|partir, quitter|يغادر|lîv, lèft, lèft|ليڤ، لَفت، لَفت
meet|met|met|rencontrer|يلتقي|mît, mèt, mèt|ميت، مَت، مَت
understand|understood|understood|comprendre|يفهم|eunn-deur-STAND, eunn-deur-STOUD, eunn-deur-STOUD|أَندَرستاند، أَندَرستُد، أَندَرستُد
begin|began|begun|commencer|يبدأ|bi-GUINN, bi-GANN, bi-GEUNN|بِڨِن، بِڨان، بِڨَن
run|ran|run|courir ; exécuter (un programme)|يجري ؛ يشغّل|reunn, rann, reunn|رَن، ران، رَن
build|built|built|construire ; compiler|يبني|bild, bilt, bilt|بِلد، بِلت، بِلت
break|broke|broken|casser|يكسر|brèïk, brôk, BRÔ-keunn|برَيك، بروك، بروكَن
work|worked|worked|travailler ; fonctionner|يعمل|oueurk, oueurkt, oueurkt|وِرك، وِركت، وِركت
want|wanted|wanted|vouloir|يريد|ouannt, OUANN-tid, OUANN-tid|وانت، وانتِد، وانتِد
need|needed|needed|avoir besoin de|يحتاج|nîd, NÎ-did, NÎ-did|نيد، نيدِد، نيدِد
like|liked|liked|aimer|يحب|laïk, laïkt, laïkt|لايك، لايكت، لايكت
live|lived|lived|habiter, vivre|يسكن، يعيش|liv, livd, livd|لِڤ، لِڤد، لِڤد
use|used|used|utiliser|يستعمل|youz, youzd, youzd|يوز، يوزد، يوزد
try|tried|tried|essayer|يحاول|traï, traïd, traïd|تراي، ترايد، ترايد
ask|asked|asked|demander|يسأل، يطلب|ask, askt, askt|آسك، آسكت، آسكت
call|called|called|appeler|يتصل، ينادي|kôl, kôld, kôld|كول، كولد، كولد
start|started|started|commencer, démarrer|يبدأ|start, STAR-tid, STAR-tid|ستارت، ستارتِد، ستارتِد
finish|finished|finished|finir|ينهي|FI-nich, FI-nicht, FI-nicht|فِنِش، فِنِشت، فِنِشت
wait|waited|waited|attendre|ينتظر|ouèït, OUÈÏ-tid, OUÈÏ-tid|وَيت، وَيتِد، وَيتِد
help|helped|helped|aider|يساعد|hèlp, hèlpt, hèlpt|هَلپ، هَلپت، هَلپت
listen|listened|listened|écouter (listen to)|يستمع|LI-seunn, LI-seunnd, LI-seunnd|لِسَن، لِسَند، لِسَند
look|looked|looked|regarder (look at) ; chercher (look for)|ينظر|louk, loukt, loukt|لُك، لُكت، لُكت
fix|fixed|fixed|réparer, corriger|يصلح|fiks, fikst, fikst|فِكس، فِكست، فِكست
check|checked|checked|vérifier|يتحقق|tchèk, tchèkt, tchèkt|تشَك، تشَكت، تشَكت
test|tested|tested|tester|يختبر|tèst, TÈSS-tid, TÈSS-tid|تَست، تَستِد، تَستِد
deploy|deployed|deployed|déployer|ينشر|di-PLOÏ, di-PLOÏD, di-PLOÏD|دِپلوي، دِپلويد، دِپلويد
update|updated|updated|mettre à jour|يحدّث|eup-DÈÏT, eup-DÈÏ-tid, eup-DÈÏ-tid|أَپدَيت، أَپدَيتِد، أَپدَيتِد
`;
const VERBS = RAW.trim().split('\n').map(l => {
  const [base, past, pp, fr, ar, pf, pa] = l.split('|');
  return { base, past, pp, fr, ar, pf: pf.split(', '), pa: pa.split('، '), irregular: !(past === pp && /ed$/.test(past)) };
});
const DOUBLE = new Set(['run', 'get', 'begin', 'stop', 'sit', 'swim', 'put', 'cut', 'forget', 'plan', 'shop', 'travel']);
function ing(v) {
  if (v === 'be') return 'being';
  if (/ie$/.test(v)) return v.slice(0, -2) + 'ying';
  if (/[^aeiou]e$/.test(v) || /ue$/.test(v)) return v.slice(0, -1) + 'ing';
  if (DOUBLE.has(v)) return v + v.slice(-1) + 'ing';
  return v + 'ing';
}
function s3(v) {
  if (v === 'have') return 'has';
  if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  return v + 's';
}
const SUBJ = ['I', 'you', 'he / she / it', 'we', 'they'];
const BE = ['am', 'are', 'is', 'are', 'are'], WAS = ['was', 'were', 'was', 'were', 'were'], HAVE = ['have', 'have', 'has', 'have', 'have'];
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);

// Temps : nom, équivalent français, quand l'utiliser, mots repères.
const TENSES = [
  { id: 'ps', name: 'Present simple', fr: 'présent (habitude, fait général)', use: "Habitudes, faits généraux, horaires. Mots repères : always, usually, every day, never." },
  { id: 'pc', name: 'Present continuous', fr: 'présent « en train de »', use: "Action en cours maintenant, ou autour de maintenant ; aussi un projet déjà organisé. Mots repères : now, at the moment, currently." },
  { id: 'past', name: 'Past simple', fr: 'passé composé / passé simple (action terminée)', use: "Action terminée à un moment précis du passé. Mots repères : yesterday, last week, in 2019, two days ago." },
  { id: 'pastc', name: 'Past continuous', fr: 'imparfait (action en cours dans le passé)', use: "Action en cours à un moment du passé, souvent interrompue par une autre : I was working when you called." },
  { id: 'perf', name: 'Present perfect', fr: 'passé composé (lien avec le présent)', use: "Expérience de vie, action qui dure encore, résultat visible maintenant. Jamais avec une date précise. Mots repères : ever, never, already, just, since, for." },
  { id: 'perfc', name: 'Present perfect continuous', fr: '« ça fait … que » + action qui continue', use: "Action commencée dans le passé et encore en cours, quand on insiste sur la durée : I have been working for two hours." },
  { id: 'will', name: 'Future (will)', fr: 'futur simple', use: "Décision prise sur le moment, promesse, prévision. I'll call you tomorrow." },
  { id: 'going', name: 'Future (be going to)', fr: 'futur proche (aller + infinitif)', use: "Intention déjà décidée, ou chose qu'on voit arriver : Look at the clouds, it's going to rain." },
  { id: 'used', name: 'Used to', fr: "imparfait d'habitude (avant, mais plus maintenant)", use: "Habitude ou état du passé qui n'existe plus : I used to live in Paris." },
  { id: 'would', name: 'Conditional (would)', fr: 'conditionnel', use: "Hypothèse, demande polie : I would like…, I would go if I had time." }
];

function conjugate(v, tense) {
  const b = v.base, isBe = b === 'be', I = ing(b);
  const past = v.past, pp = v.pp;
  const aff = [], neg = [], q = [];
  for (let i = 0; i < 5; i++) {
    const s = SUBJ[i], S = i === 0 ? 'I' : s, he = i === 2;
    let a, n, qq;
    switch (tense) {
      case 'ps':
        if (isBe) { a = `${BE[i]}`; n = `${BE[i]} not`; qq = `${cap1(BE[i])} ${S}?`; }
        else { a = he ? s3(b) : b; n = `${he ? "doesn't" : "don't"} ${b}`; qq = `${he ? 'Does' : 'Do'} ${S} ${b}?`; }
        break;
      case 'pc': a = `${BE[i]} ${I}`; n = `${BE[i]} not ${I}`; qq = `${cap1(BE[i])} ${S} ${I}?`; break;
      case 'past':
        if (isBe) { a = WAS[i]; n = `${WAS[i]} not`; qq = `${cap1(WAS[i])} ${S}?`; }
        else { a = past; n = `didn't ${b}`; qq = `Did ${S} ${b}?`; }
        break;
      case 'pastc': a = `${WAS[i]} ${I}`; n = `${WAS[i]} not ${I}`; qq = `${cap1(WAS[i])} ${S} ${I}?`; break;
      case 'perf': a = `${HAVE[i]} ${pp}`; n = `${HAVE[i]} not ${pp}`; qq = `${cap1(HAVE[i])} ${S} ${pp}?`; break;
      case 'perfc': a = `${HAVE[i]} been ${I}`; n = `${HAVE[i]} not been ${I}`; qq = `${cap1(HAVE[i])} ${S} been ${I}?`; break;
      case 'will': a = `will ${b}`; n = `won't ${b}`; qq = `Will ${S} ${b}?`; break;
      case 'going': a = `${BE[i]} going to ${b}`; n = `${BE[i]} not going to ${b}`; qq = `${cap1(BE[i])} ${S} going to ${b}?`; break;
      case 'used': a = `used to ${b}`; n = `didn't use to ${b}`; qq = `Did ${S} use to ${b}?`; break;
      case 'would': a = `would ${b}`; n = `wouldn't ${b}`; qq = `Would ${S} ${b}?`; break;
      default: return null;
    }
    aff.push(`${S} ${a}`); neg.push(`${S} ${n}`); q.push(qq);
  }
  return { aff, neg, q };
}
const API = { VERBS, TENSES, conjugate, ing, s3, SUBJ };
if (typeof module === 'object' && module.exports) module.exports = API; else root.Verbs = API;
})(typeof self !== 'undefined' ? self : this);
