/* Dictionnaire contextuel : formes → mot de base, rôle dans la phrase, sens ambigus, passages, couverture du contenu. */
'use strict';
const D = require('../js/dict.js');
const { collect } = require('../tools/audio-texts.js');
const A = require('../js/audio.js'), LX = require('../js/lexicon.js'), VB = require('../js/verbs.js');
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log(' ✗ ' + n); } };
const L = (w, s, i) => D.lookup(w, s, i);

// formes fléchies → lemme (exemples du cahier des charges)
for (const [w, lemma, tag] of [['worked', 'work', 'pastpp'], ['working', 'work', 'ing'], ['drank', 'drink', 'past'], ['drunk', 'drink', 'pp'], ['went', 'go', 'past'], ['was', 'be', 'past'], ['called', 'call', 'pastpp'],
  ['children', 'child', 'pl'], ['studies', 'study', 's3'], ['stopped', 'stop', 'pastpp'], ['making', 'make', 'ing'], ['bigger', 'big', 'comp'], ['nearest', 'near', 'sup']]) {
  const r = L(w); ok(r.known && r.lemma === lemma, `${w} → ${lemma} (obtenu : ${r.lemma})`); ok(D.analyse(w).some(a => a.lemma === lemma && a.tag === tag), `${w} : étiquette ${tag}`);
}
ok(D.analyse('better').map(a => a.lemma).sort().join() === 'good,well', 'better → good et well');
ok(L('worked').posName === 'Verbe' && /travailler/.test(L('worked').senses[0].fr) && L('worked').senses[0].ar, 'worked : nature, français, arabe');
ok(L('working').pron && L('working').pron.fr && L('working').pron.ar, 'working : prononciation écrite');

// le mot dans sa phrase
const S1 = 'I was working on a bug when my colleague called me.';
ok(L('was', S1, 1).role.id === 'pastcont' && L('was', S1, 1).role.text === 'was working', 'was dans « I was working » : past continuous');
ok(L('working', S1, 2).form === 'ing' && L('working', S1, 2).role.id === 'pastcont', 'working : -ing du past continuous');
ok(L('called', S1, 9).role.id === 'past', 'called : past simple');
ok(L('drunk', 'I have drunk tea.').role.id === 'presperf', 'have drunk : present perfect');
ok(L('got', 'I have got a black cat.').role.id === 'havegot', 'have got : possession, pas un passé');
ok(L('to', 'I want to book a room.').pos === 'part' && L('to', 'I go to London.').pos === 'prep', 'to : particule de l’infinitif ou préposition');
ok(L('work', 'I go to work.').pos === 'n' && L('work', 'I work in Paris.').pos === 'v' && L('work', 'I can work.').pos === 'v', 'work : nom ou verbe selon la phrase');
ok(L('book', 'I read a book.').pos === 'n' && L('book', 'I want to book a room.').pos === 'v', 'book : livre ou réserver');
ok(L('left', 'He left at nine.').lemma === 'leave' && L('left', 'Turn left.').lemma === 'left', 'left : parti ou gauche');
ok(L('like', 'It is like a game.').pos === 'prep' && L('like', 'I like tea.').pos === 'v', 'like : comme ou aimer');

// ambiguïté : on montre les possibilités au lieu de trancher
const bank = L('bank', 'She works in a bank.');
ok(bank.ambiguous && !bank.sure && bank.senses.length >= 2, 'bank : plusieurs sens, aucune certitude');
const read = L('read', 'I read it.');
ok(!read.sure && read.readings && read.readings.length === 2, 'read : deux lectures signalées');
ok(L('work').sure === false || L('work').others.length + L('work').senses.length > 1, 'work sans phrase : nom et verbe proposés');
ok(!L('zorglub').known && L('zorglub').senses.length === 0, 'mot inconnu : aucune traduction inventée');
ok(L('bigs').wrong && L('buyed').wrong, 'formes fautives des exercices : signalées comme erreurs');
ok(L("don't", "I don't know.").lemma === 'do not' && L("I'm").known, 'formes contractées');

// identifiants de cartes : on réutilise les fiches existantes
ok(L('working', S1, 2).card === 'verb:work' && L('colleague', S1, 8).card === 'word:colleague', 'cartes : verbe existant, sinon word:lemme');
const lexWord = LX.ENTRIES.find(e => !/\s/.test(e.w) && e.senses.length === 1);
ok(L(lexWord.w, lexWord.senses[0].ex[0]).card === 'lex:' + lexWord.senses[0].id, 'un mot du vocabulaire garde sa fiche de vocabulaire');

// passages
const x = D.explain('was working');
ok(x.count === 2 && x.list.length === 1 && x.list[0].id === 'pastcont' && x.pron.fr && !x.tr, 'passage « was working » : construction et prononciation, pas de traduction inventée');
ok(D.explain('  was   working ').id === x.id && D.explain('Was working!').id === x.id, 'même passage → même identifiant (pas de doublon)');
ok(D.explain('I was working.').id !== x.id, 'passages différents → identifiants différents');
const ex0 = LX.ENTRIES[0].senses[0].ex;
ok(D.translate(ex0[0]) && D.translate(ex0[0]).fr === ex0[1], 'phrase d’exemple connue : traduction de l’appli');
D.addPair('Hello there.', 'Bonjour.', 'مرحبًا'); ok(D.translate('hello there').ar === 'مرحبًا', 'addPair / translate insensibles à la casse et à la ponctuation');
const loc = D.locate('Hello. ' + S1 + ' OK?', 7 + S1.indexOf('working') + 2);
ok(loc && loc.word === 'working' && loc.index === 2 && loc.sentence === S1, 'locate : mot, rang et phrase à partir d’une position');
ok(D.locate('Hello. Bye.', 6) === null, 'locate : rien dans un blanc');
ok(D.sentenceAt('One. Two three. Four.', 7) === 'Two three.', 'sentenceAt');
const C = id => s => D.constructions(s).list.some(c => c.id === id);
ok(C('prescont')('She is working from home today.') && C('going')('We are going to visit Edinburgh.') && !C('prescont')('We are going to visit Edinburgh.'), 'present continuous / be going to');
ok(C('doq')('Do you like tea?') && C('modal')('Can I pay by card?') && C('will')('I will call you.') && C('usedto')('I used to work here.') && C('haveto')('I have to leave.') && C('thereis')('There is a problem.') && C('pastperf')('I had finished.'), 'autres constructions');
ok(!C('past')('Turn left.') && !C('prescont')('Good morning.') && !C('passive')('I am tired.'), 'pas de fausse construction');

// couverture : chaque mot affiché par l'appli est connu du dictionnaire
const miss = new Set();
for (const t of collect()) for (const w of A.wordsOf(t.text)) if (!L(w).known) miss.add(w);
ok(miss.size === 0, 'mots du contenu inconnus du dictionnaire : ' + [...miss].slice(0, 12).join(', '));
for (const v of VB.VERBS) for (const f of [v.past, v.pp]) for (const w of f.split(' / ')) ok(D.analyse(w).some(a => a.lemma === v.base), `${w} → ${v.base}`);
for (const k in D.BASE) for (const s of D.BASE[k]) ok(s.fr && s.ar && D.POS[s.pos], `glossaire ${k} : français, arabe et nature`);

console.log(`${pass} réussis, ${fail} échoués (dict)`);
process.exit(fail ? 1 : 0);
