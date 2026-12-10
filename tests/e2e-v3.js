/* Parcours réel dans Chromium des fonctions V3 : vocabulaire en contexte (chercher, écouter, produire sa phrase,
   verdict, favori, révision due), temps en contexte, conversation guidée de 5 répliques, enregistrement de sa voix
   (micro factice puis micro refusé), largeurs 375 / 390 / 430 / 768 / 1280 et affichage de l'arabe (RTL). */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const { create } = require('../tools/serve.js');
const LX = require('../js/lexicon.js'), TN = require('../js/tenses.js'), SC = require('../js/scenarios.js'), CD = require('../js/cards.js'), E = require('../js/engine.js');
const OUT = process.env.SHOTS;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log(' ✓ ' + n); } else { fail++; console.log(' ✗ ' + n); } };
const KEY = 'anglais-pas-a-pas.v1';
const state = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const text = (page, sel) => page.locator(sel).first().textContent();

(async () => {
  const srv = create(path.join(__dirname, '..')).listen(0), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(), errs = [], mp3 = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('request', r => { if (/\/audio\/(us|uk)-[0-9a-f]+\.mp3/.test(r.url())) mp3.push(r.url()); });
  const shot = async n => { if (OUT) await page.screenshot({ path: path.join(OUT, 'v3-' + n + '.png'), fullPage: true }); };

  await page.goto(base); await page.click('[data-act="skip-test"]');

  // ---- 1. Vocabulaire : chercher « follow up », écouter, exemple, produire, verdict, favori, révision ----
  console.log('\nVocabulaire en contexte');
  await page.click('.shorts [data-v="vocab"]');
  ok(await page.locator('#llist .vrow').count() === LX.ENTRIES.length, `liste : ${LX.ENTRIES.length} mots et expressions`);
  await page.fill('#lq', 'follow up');
  ok(await page.locator('#llist .vrow').count() === 1 && (await text(page, '#llist .vrow b')) === 'follow up', 'recherche « follow up » : une seule fiche');
  await page.fill('#lq', 'relancer');
  ok((await text(page, '#llist .vrow b')) === 'follow up', 'recherche en français (« relancer ») : même fiche');
  await page.fill('#lq', 'يتابع');
  ok((await text(page, '#llist .vrow b')) === 'follow up', 'recherche en arabe : même fiche');
  await page.fill('#lq', 'zzzz');
  ok((await text(page, '#llist')).includes('Aucun mot ne correspond'), 'recherche sans résultat : message clair');
  await page.fill('#lq', 'follow up');
  await page.click('#llist .vmain');
  const sheet = await text(page, '.modal');
  ok(sheet.includes("I'll follow up with the client tomorrow.") && sheet.includes('Je relancerai le client demain.') && sheet.includes('سأتابع'), 'fiche : exemple en contexte, français et arabe');
  ok(sheet.includes('follow up with + personne') && sheet.includes('follow up on a ticket') && sheet.includes('professionnel'), 'fiche : construction, collocations et registre');
  ok(!/\d+\s*%/.test(sheet), 'fiche : aucun pourcentage inventé');
  await page.click('.modal .sense [data-act="say"]');
  await page.waitForTimeout(1200);
  ok(mp3.length >= 1, 'écoute de l’exemple : la voix vient d’un paquet d’enregistrements intégrés (' + (mp3[0] || '').split('/').pop() + ')');
  await shot('fiche');

  const ID = 'lex:follow-up';
  await page.click(`.modal [data-act="card-train"][data-k="${ID}"]`);
  ok((await text(page, '.screen')).includes('Que veut dire « follow up »'), 'entraînement : d’abord reconnaître le sens (choix)');
  const right = LX.sense('follow-up').fr;
  await page.locator('.opts button', { hasText: right }).click(); await page.click('#check');
  ok(await page.locator('.fb.ok').count() === 1, 'reconnaître : bonne réponse acceptée');
  await page.click('#continue');
  // produire : d'abord une erreur de sens connue, pour voir le verdict
  if (await page.locator('[data-act="typemode"]').count()) await page.click('[data-act="typemode"]');
  await page.fill('#say', "I'll follow the client tomorrow."); await page.click('#check');
  const fb1 = await text(page, '.fb');
  ok(await page.locator('.fb.ok').count() === 0 && fb1.includes('le sens change') && fb1.includes('follow up with') && !fb1.includes('Ma réponse était juste'), 'produire : « I’ll follow the client » → verdict « sens incorrect » expliqué');
  await shot('verdict-sens');
  await page.click('#continue');
  // l'exercice raté revient (remédiation) ou la séance se termine : on répond juste s'il revient
  if (await page.locator('#say').count()) { await page.fill('#say', 'Tomorrow I will follow up with the client.'); await page.click('#check'); ok(await page.locator('.fb.ok').count() === 1, 'produire : autre ordre des mots accepté comme juste'); await page.click('#continue'); }
  let S = await state(page);
  ok(S.cards[ID] && S.cards[ID].pn === 1 && S.cards[ID].pok === 1 && S.cards[ID].an >= 1 && S.cards[ID].ko >= 1, 'carte : reconnaissance et production comptées séparément (' + JSON.stringify({ pn: S.cards[ID].pn, pok: S.cards[ID].pok, an: S.cards[ID].an, aok: S.cards[ID].aok }) + ')');
  ok(!S.cards[ID].fav, 'carte : s’entraîner ne met pas en favori');
  await page.click('[data-act="quit"]');

  await page.click('#llist .vmain');
  const stBefore = CD.status(S, ID);
  await page.click(`.modal [data-act="fav"][data-k="${ID}"]`);
  S = await state(page);
  ok(S.cards[ID].fav === true && CD.status(S, ID) === stBefore, 'favori ajouté, statut inchangé (« ' + CD.STATUS[stBefore] + ' »)');
  ok(S.cards[ID].due === E.addDays(E.day(), 1) && S.cards[ID].box === 1, 'après une erreur réelle : la carte revient demain, sans action manuelle');
  ok(await page.locator(`.modal [data-act="card-add"][data-k="${ID}"]`).getAttribute('aria-pressed') === 'true', 'fiche : le bouton indique « Dans mes révisions »');
  await page.click('.modal [data-act="close"]'); await page.fill('#lq', 'deadline'); await page.click('#llist .vmain');
  await page.click('.modal [data-act="card-add"]');
  S = await state(page);
  ok(S.cards['lex:deadline'] && S.cards['lex:deadline'].due === E.day() && !S.cards['lex:deadline'].fav && S.cards['lex:deadline'].n === 0, 'bouton « À réviser » (deadline) : due aujourd’hui, ni favorite ni comptée comme travaillée');
  await page.click('.modal [data-act="card-add"]');
  ok(!(await state(page)).cards['lex:deadline'].due, 'second appui : retirée des révisions');
  await page.click('.modal [data-act="close"]');
  // le lendemain : la date de révision est atteinte
  const tomorrow = async () => { await page.evaluate(([k, id, d]) => { const s = JSON.parse(localStorage.getItem(k)); s.cards[id].due = d; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, ID, E.day()]); await page.reload(); await page.click('.nav [data-v="review"]'); };
  await tomorrow();
  ok((await text(page, '#due-cards')).includes('follow up') && await page.locator('#due-cards .rowcard').count() === 1, 'Réviser : la carte est due, une seule fois (pas de doublon)');
  ok((await text(page, '#favs')).includes('follow up'), 'Réviser : elle figure aussi dans les favoris');
  await shot('reviser');
  await page.click(`#due-cards [data-act="card-train"]`);
  if (await page.locator('[data-act="typemode"]').count()) await page.click('[data-act="typemode"]');
  await page.fill('#say', "I'll follow up with the client tomorrow."); await page.click('#check');
  ok(await page.locator('.fb.ok').count() === 1, 'révision due : production correcte acceptée');
  await page.click('#continue');
  S = await state(page);
  ok(S.cards[ID].due > E.day() && S.cards[ID].box === 2, 'après réussite : prochaine révision repoussée (' + S.cards[ID].due + ')');
  await page.click('[data-act="quit"]');
  ok(await page.locator('#due-cards').count() === 0, 'Réviser : plus rien de dû aujourd’hui');
  // reporter sans supprimer
  await tomorrow();
  await page.click('#due-cards [data-act="card-snooze"]');
  S = await state(page);
  ok(S.cards[ID].due === E.addDays(E.day(), 3) && S.cards[ID].fav && S.cards[ID].n >= 3, '« Dans 3 jours » : reportée, rien d’effacé');

  // ---- 2. Temps en contexte ----
  console.log('\nTemps en contexte');
  await page.goto(base + '#temps'); await page.reload();
  ok(await page.locator('[data-act="tense"]').count() === TN.LIST.length, `${TN.LIST.length} comparaisons de temps`);
  await page.click('[data-act="tense"][data-v="past-cont-simple"]');
  const T = TN.get('past-cont-simple'), tt = await text(page, '.screen');
  ok(await page.locator('svg.tl').count() === 1 && await page.locator('.story mark').count() >= 2, 'frise chronologique et phrase surlignée');
  ok(tt.includes('À ne pas confondre') && tt.includes('used to'), 'contraste avec used to et mise en garde');
  await shot('temps');
  await page.click('[data-act="card-train"][data-m="p"]');
  for (const q of T.quiz) { await page.click(`.opts button[data-v="${q.o[q.a]}"]`); await page.click('#check'); await page.click('#continue'); }
  S = await state(page);
  ok(S.cards['tense:past-cont-simple'].pn === T.quiz.length && S.cards['tense:past-cont-simple'].pok === T.quiz.length, 'choisir le bon temps : ' + T.quiz.length + ' réponses justes enregistrées');
  await page.click('[data-act="quit"]');
  await page.click('[data-act="card-train"][data-m="a"]');
  if (await page.locator('[data-act="typemode"]').count()) await page.click('[data-act="typemode"]');
  await page.fill('#say', 'I worked when he called me.'); await page.click('#check');
  ok((await text(page, '.fb')).includes('le sens change') && (await text(page, '.fb')).includes('I was working'), 'écrire : « I worked when he called me » → sens incorrect, explication');
  await page.click('[data-act="ask-quit"]'); await page.click('.modal [data-act="quit"]');

  // ---- 3. Conversation guidée ----
  console.log('\nConversation guidée');
  await page.goto(base + '#conversations'); await page.reload();
  ok(await page.locator('[data-act="talk"]').count() === SC.LIST.length, `${SC.LIST.length} situations`);
  const sc = SC.get('api-bug');
  await page.click('[data-act="talk"][data-v="api-bug"]');
  ok(await page.locator('#talk-in').count() === 1 && await page.locator('.opts').count() === 0, 'réplique à écrire librement (pas un QCM)');
  ok(await page.locator('#talk-send').isDisabled(), '« Envoyer » inactif tant que rien n’est écrit');
  const xp0 = (await state(page)).xp;
  // tour 1 : erreur de sens connue
  await page.fill('#talk-in', 'I checked the logs when I found another error.'); await page.click('#talk-send');
  ok(await page.locator('.fb.ko').count() === 1 && (await text(page, '.fb')).includes('I was checking'), 'tour 1 : sens incorrect signalé avec le modèle');
  await page.click('#talk-next');
  ok(await page.locator('.bubbles.past li').count() === 2, 'tour 2 : le début de la conversation reste visible');
  // tour 2 : phrase inconnue → pas de note inventée
  await page.fill('#talk-in', 'the weather is nice today'); await page.click('#talk-send');
  const unk = await text(page, '.fb');
  ok(await page.locator('.fb.unk').count() === 1 && unk.includes('ne ressemble à aucune') && !/\d+\s*%/.test(unk), 'tour 2 : phrase non reconnue → « impossible à évaluer », sans note');
  await shot('conv-inconnu');
  const xp1 = (await state(page)).xp;
  await page.click('#talk-next');
  ok((await state(page)).xp === xp1, 'réplique non vérifiée : aucun point gagné');
  // tour 3 : je ne sais pas
  await page.click('[data-act="talk-idk"]');
  ok((await text(page, '.fb')).includes('Voici une réponse possible'), 'tour 3 : « Je ne sais pas » montre une réponse possible');
  await page.click('#talk-next');
  // persistance au milieu
  await page.reload();
  await page.goto(base + '#conversations'); await page.reload();
  ok((await text(page, '[data-act="talk"][data-v="api-bug"]')).includes('3 / 5'), 'conversation interrompue : reprise possible (3 / 5)');
  await page.click('[data-act="talk"][data-v="api-bug"]');
  for (const k of [3, 4]) { await page.fill('#talk-in', sc.turns[k].models.split('|')[0]); await page.click('#talk-send'); ok(await page.locator('.fb.ok').count() === 1, `tour ${k + 1} : réponse modèle reconnue juste`); await page.click('#talk-next'); }
  const sum = await text(page, '.screen');
  ok(sum.includes('Conversation terminée') && /2\s*répliques justes/.test(sum) && /2\s*non vérifiées/.test(sum), 'bilan : 2 justes, 1 à revoir, 2 non vérifiées');
  S = await state(page);
  ok(S.scen['api-bug'].done === E.day() && S.scen['api-bug'].log.length === 5 && S.xp > xp0, 'bilan enregistré, points seulement pour les répliques jugées');
  await shot('conv-bilan');
  await page.click('[data-act="scen-rev"]');
  S = await state(page);
  ok(sc.lex.every(id => S.cards['lex:' + id] && S.cards['lex:' + id].due), 'bilan : les expressions de la situation ajoutées aux révisions');

  // ---- 4. Micro : enregistrement et réécoute (micro factice) ----
  console.log('\nEnregistrement de sa voix');
  await page.goto(base + '#prononciation'); await page.reload();
  await page.locator('[data-act="rec-start"]').first().click();
  const cons = await text(page, '.modal');
  ok(cons.includes('Utiliser le micro') && cons.includes('n’est envoyé nulle part') && cons.includes('aucune note'), 'consentement expliqué avant toute demande de micro');
  await page.click('.modal [data-act="close"]');
  ok(!(await state(page)).micOk && await page.locator('.rec.on').count() === 0, 'refus du consentement : rien n’est enregistré');
  await page.locator('[data-act="rec-start"]').first().click(); await page.click('.modal [data-act="rec-consent"]');
  await page.waitForSelector('.rec.on'); await page.waitForTimeout(1300);
  await page.click('[data-act="rec-stop"]'); await page.waitForSelector('.rec.ready audio');
  const src = await page.locator('.rec.ready audio').getAttribute('src'), recTxt = await text(page, '.rec.ready');
  ok(src.startsWith('blob:'), 'réécoute : l’enregistrement reste dans la page (adresse blob:)');
  ok(recTxt.includes('ne note pas ta prononciation') && !/\d+\s*%/.test(recTxt), 'aucune note de prononciation affichée');
  await shot('micro');
  await page.click('[data-act="rec-del"]');
  ok(await page.locator('.rec audio').count() === 0, '« Effacer » supprime l’enregistrement');
  const raw = await page.evaluate(k => localStorage.getItem(k), KEY);
  ok(!/blob:|audio\/webm|base64/.test(raw), 'rien de la voix dans la sauvegarde');
  await page.click('.nav [data-v="profile"]');
  ok((await text(page, '.skills')).includes('Non mesurée'), 'profil : prononciation « non mesurée »');

  // ---- 5. Largeurs et arabe ----
  console.log('\nLargeurs et sens de lecture');
  const routes = [['#vocabulaire', 'vocabulaire'], ['#temps', 'temps'], ['#conversations', 'conversations'], ['#reviser', 'réviser'], ['#profil', 'profil'], ['#pratiquer', 'pratiquer']];
  for (const w of [375, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width: w, height: w < 700 ? 820 : 900 });
    const bad = [];
    for (const [h, n] of routes) { await page.goto(base + h); await page.reload(); if (!(await noOverflow(page))) bad.push(n); }
    await page.goto(base + '#vocabulaire'); await page.reload(); await page.click('#llist .vmain'); if (!(await noOverflow(page))) bad.push('fiche');
    await page.goto(base + '#temps'); await page.reload(); await page.click('[data-act="tense"]'); if (!(await noOverflow(page))) bad.push('temps (détail)');
    await page.goto(base + '#conversations'); await page.reload(); await page.click('[data-act="talk"][data-v="daily"]'); if (!(await noOverflow(page))) bad.push('conversation');
    if (OUT && (w === 390 || w === 768)) await shot('conv-' + w);
    await page.click('[data-act="talk-quit"]');
    ok(!bad.length, `${w} px : aucun débordement horizontal sur 9 écrans` + (bad.length ? ' — ' + bad.join(', ') : ''));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '#vocabulaire'); await page.reload(); await page.fill('#lq', 'follow up'); await page.click('#llist .vmain');
  const ar = await page.evaluate(() => { const a = document.querySelector('.modal .sense p.ar'), en = document.querySelector('.modal .en-line'); return { dir: a.getAttribute('dir'), lang: a.getAttribute('lang'), align: getComputedStyle(a).direction, en: getComputedStyle(en).direction }; });
  ok(ar.dir === 'rtl' && ar.lang === 'ar' && ar.align === 'rtl' && ar.en === 'ltr', 'arabe affiché de droite à gauche, anglais de gauche à droite');
  ok(!errs.length, 'aucune erreur JavaScript' + (errs.length ? ' — ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close();

  // ---- 6. Micro refusé ----
  console.log('\nMicro refusé');
  const b2 = await chromium.launch({ args: ['--deny-permission-prompts'] });
  const p2 = await (await b2.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p2.goto(base); await p2.click('[data-act="skip-test"]');
  await p2.goto(base + '#prononciation'); await p2.reload();
  await p2.locator('[data-act="rec-start"]').first().click(); await p2.click('.modal [data-act="rec-consent"]');
  await p2.waitForSelector('.rec .note-box.ko', { timeout: 8000 }).catch(() => {});
  const den = await p2.locator('.rec .note-box.ko').count() ? await p2.locator('.rec .note-box.ko').first().textContent() : '';
  ok(den.includes('continuer sans micro'), 'micro refusé ou absent : message clair et suite possible (« ' + den.trim().slice(0, 70) + '… »)');
  ok(await p2.locator('[data-act="say"]').count() > 0, 'micro refusé : l’écoute des modèles reste disponible');
  await b2.close();
  srv.close();
  console.log(`\n${pass} réussis, ${fail} échoués`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
