// Tests du moteur de correction : node tests/engine.test.js
const assert = require('assert');
const E = require('../js/engine.js');
const D = require('../js/data.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; } catch (e) { fail++; console.log('✗', name, '\n  ', e.message); }
}
const byId = id => D.ITEMS.find(i => i.id === id) || D.TEST.find(i => i.id === id);
function answersFor(it) {
  if (it.k === 'gap') return E.answersOf(it.en).map(f => it.s.replace('___', f));
  return E.answersOf(it.en);
}
function run(id, user) {
  const it = byId(id);
  const full = it.k === 'gap' ? it.s.replace('___', user) : user;
  return E.check(answersFor(it), full, { tag: it.t });
}
const tags = r => r.errors.map(e => e.tag);

// 1. Toutes les réponses attendues sont acceptées, et aucun détecteur ne s'y déclenche
for (const it of [...D.ITEMS, ...D.TEST]) {
  if (it.k === 'mcq') continue;
  for (const a of answersFor(it)) {
    t(`accepte ${it.id}: ${a}`, () => assert.ok(E.check(answersFor(it), a).ok));
    t(`aucun faux positif ${it.id}: ${a}`, () => assert.deepStrictEqual(E.patterns(E.tokenize(a).words).map(e => e.why), []));
  }
  if (it.k === 'build') t(`étiquettes ${it.id}`, () => {
    const tiles = E.tilesFor(it);
    const sol = E.answersOf(it.en)[0].split(/\s+/).length;
    assert.ok(tiles.length >= sol);
  });
  if (it.k === 'gap') t(`options ${it.id}`, () => assert.ok(it.o.split('/').some(o => E.answersOf(it.en).includes(o))));
  t(`tag connu ${it.id}`, () => assert.ok(D.TAGS[it.t], it.t));
}
t('ids uniques', () => assert.strictEqual(new Set(D.ITEMS.map(i => i.id)).size, D.ITEMS.length));

// 2. Formes équivalentes
t('contraction I\'m', () => assert.ok(run('b1', "I'm on holiday.").ok));
t("I'd like", () => assert.ok(run('c1', "I'd like a coffee please").ok));
t('chiffres = lettres', () => assert.ok(run('b3', 'I am thirty').ok));
t("o'clock facultatif", () => assert.ok(run('r1', "I have a meeting at 10 o'clock.").ok));
t("don't = do not", () => assert.ok(run('d2', "I don't speak German").ok));
t('faute de frappe tolérée', () => { const r = run('b1', 'I am on holliday'); assert.ok(r.ok && r.typo); });
t('then/than pas une simple faute de frappe', () => assert.ok(!run('m5', 'The train is faster then the bus.').ok));
t('i minuscule signalé', () => assert.ok(run('b1', 'i am on holiday').minor.length));

// 3. Fautes typiques et explications
const cases = [
  ['b3', 'I have 30 years.', 'be'],
  ['b4', 'He are my boss.', 'be'],
  ['p2', 'work', 'ps'],
  ['p1', 'He live in London.', 'ps'],
  ['p4', 'My sister watch TV every evening.', 'ps'],
  ['d5', "He doesn't likes fish.", 'do'],
  ['d3', "She don't work on Fridays.", 'do'],
  ['d2', 'I not speak German.', 'do'],
  ['h6', 'How much costs the ticket?', 'do'],
  ['s4', 'Did you went to the beach?', 'past'],
  ['s6', 'She buyed a ticket.', 'past'],
  ['s3', 'We visit the museum yesterday.', 'past'],
  ['a1', 'I am nurse.', 'art'],
  ['a2', 'a', 'art'],
  ['a3', 'I like the coffee.', 'art'],
  ['w1', 'It is a city big.', 'ord'],
  ['w3', 'I like very much tea.', 'ord'],
  ['w4', 'We have two rooms bigs.', 'ord'],
  ['b5', 'You are ready?', 'wh'],
  ['t4', 'It has a meeting room on the first floor.', 'there'],
  ['t2', 'is', 'there'],
  ['n2', 'She working from home today.', 'cont'],
  ['n1', 'rains', 'cont'],
  ['e3', 'I work here since three years.', 'perf'],
  ['m2', 'London is more big than Paris.', 'comp'],
  ['c3', 'Can I to have the bill, please?', 'polite'],
  ['x2', 'You must to show your passport.', 'mod'],
  ['f3', 'I will to send the file tonight.', 'fut'],
  ['f1', 'I call you tomorrow.', 'fut'],
  ['q3', 'I need an information.', 'qty'],
  ['q1', 'much', 'qty'],
  ['r2', 'in', 'prep'],
  ['r4', 'I am in the airport.', 'prep'],
  ['o2', 'his', 'poss'],
  ['o5', 'There office is on the second floor.', 'poss'],
  ['o4', 'The hotel is nice. He is near the beach.', 'poss'],
  ['c1', 'I want a coffee, please.', 'polite'],
  ['n7', 'Actually, I am looking for a job.', 'voc'],
  ['n7', 'Currently I am looking for a work.', 'qty'],
  ['c6', 'I want speak to Mrs Smith.', 'polite'],
  ['t3', 'There is a restaurant near here?', 'there']
];
for (const [id, user, tag] of cases) t(`${id} « ${user} » → ${tag}`, () => {
  const r = run(id, user);
  assert.ok(!r.ok, 'devrait être faux');
  assert.ok(tags(r).includes(tag), `tags obtenus : ${tags(r).join(', ')} | ${r.errors.map(e => e.why).join(' / ')}`);
  assert.ok(r.errors.every(e => e.why && e.why.length > 10));
});

// 4. Phrases libres sans IA
t('libre correcte', () => assert.ok(E.checkFree(byId('h8'), 'Hello, where is the museum? When does it open?').ok));
t('libre : âge avec have', () => { const r = E.checkFree(byId('g1'), 'My name is Paul. I have 25 years and I live in Nantes.'); assert.ok(!r.ok && r.errors.some(e => e.tag === 'be')); });
t('libre : he work', () => { const r = E.checkFree(byId('g2'), 'I am an engineer and my wife work in a hospital too, she like it.'); assert.ok(!r.ok && r.errors.some(e => e.tag === 'ps')); });
t('libre : inversion à la française', () => { const r = E.checkFree(byId('h8'), 'Where is the museum? What time opens the museum?'); assert.ok(!r.ok && r.errors.some(e => e.tag === 'do')); });
t('libre : formule différente acceptée', () => assert.ok(E.checkFree(byId('c7'), 'Hello! Could I get a tea and a croissant please?').ok));
t('libre : mot attendu manquant', () => { const r = E.checkFree(byId('h8'), 'Excuse me, where is the station?'); assert.ok(!r.ok && r.missing.length); });

// 5. Série de jours, adaptation, niveau
t('série', () => {
  const S = E.blank();
  assert.ok(E.touchStreak(S, '2026-12-01')); assert.strictEqual(S.streak, 1);
  assert.ok(!E.touchStreak(S, '2026-12-01'));
  E.touchStreak(S, '2026-12-02'); assert.strictEqual(S.streak, 2);
  assert.strictEqual(E.streakNow(S, '2026-12-03'), 2);
  assert.strictEqual(E.streakNow(S, '2026-12-04'), 0);
  E.touchStreak(S, '2026-12-05'); assert.strictEqual(S.streak, 1); assert.strictEqual(S.best, 2);
});
t('changement de mois', () => assert.strictEqual(E.addDays('2026-12-31', 1), '2027-01-01'));
t('leçon du jour', () => {
  const S = E.blank(); S.level = 0;
  const s = E.buildSession(S, D, { audio: true });
  assert.strictEqual(s.length, 10);
  assert.strictEqual(new Set(s.map(x => x.id)).size, 10);
  assert.strictEqual(byId(s[s.length - 1].id).k, 'free');
  assert.ok(s.every(x => byId(x.id).l <= 1));
});
t('pas d’écoute sans audio', () => {
  const S = E.blank(); S.level = 1;
  assert.ok(E.buildSession(S, D, { audio: false }).every(x => byId(x.id).k !== 'listen'));
});
t('les erreurs ramènent le point faible', () => {
  const S = E.blank(); S.level = 1;
  for (let i = 0; i < 3; i++) E.record(S, byId('d3'), false, ['do'], '2026-12-01');
  E.record(S, byId('b1'), true, [], '2026-12-01');
  assert.deepStrictEqual(E.weakTags(S, D.TAGS, 1, 1), ['do']);
  const s = E.buildSession(S, D, { audio: true, today: '2026-12-02' });
  assert.ok(s.filter(x => byId(x.id).t === 'do').length >= 2, s.map(x => x.id).join(','));
  assert.ok(s.some(x => x.id === 'd3' && x.why === 'review'));
});
t('rattrapage sur le même point', () => {
  const S = E.blank(); S.level = 1;
  const it = E.similar(S, D, byId('d3'), new Set(['d3']), true);
  assert.ok(it && it.t === 'do' && it.id !== 'd3');
});
t('niveau du mini-test', () => {
  const r = (l, ok) => ({ l, ok });
  assert.strictEqual(E.placementLevel([r(0, 0), r(0, 1), r(0, 0)]), 0);
  assert.strictEqual(E.placementLevel([r(0, 1), r(0, 1), r(0, 0), r(1, 0), r(1, 0), r(1, 1)]), 1);
  assert.strictEqual(E.placementLevel([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3].map(l => r(l, 1))), 3);
});

console.log(`${pass} réussis, ${fail} échoués`);
process.exit(fail ? 1 : 0);
