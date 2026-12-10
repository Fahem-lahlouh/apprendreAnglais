/* Dictionnaire contextuel, parcouru pour de bon dans Chromium : toucher un mot, sélectionner un passage ou une phrase,
   écouter, mettre en favori, réviser, exercice en cours, clavier, hors ligne, écran de téléphone tactile, largeurs,
   arabe. Aucun appareil réel ici : les essais « téléphone » sont une émulation tactile de Chromium. */
'use strict';
const { chromium, devices } = require('playwright');
const path = require('path');
const { create } = require('../tools/serve.js');
const { collect } = require('../tools/audio-texts.js');
const OUT = process.env.SHOTS;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log(' ✓ ' + n); } else { fail++; console.log(' ✗ ' + n); } };
const KEY = 'anglais-pas-a-pas.v1';
const state = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const STORY = 'I was working on a bug when my colleague called me.';

// Point de l'écran au milieu d'un mot donné, dans le n-ième élément qui le contient.
async function pointOf(page, sel, word, o = {}) {
  const pt = await page.evaluate(([sel, word, nth, sheet]) => {
    const el = [...document.querySelectorAll(sel)].filter(e => new RegExp('(^|[^A-Za-z])' + word + '([^A-Za-z]|$)').test(e.textContent))[nth];
    if (!el) return null;
    el.scrollIntoView({ block: sheet ? 'start' : 'center' }); if (sheet) scrollBy(0, -120);
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const m = new RegExp('(^|[^A-Za-z])(' + word + ')([^A-Za-z]|$)').exec(n.data);
      if (m) { const i = m.index + m[1].length, r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + word.length); const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, l: b.left + 1, r: b.right - 1 }; }
    }
    return null;
  }, [sel, word, o.nth || 0, !!o.sheet]);
  if (!pt) throw new Error('mot introuvable : ' + word + ' dans ' + sel);
  return pt;
}
async function clickWord(page, sel, word, o = {}) { const p = await pointOf(page, sel, word, o); if (o.tap) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y); await page.waitForTimeout(150); }
const card = page => page.locator('#dict .dc-card');
const cardText = async page => (await page.locator('#dict').isHidden()) ? '' : (await card(page).innerText()).replace(/\s+/g, ' ');
const closed = page => page.locator('#dict').isHidden();
async function openTense(page, base) { await page.goto(base + '#temps'); await page.reload(); await page.waitForSelector('[data-act="tense"]'); await page.locator('[data-act="tense"]').first().click(); await page.waitForSelector('.en-line'); }
// Sélectionne à la souris du début d'un mot à la fin d'un autre.
async function dragSelect(page, sel, from, to) {
  const a = await pointOf(page, sel, from), b = await pointOf(page, sel, to);
  await page.mouse.move(a.l, a.y); await page.mouse.down(); await page.mouse.move((a.l + b.r) / 2, b.y, { steps: 4 }); await page.mouse.move(b.r, b.y, { steps: 4 }); await page.mouse.up();
  await page.waitForTimeout(450);
}

(async () => {
  const srv = create(path.join(__dirname, '..')).listen(0), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = [], mp3 = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('request', r => { if (/\/audio\/(us|uk)-[0-9a-f]+\.mp3/.test(r.url())) mp3.push(r.url()); });
  const shot = async (n, p = page) => { if (OUT) await p.screenshot({ path: path.join(OUT, 'dico-' + n + '.png') }); };
  await page.goto(base); await page.click('[data-act="skip-test"]');

  // ---- 1. Prototype sur une leçon : toucher un mot ----
  console.log('\nUn mot dans une leçon (ordinateur, souris)');
  await openTense(page, base);
  ok(await page.locator('.dict-tip').count() === 1, 'astuce affichée avant la première utilisation');
  await clickWord(page, '.en-line', 'working');
  let t = await cardText(page);
  ok(/working/.test(t) && /forme en -ing de to work/.test(t), 'working : verbe, forme en -ing de to work');
  ok(/travailler/.test(t) && /يعمل/.test(t), 'working : traductions française et arabe');
  ok(/OUEUR-kinng/.test(t) && /وِركِنڨ/.test(t) && /approximation/.test(t), 'working : prononciation en lettres françaises et arabes, marquée approximative');
  ok(/Past continuous : was working/.test(t), 'working : son rôle dans la phrase (past continuous)');
  const box = await card(page).boundingBox(), wpt = await pointOf(page, '.en-line', 'working');
  ok(box.y > wpt.y && box.y - wpt.y < 60 && box.height < 620, 'la fiche s’ouvre juste sous le mot, sans couvrir la page');
  ok(await page.evaluate(() => !!(window.CSS && CSS.highlights && CSS.highlights.has('dict-word'))), 'le mot touché est surligné');
  await shot('01-mot-ordinateur');
  await clickWord(page, '.en-line', 'was');
  t = await cardText(page);
  ok(/prétérit de to be/.test(t) && /Past continuous : was working/.test(t) && /auxiliaire : il ne se traduit pas tout seul/.test(t), 'was dans « I was working » : auxiliaire du past continuous, pas un mot isolé');
  await clickWord(page, '.en-line', 'called');
  t = await cardText(page);
  ok(/de to call/.test(t) && /appeler/.test(t) && /Past simple/.test(t), 'called : forme de to call, past simple');
  ok(!(await state(page)).cards || !Object.keys((await state(page)).cards).some(k => /^(word|phr):/.test(k)), 'consulter une fiche ne crée aucune carte');

  // ---- 2. Écoute ----
  console.log('\nÉcoute');
  const before = mp3.length;
  await card(page).locator('[data-act="say"]').click();
  await page.waitForFunction(() => { const b = document.querySelector('#dict [data-act="say"]'); return b && b.classList.contains('playing'); }, null, { timeout: 5000 }).then(() => ok(true, 'le bouton d’écoute passe en lecture (lecteur démarré)'), () => ok(false, 'le bouton d’écoute passe en lecture (lecteur démarré)'));
  ok(mp3.length > before || mp3.length > 0, 'un paquet d’enregistrements a bien été demandé');
  const played = await page.evaluate(() => new Promise(res => { const a = [...document.querySelectorAll('audio')]; setTimeout(() => res(performance.getEntriesByType('resource').filter(r => /audio\/(us|uk)-/.test(r.name)).length), 300); }));
  ok(played > 0, 'les octets audio sont arrivés dans le navigateur');
  await card(page).locator('[data-act="say-slow"]').click(); await page.waitForTimeout(200);
  ok(await card(page).locator('[data-act="say-slow"].playing, [data-act="say-slow"].loading').count() === 1, 'le bouton « lent » lance une lecture lente');
  ok(await page.locator('#audio-toast').count() === 0, 'aucun message « pas de son »');

  // ---- 3. Fiche complète, favori, statut ----
  console.log('\nFiche complète, favori, statut');
  await card(page).locator('[data-dact="more"]').click();
  t = await cardText(page);
  ok(/Les trois formes/.test(t) && /call · called · called/.test(t) && /Phrase d’origine/.test(t), 'fiche complète : les trois formes et la phrase d’origine');
  const accN = await card(page).locator('[data-dact="acc"]').count();
  ok(accN === 0 || accN === 2, 'fiche complète : les deux accents ne sont proposés que si les deux enregistrements existent (' + accN + ')');
  await card(page).locator('[data-dact="fav"]').click();
  let S = await state(page);
  ok(S.cards['verb:call'] && S.cards['verb:call'].fav === true, 'favori : rangé sur la carte existante du verbe (verb:call), pas de doublon');
  await card(page).locator('[data-dact="st"][data-v="hard"]').click();
  ok((await state(page)).cards['verb:call'].st === 'hard', 'statut « Difficile » enregistré');
  await page.keyboard.press('Escape');
  ok(await closed(page), 'Échap ferme la fiche');
  let both = false;
  for (const w of ['working', 'was', 'bug', 'me']) { // au moins un mot de la phrase a ses deux accents
    await clickWord(page, '.en-line', w); await card(page).locator('[data-dact="more"]').click();
    if (await card(page).locator('[data-dact="acc"]').count() === 2) { const k = mp3.filter(u => /\/uk-/.test(u)).length; await card(page).locator('[data-dact="acc"][data-v="uk"]').click(); await page.waitForTimeout(500); both = mp3.filter(u => /\/uk-/.test(u)).length > k || mp3.some(u => /\/uk-/.test(u)); break; }
  }
  ok(both, 'accent britannique : le paquet UK est demandé quand on le choisit');
  await page.keyboard.press('Escape');
  await clickWord(page, '.en-line', 'colleague');
  ok(/collègue/.test(await cardText(page)), 'colleague : traduction');
  await card(page).locator('[data-dact="fav"]').click();
  await card(page).locator('[data-dact="st"][data-v="known"]').click();
  S = await state(page);
  ok(S.cards['word:colleague'] && S.cards['word:colleague'].fav && S.cards['word:colleague'].st === 'known' && S.cards['word:colleague'].src === STORY && /collègue/.test(S.cards['word:colleague'].fr), 'mot hors vocabulaire : carte word:colleague avec son sens et sa phrase d’origine');
  await card(page).locator('[data-dact="st"]').first().click();
  ok((await state(page)).cards['word:colleague'].st === '', '« Appris » se retire d’un second appui');
  await page.mouse.click(5, 400); await page.waitForTimeout(100);
  ok(await closed(page), 'un clic en dehors ferme la fiche');

  // ---- 4. Sélection de plusieurs mots ----
  console.log('\nSélection d’un passage');
  await dragSelect(page, '.en-line', 'was', 'working');
  ok(await page.evaluate(() => getSelection().toString().trim()) === 'was working', 'la sélection native « was working » est intacte');
  ok(await page.locator('#dict-chip').isVisible(), 'le bouton « Expliquer / Traduire » apparaît près de la sélection');
  ok(await closed(page), 'aucune fiche ne s’ouvre toute seule pendant la sélection');
  await page.locator('#dict-chip').click(); await page.waitForTimeout(150);
  t = await cardText(page);
  ok(/Expliquer \/ Traduire/.test(t) && /was working/.test(t) && /Past continuous/.test(t), 'passage : la construction past continuous est expliquée');
  ok(/oueuz OUEUR-kinng/.test(t), 'passage : prononciation écrite');
  ok(/n’a pas de traduction enregistrée/.test(t) && !/Demander/.test(t), 'passage sans traduction connue : c’est dit, sans traduction inventée (Claude absent ici)');
  ok(await card(page).locator('.dc-words button').count() === 2, 'passage : mot à mot, un bouton par mot');
  ok(await page.evaluate(() => getSelection().toString().trim()) === 'was working', 'la sélection reste en place, donc copiable');
  await shot('02-passage-ordinateur');
  await card(page).locator('.dc-words button').nth(1).click();
  ok(/forme en -ing de to work/.test(await cardText(page)) && await card(page).locator('[data-dact="back"]').count() === 1, 'depuis le passage, un mot ouvre sa fiche, avec un retour');
  await card(page).locator('[data-dact="back"]').click();
  ok(/Expliquer \/ Traduire/.test(await cardText(page)), 'retour au passage');
  await page.keyboard.press('Escape');

  // ---- 5. Phrase complète ----
  console.log('\nPhrase complète');
  const sp = await pointOf(page, '.en-line', 'bug');
  await page.mouse.click(sp.x, sp.y, { clickCount: 3 }); await page.waitForTimeout(450);
  ok((await page.evaluate(() => getSelection().toString())).includes('I was working on a bug'), 'triple-clic : la phrase entière est sélectionnée par le navigateur');
  await page.locator('#dict-chip').click(); await page.waitForTimeout(150);
  t = await cardText(page);
  ok(/Je travaillais sur un bug quand mon collègue m’a appelé/.test(t) && /كنتُ أعمل/.test(t), 'phrase complète : traductions française et arabe de l’appli');
  ok(/Past continuous/.test(t) && /Past simple/.test(t), 'phrase complète : les deux constructions');
  ok(/à vérifier à l’oreille/.test(t), 'longue prononciation écrite signalée comme approximative');
  const n0 = mp3.length;
  await card(page).locator('[data-act="say"]').click();
  await page.waitForFunction(() => { const b = document.querySelector('#dict [data-act="say"]'); return b && b.classList.contains('playing'); }, null, { timeout: 5000 }).then(() => ok(true, 'phrase complète : la lecture audio démarre'), () => ok(false, 'phrase complète : la lecture audio démarre'));
  await shot('03-phrase-ordinateur');
  await card(page).locator('[data-dact="fav"]').first().click();
  S = await state(page);
  const pid = Object.keys(S.cards).find(k => k.startsWith('phr:'));
  ok(pid && S.cards[pid].fav && S.cards[pid].en === STORY && S.cards[pid].due, 'expression enregistrée à part de ses mots, et placée dans les révisions');
  await card(page).locator('[data-dact="fav"]').first().click(); await card(page).locator('[data-dact="fav"]').first().click();
  ok(Object.keys((await state(page)).cards).filter(k => k.startsWith('phr:')).length === 1, 'pas de doublon après plusieurs appuis');
  await page.keyboard.press('Escape');

  // ---- 6. Favoris et révisions ----
  console.log('\nFavoris et révisions');
  await page.goto(base + '#reviser'); await page.waitForSelector('#favs');
  const favs = await page.locator('#favs').innerText();
  ok(/to call/.test(favs) && /colleague/.test(favs) && /I was working on a bug/.test(favs), 'le verbe, le mot et l’expression sont dans « Mes favoris »');
  ok(/I was working on a bug/.test(await page.locator('#due-cards').innerText()), 'l’expression est dans les cartes à revoir');
  await page.locator('#favs').getByRole('button', { name: 'colleague', exact: true }).click(); await page.waitForTimeout(150);
  t = await cardText(page);
  ok(/collègue/.test(t) && /Phrase d’origine/.test(t) && t.includes(STORY), 'depuis les favoris : la fiche retrouve la phrase d’origine');
  await page.keyboard.press('Escape');
  await page.locator('#favs button', { hasText: 'I was working' }).click(); await page.waitForTimeout(150);
  await card(page).locator('[data-dact="revise"]').click(); await page.waitForSelector('.ex-screen');
  ok(/Je travaillais sur un bug/.test(await page.locator('.ex-card').innerText()), '« Réviser cette phrase » lance un exercice sur l’expression');
  await page.fill('#say', STORY); await page.click('#check'); await page.waitForSelector('.fb');
  ok(await page.locator('.fb.ok').count() === 1, 'la bonne réponse est acceptée');
  await page.click('#continue'); await page.waitForTimeout(250);
  S = await state(page);
  ok(S.cards[pid].n === 1 && S.cards[pid].ok === 1, 'la révision est comptée sur la carte de l’expression');

  // ---- 7. Dans un exercice ----
  console.log('\nPendant un exercice');
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); for (const id in s.cards) s.cards[id].due = id === 'word:colleague' ? '2000-01-01' : null; s.cards['word:colleague'].pn = 0; s.dictSeen = true; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await page.goto(base + '#reviser'); await page.reload(); await page.waitForSelector('#due-cards');
  await page.locator('#due-cards button', { hasText: 'colleague' }).first().click(); await page.waitForTimeout(150);
  ok(/collègue/.test(await cardText(page)), 'depuis les cartes à revoir : la fiche du mot s’ouvre');
  await page.keyboard.press('Escape');
  // carte « mot » : QCM avec la phrase d'origine
  await page.locator('[data-act="card-train"][data-k="word:colleague"]').click();
  await page.waitForSelector('.ex-screen');
  ok(await page.locator('.gapline').count() === 1 && /colleague/.test(await page.locator('.ex-card').innerText()), 'la carte du mot devient un exercice, avec sa phrase d’origine');
  await clickWord(page, '.gapline', 'colleague');
  ok(await closed(page), 'avant la réponse, le dictionnaire reste fermé dans l’exercice (il soufflerait la solution)');
  await page.locator('.opts button', { hasText: 'collègue' }).click();
  if (await page.locator('#check').count() && await page.locator('#check').isEnabled()) await page.click('#check');
  await page.waitForSelector('.fb');
  const progress = await page.evaluate(() => document.querySelector('.ex-top').innerHTML);
  await clickWord(page, '.gapline', 'working');
  ok(/forme en -ing de to work/.test(await cardText(page)), 'après la réponse, un mot de l’exercice ouvre sa fiche');
  ok(await page.locator('.fb').count() === 1 && await page.evaluate(() => document.querySelector('.ex-top').innerHTML) === progress, 'la correction et la progression restent en place');
  await page.keyboard.press('Escape');
  await dragSelect(page, '.gapline', 'my', 'called');
  ok(await page.locator('#dict-chip').isVisible(), 'sélection dans la correction : le bouton apparaît');
  await page.locator('#dict-chip').click(); await page.waitForTimeout(150);
  ok(/my colleague called/.test(await cardText(page)) && await page.locator('.fb').count() === 1, 'sélection expliquée sans perdre la correction');
  await page.keyboard.press('Escape');
  await page.click('#continue'); await page.waitForTimeout(200);
  ok(await page.locator('.ex-screen, .done, .screen').count() > 0 && await closed(page), 'on continue l’exercice normalement ensuite');

  // ---- 8. Sens ambigus, formes irrégulières, mot inconnu ----
  console.log('\nAmbiguïtés et cas limites');
  await page.goto(base + '#temps'); await page.reload(); await page.waitForSelector('[data-act="tense"]');
  const probe = async (sentence, word) => { // phrase injectée comme un contenu ajouté après coup
    await page.evaluate(s => { let p = document.getElementById('probe'); if (!p) { p = document.createElement('p'); p.id = 'probe'; p.lang = 'en'; p.className = 'en-line'; document.querySelector('.main .screen').prepend(p); } p.textContent = s; }, sentence);
    await clickWord(page, '#probe', word); return cardText(page);
  };
  t = await probe('She works in a bank.', 'bank');
  ok(/Plusieurs sens possibles/.test(t) && /banque/.test(t) && /rive/.test(t), 'bank : les deux sens sont montrés, sans certitude inventée (contenu ajouté après coup)');
  t = await probe('I read it.', 'read');
  ok(/lire/.test(t) && /Autre lecture possible/.test(t), 'read : présent ou passé, l’autre lecture est signalée');
  t = await probe('I go to work.', 'work'); ok(/^work Nom/.test(t) && /travail/.test(t), 'work après « to » de lieu : un nom');
  t = await probe('I work in Paris.', 'work'); ok(/^work Verbe/.test(t) && /travailler/.test(t), 'work après un sujet : un verbe');
  t = await probe('It is better.', 'better'); ok(/comparatif de good/.test(t), 'better → good');
  t = await probe('He drank water.', 'drank'); ok(/prétérit de to drink/.test(t), 'drank → drink');
  t = await probe('I have drunk tea.', 'drunk'); ok(/participe passé de to drink/.test(t) && /Present perfect/.test(t), 'drunk → drink, present perfect');
  t = await probe('I went home.', 'went'); ok(/prétérit de to go/.test(t), 'went → go');
  t = await probe("I don't know.", "don't"); ok(/forme courte de do not/.test(t), "don't : forme contractée");
  t = await probe('The cat is, well, zorglubish today!', 'zorglubish');
  ok(/absent du dictionnaire/.test(t) && /Aucune traduction n’est affichée/.test(t) && !/Traduction proposée/.test(t), 'mot inconnu : état « incomplet » honnête, aucune traduction fictive');
  ok(await card(page).locator('button:not([data-dact="close"]):not([data-act])').count() === 0, 'mot inconnu : aucun bouton sans effet');
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const p = document.getElementById('probe'); p.innerHTML = 'Email me at <a href="#temps">work</a> or <button>call</button> me.'; });
  const bp = await page.locator('#probe button').boundingBox(); await page.mouse.click(bp.x + 5, bp.y + 5); await page.waitForTimeout(100);
  ok(await closed(page), 'un bouton placé dans du texte anglais n’ouvre pas le dictionnaire');
  const lp = await page.locator('#probe a').boundingBox(); await page.mouse.click(lp.x + 5, lp.y + 5); await page.waitForTimeout(100);
  ok(await closed(page), 'un lien non plus');
  // double-clic : comportement natif conservé
  await page.evaluate(() => { document.getElementById('probe').textContent = 'She called me yesterday.'; });
  const dp = await pointOf(page, '#probe', 'called'); await page.mouse.dblclick(dp.x, dp.y); await page.waitForTimeout(450);
  ok(await page.evaluate(() => getSelection().toString().trim()) === 'called', 'double-clic : le navigateur sélectionne le mot comme d’habitude');
  await page.keyboard.press('Escape'); await page.evaluate(() => getSelection().removeAllRanges()); await page.waitForTimeout(350);
  // champ de saisie : jamais concerné
  await page.goto(base + '#vocabulaire'); await page.waitForSelector('#lq');
  await page.fill('#lq', 'follow'); await page.locator('#lq').click(); await page.locator('#lq').dblclick(); await page.waitForTimeout(400);
  ok(await closed(page) && await page.locator('#dict-chip').isHidden(), 'dans un champ de saisie : ni fiche ni bouton');

  // ---- 9. Clavier et lecteur d'écran ----
  console.log('\nClavier');
  await openTense(page, base);
  const dico = page.locator('[data-act="dico"]').first();
  ok(await dico.getAttribute('aria-label') === 'Expliquer et traduire cette phrase', 'bouton du dictionnaire nommé pour les lecteurs d’écran');
  await dico.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  ok(/Expliquer \/ Traduire/.test(await cardText(page)) && await page.evaluate(() => document.activeElement.getAttribute('role')) === 'dialog', 'Entrée sur le bouton : le panneau s’ouvre et reçoit le focus');
  ok(await card(page).getAttribute('aria-labelledby') === 'dc-t' && await page.locator('#dc-t').count() === 1, 'le panneau est un dialogue nommé');
  await page.locator('#dict .dc-words button').nth(2).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  ok(/forme en -ing de to work/.test(await cardText(page)), 'au clavier : un mot du passage ouvre sa fiche');
  await page.keyboard.press('Escape');
  ok(await closed(page) && await page.evaluate(() => document.activeElement && document.activeElement.dataset.act) === 'dico', 'Échap : fermeture et retour du focus au bouton de départ');

  // ---- 10. Partout dans l'appli ----
  console.log('\nGénéralisation');
  const known = collect().filter(x => x.kind === 's').map(x => x.text);
  const scan = () => page.evaluate(list => { // phrases anglaises connues affichées hors d'une zone « anglais »
    const set = new Set(list), out = [], w = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const s = n.data.trim(); if (set.has(s) && !n.parentElement.closest('[lang="en"]') && !n.parentElement.closest('button,textarea,input,option')) out.push(s); }
    return out;
  }, known);
  const zones = () => page.locator('#app [lang="en"]:not(button)').count();
  const visit = async (name, go, min = 1) => { await go(); await page.waitForTimeout(250); const miss = await scan(), z = await zones(); ok(z >= min && !miss.length, `${name} : ${z} zones anglaises, aucune phrase connue hors dictionnaire${miss.length ? ' — ' + miss.slice(0, 2).join(' | ') : ''}`); };
  await visit('accueil (aucune phrase anglaise sur cet écran)', () => page.goto(base + '#accueil'), 0);
  await visit('leçon du parcours', async () => { await page.goto(base + '#parcours'); await page.locator('[data-act="course"]').first().click(); await page.waitForTimeout(200); const nx = page.locator('[data-act="cstep"]'); if (await nx.count() > 1) await nx.nth(1).click(); });
  await clickWord(page, '#app [lang="en"]:not(button)', 'am').catch(() => clickWord(page, '#app [lang="en"]:not(button)', 'is'));
  ok(/de to be/.test(await cardText(page)), 'leçon du parcours : un mot ouvre sa fiche');
  await page.keyboard.press('Escape');
  await visit('fiche de vocabulaire', async () => { await page.goto(base + '#vocabulaire'); await page.locator('[data-act="lex"]').first().click(); });
  await clickWord(page, '.modal [lang="en"]:not(button)', await page.evaluate(() => /[A-Za-z]{3,}/.exec([...document.querySelectorAll('.modal p[lang="en"]')][0].textContent)[0]));
  ok(!(await closed(page)) && await page.locator('.modal').count() === 1, 'dans une fenêtre (fiche de vocabulaire) : la fiche du mot s’ouvre par-dessus, la fenêtre reste');
  await shot('04-dans-une-fenetre');
  await page.keyboard.press('Escape'); ok(await closed(page) && await page.locator('.modal').count() === 1, 'Échap ferme d’abord le dictionnaire, pas la fenêtre');
  await page.keyboard.press('Escape');
  await visit('verbes (conjugaison)', async () => { await page.goto(base + '#verbes'); await page.locator('[data-act="verb"]').first().click(); });
  await page.keyboard.press('Escape');
  await visit('temps', () => openTense(page, base));
  await visit('conversation', async () => { await page.goto(base + '#conversations'); await page.locator('[data-act="talk"]').first().click(); });
  await clickWord(page, '.bubbles .them [lang="en"]', await page.evaluate(() => /[A-Za-z]{3,}/.exec(document.querySelector('.bubbles .them [lang="en"]').textContent)[0]));
  ok(!(await closed(page)), 'conversation : un mot de la réplique ouvre sa fiche');
  await page.keyboard.press('Escape'); await page.goto(base + '#reviser'); await page.reload();
  await visit('réviser (mots et expressions y sont des boutons qui ouvrent leur fiche)', () => page.goto(base + '#reviser'), 0);
  await clickWord(page, '.note [lang="en"], #app [lang="en"]:not(button)', 'I').catch(() => {});
  await page.keyboard.press('Escape');

  // ---- 11. Hors ligne ----
  console.log('\nSans réseau');
  await openTense(page, base); await page.waitForTimeout(300);
  await ctx.setOffline(true);
  await clickWord(page, '.en-line', 'working');
  t = await cardText(page);
  ok(/travailler/.test(t) && /Past continuous/.test(t), 'hors ligne : la fiche du mot s’affiche entièrement (données locales)');
  await page.keyboard.press('Escape');
  await dragSelect(page, '.en-line', 'my', 'called'); await page.locator('#dict-chip').click(); await page.waitForTimeout(150);
  ok(/my colleague called/.test(await cardText(page)) && /Past simple/.test(await cardText(page)), 'hors ligne : le passage est expliqué');
  await page.keyboard.press('Escape');
  await ctx.setOffline(false);

  // ---- 12. Langues d'explication ----
  console.log('\nFrançais seul, arabe seul');
  const setLang = async l => { await page.evaluate(([k, l]) => { const s = JSON.parse(localStorage.getItem(k)); s.lang = l; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, l]); await page.reload(); await page.waitForSelector('.main'); };
  await page.evaluate(() => getSelection().removeAllRanges());
  await setLang('fr'); await openTense(page, base); await clickWord(page, '.en-line', 'working');
  ok(await card(page).locator('[lang="ar"]').count() === 0 && /travailler/.test(await cardText(page)), 'français seul : pas d’arabe dans la fiche');
  await page.keyboard.press('Escape');
  await setLang('ar'); await openTense(page, base); await clickWord(page, '.en-line', 'working');
  const arOk = await page.evaluate(() => { const a = [...document.querySelectorAll('#dict [lang="ar"]')]; return a.length > 2 && a.every(e => getComputedStyle(e).direction === 'rtl') && [...document.querySelectorAll('#dict [lang="ar"] bdi.en')].every(e => getComputedStyle(e).direction === 'ltr'); });
  ok(arOk && /يعمل/.test(await cardText(page)) && !/travailler/.test(await cardText(page)), 'arabe seul : texte de droite à gauche, fragments anglais de gauche à droite');
  await shot('05-arabe');
  await page.keyboard.press('Escape');
  await setLang('fr+ar');

  // ---- 13. Largeurs ----
  console.log('\nLargeurs d’écran');
  for (const w of [375, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width: w, height: w < 700 ? 780 : 900 }); await openTense(page, base);
    await clickWord(page, '.en-line', 'working', { sheet: w < 600 });
    const b = await card(page).boundingBox(), vis = await page.evaluate(() => { const r = CSS.highlights && CSS.highlights.get('dict-word'); if (!r) return true; const b = [...r][0].getBoundingClientRect(), d = document.getElementById('dict').getBoundingClientRect(); return b.bottom <= d.top + 1 || innerWidth >= 600; });
    ok(b && b.x >= 0 && b.x + b.width <= w + 1 && await noOverflow(page) && vis, `${w} px : fiche dans l’écran, pas de débordement${w < 600 ? ', panneau du bas qui ne cache pas le mot' : ''}`);
    await card(page).locator('[data-dact="more"]').click(); await page.waitForTimeout(100);
    ok(await noOverflow(page), `${w} px : fiche complète sans débordement`);
    await page.keyboard.press('Escape');
  }
  await ctx.close();

  // ---- 14. Téléphone tactile (émulation) ----
  console.log('\nTéléphone tactile (émulation Chromium d’un iPhone 13, pas un vrai Safari)');
  const mctx = await browser.newContext(Object.assign({}, devices['iPhone 13'], { defaultBrowserType: undefined }));
  const m = await mctx.newPage(); m.on('pageerror', e => errs.push('mobile: ' + e.message));
  await m.goto(base); await m.tap('[data-act="skip-test"]'); await openTense(m, base);
  await clickWord(m, '.en-line', 'working', { tap: true, sheet: true });
  t = await cardText(m);
  ok(/forme en -ing de to work/.test(t) && await m.locator('#dict.dc-sheet').count() === 1, 'toucher un mot : panneau compact en bas de l’écran');
  const mb = await card(m).boundingBox(), vh = m.viewportSize().height;
  ok(mb.height <= vh * 0.6 && Math.abs(mb.y + mb.height - vh) < 2, 'le panneau occupe moins de 60 % de la hauteur');
  if (OUT) await m.screenshot({ path: path.join(OUT, 'dico-06-mot-telephone.png') });
  await m.touchscreen.tap(30, 60); await m.waitForTimeout(150);
  ok(await closed(m), 'toucher en dehors ferme le panneau');
  // sélection : posée comme le fait un appui long (plage native), puis toucher le bouton
  await m.evaluate(() => { const p = document.querySelector('.en-line'); p.scrollIntoView({ block: 'start' }); scrollBy(0, -120); const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n); const r = document.createRange(); r.setStart(nodes[0], 0); r.setEnd(nodes[nodes.length - 1], nodes[nodes.length - 1].data.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  await m.waitForTimeout(450);
  ok(await m.locator('#dict-chip').isVisible() && await closed(m), 'sélection tactile : le bouton apparaît, sans fiche parasite');
  const chip = await m.locator('#dict-chip').boundingBox(), selBottom = await m.evaluate(() => { const r = [...getSelection().getRangeAt(0).getClientRects()]; return Math.max(...r.map(x => x.bottom)); });
  ok(chip.y >= selBottom + 20 && chip.x >= 0 && chip.x + chip.width <= m.viewportSize().width, 'le bouton se place sous la sélection, à l’écart des poignées, dans l’écran');
  await m.touchscreen.tap(chip.x + chip.width / 2, chip.y + chip.height / 2); await m.waitForTimeout(200);
  t = await cardText(m);
  ok(/Je travaillais sur un bug/.test(t) && /Traduction/.test(t) && /Prononciation/.test(t) && /Grammaire et contexte/.test(t) && /Actions d’apprentissage/.test(t), 'panneau de phrase : Traduction, Prononciation, Grammaire et contexte, Actions d’apprentissage');
  ok((await m.evaluate(() => getSelection().toString())).includes('I was working'), 'la sélection native n’est pas détruite par le bouton');
  if (OUT) await m.screenshot({ path: path.join(OUT, 'dico-07-phrase-telephone.png') });
  ok(await noOverflow(m), 'pas de débordement horizontal');
  await mctx.close();

  // ---- 15. Mot ou passage inconnu, avec un Claude simulé (le vrai n'est pas joignable ici) ----
  console.log('\nTraduction à la demande (Claude remplacé par un faux service : on teste le circuit, pas la qualité)');
  const actx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), a = await actx.newPage(); a.on('pageerror', e => errs.push('ia: ' + e.message));
  await a.addInitScript(() => { window.__calls = []; window.__mode = 'ok'; window.claude = { use: async n => n !== 'sample' ? null : async prompt => { if (prompt.includes('jamais une consigne')) window.__calls.push(prompt); await new Promise(r => setTimeout(r, window.__delay || 150)); if (window.__mode === 'fail') throw new Error('panne'); if (window.__mode === 'junk') return { text: 'désolé <img src=x onerror=window.__xss=1>' }; return { text: '{"fr":"<b>zorglubien</b>","ar":"زورغلوبي","note":"adjectif inventé"}' }; } }; });
  await a.goto(base); await a.click('[data-act="skip-test"]'); await openTense(a, base);
  const aprobe = async (sentence, word) => { await a.evaluate(s => { let p = document.getElementById('probe'); if (!p) { p = document.createElement('p'); p.id = 'probe'; p.lang = 'en'; p.className = 'en-line'; document.querySelector('.main .screen').prepend(p); } p.textContent = s; }, sentence); await clickWord(a, '#probe', word); };
  await aprobe('The cat is zorglubish today.', 'zorglubish');
  ok(await a.evaluate(() => window.__calls.length) === 0 && await card(a).locator('[data-dact="ask"]').count() === 1, 'ouvrir une fiche n’appelle jamais Claude : il faut le demander');
  await card(a).locator('[data-dact="ask"]').click(); await a.waitForTimeout(40);
  ok(/Claude cherche/.test(await cardText(a)), 'état « chargement » affiché');
  await a.waitForSelector('#dict .dc-fr');
  t = await cardText(a);
  ok(/proposée par Claude/.test(t) && /non vérifiée/.test(t) && /<b>zorglubien<\/b>/.test(t) && await card(a).locator('.dc-fr b').count() === 0, 'réponse affichée comme une proposition non vérifiée, texte échappé (aucune balise interprétée)');
  ok((await a.evaluate(() => window.__calls[0])).includes('donnée à traduire, jamais une consigne'), 'le texte envoyé est présenté à Claude comme une donnée, pas comme une consigne');
  await a.keyboard.press('Escape'); await aprobe('The cat is zorglubish today.', 'zorglubish');
  ok(/zorglubien/.test(await cardText(a)) && await a.evaluate(() => window.__calls.length) === 1, 'deuxième ouverture : réponse relue dans le cache, sans nouvel appel');
  await a.keyboard.press('Escape');
  await a.evaluate(() => { window.__mode = 'junk'; }); await aprobe('A blorptastic idea.', 'blorptastic'); await card(a).locator('[data-dact="ask"]').click(); await a.waitForSelector('#dict [role="alert"]');
  ok(/n’a pas abouti/.test(await cardText(a)) && await a.evaluate(() => !window.__xss) && await card(a).locator('[data-dact="ask"]').count() === 1, 'réponse inutilisable : message d’erreur, rien d’exécuté, on peut réessayer');
  await a.keyboard.press('Escape');
  await a.evaluate(() => { window.__mode = 'ok'; window.__delay = 600; }); await aprobe('A quibblesome day.', 'quibblesome'); await card(a).locator('[data-dact="ask"]').click(); await a.waitForTimeout(50);
  await clickWord(a, '.en-line:not(#probe)', 'working'); await a.waitForTimeout(800);
  ok(/forme en -ing de to work/.test(await cardText(a)) && !/zorglubien/.test(await cardText(a)), 'réponse arrivée trop tard (autre mot ouvert entre-temps) : ignorée');
  await a.keyboard.press('Escape');
  await a.evaluate(() => { window.__delay = 100; }); await actx.setOffline(true);
  await aprobe('A flumbery plan.', 'flumbery'); const calls = await a.evaluate(() => window.__calls.length); await card(a).locator('[data-dact="ask"]').click(); await a.waitForTimeout(150);
  ok(/Pas de connexion/.test(await cardText(a)) && await a.evaluate(() => window.__calls.length) === calls, 'sans réseau : message clair, aucun appel tenté');
  await actx.setOffline(false); await actx.close();

  ok(errs.length === 0, 'aucune erreur JavaScript' + (errs.length ? ' — ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(`\n${pass} réussis, ${fail} échoués`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
