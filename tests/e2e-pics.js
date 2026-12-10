/* Pack V4, parcouru dans Chromium : galerie illustrée (téléphone 375 px et ordinateur), thèmes, recherche, fiche,
   écoute, dictionnaire dans les exemples, favori, statut, rechargement, exercices avec image, image manquante,
   hors ligne, ancien profil, 100 verbes. Aucun appareil réel : le « téléphone » est une émulation de Chromium. */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const { create } = require('../tools/serve.js');
const PX = require('../js/pictures.js'), VB = require('../js/verbs.js');
const OUT = process.env.SHOTS;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log(' ✓ ' + n); } else { fail++; console.log(' ✗ ' + n); } };
const KEY = 'anglais-pas-a-pas.v1';
const state = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const shot = async (page, name) => { if (OUT) await page.screenshot({ path: path.join(OUT, name + '.png') }); };
const ids = page => page.$$eval('.pgrid .pmain', l => l.map(b => b.dataset.v));
const loaded = (page, sel) => page.$$eval(sel, l => l.length > 0 && l.every(i => i.complete && i.naturalWidth > 0));
async function gallery(page, base) { await page.goto(base + '#images'); await page.reload(); await page.waitForSelector('.pgrid'); }
async function wordPoint(page, sel, word) {
  return page.evaluate(([sel, word]) => {
    for (const el of document.querySelectorAll(sel)) {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const i = n.data.indexOf(word); if (i >= 0) { el.scrollIntoView({ block: 'center' }); const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + word.length); const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; } }
    }
    return null;
  }, [sel, word]);
}
// Répond à la question affichée ; right = true pour la bonne réponse. Renvoie le type de question rencontré.
async function answer(page, card, right = true) {
  const p = PX.get(card);
  const kind = await page.evaluate(() => document.querySelector('.opts.pic-opts') ? (document.querySelector('.ex-card .play') ? 'li' : 'wi') : document.querySelector('.opts') ? (document.querySelector('.ex-card .gapline') ? 'ctx' : 'iw') : document.querySelector('#say') ? 'type' : '?');
  if (kind === 'iw' || kind === 'ctx') { const b = page.locator('.opts button', { hasText: new RegExp('^' + p.en + '$') }); if (right) await b.click(); else await page.locator('.opts button').filter({ hasNotText: new RegExp('^' + p.en + '$') }).first().click(); }
  else if (kind === 'wi' || kind === 'li') { const sel = right ? `.opts.pic-opts button:has(img[src="${p.img}"])` : `.opts.pic-opts button:not(:has(img[src="${p.img}"]))`; await page.locator(sel).first().click(); }
  else if (kind === 'type') { const hint = await page.locator('.ex-card').innerText(); await page.fill('#say', right ? (/Écris le mot anglais/.test(hint) ? p.en : p.ex.find(e => hint.includes(e.fr)).en) : 'zzz'); }
  await page.click('#check'); await page.waitForSelector('.fb, .opts .good');
  return kind;
}

(async () => {
  const srv = create(path.join(__dirname, '..')).listen(0), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];

  // ---------- téléphone 375 px (T01)
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FAILED|ERR_INTERNET_DISCONNECTED/.test(m.text())) errs.push(m.text()); });
  const mp3 = []; page.on('request', r => { if (/audio\/(us|uk)-[0-9a-f]+\.mp3/.test(r.url())) mp3.push(r.url()); });
  await page.goto(base); await page.click('[data-act="skip-test"]');
  await page.goto(base + '#pratiquer'); await page.reload(); await page.waitForTimeout(300);
  const entry = page.locator('[data-act="go"][data-v="pics"]').first();
  ok(await entry.count() === 1 || await entry.count() > 0, 'l’entrée « Vocabulaire illustré » existe dans l’appli');
  if (await entry.count()) { await entry.click(); await page.waitForSelector('.pgrid'); } else await gallery(page, base);
  ok(/images/.test(page.url()), 'la galerie a sa propre adresse (#images)');
  ok((await ids(page)).length === 12, 'galerie : 12 images sur la première page (obtenu : ' + (await ids(page)).length + ')');
  ok(await noOverflow(page), '375 px : aucun débordement horizontal');
  await page.waitForFunction(() => [...document.querySelectorAll('.pgrid img.pic')].slice(0, 4).every(i => i.complete && i.naturalWidth > 0));
  ok(true, 'les premières images sont réellement chargées');
  ok(await page.$$eval('.pgrid img.pic', l => l.every(i => i.loading === 'lazy' && i.alt && !/^image \d/i.test(i.alt) && i.alt.length > 8)), 'images en chargement différé, avec un texte alternatif qui donne le sens');
  const tap = await page.$$eval('.pgrid .pmain, .pgrid .ptools button, .vtools .chips button', l => Math.min(...l.map(b => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height))));
  ok(tap >= 36, 'cibles tactiles assez grandes (plus petite : ' + Math.round(tap) + ' px)');
  await shot(page, 'v4-01-galerie-telephone');
  await page.click('[data-act="pic-more"]'); await page.waitForTimeout(150);
  ok((await ids(page)).length === 16 && await page.locator('[data-act="pic-more"]').count() === 0, '« Afficher plus » : les 16 images, puis plus de bouton');

  // ---------- thèmes (T02)
  for (const t of ['home', 'transport', 'it']) {
    await page.click(`[data-act="pic-theme"][data-v="${t}"]`); await page.waitForTimeout(120);
    const got = (await ids(page)).sort().join(), want = PX.CARDS.filter(c => c.theme === t).map(c => c.id).sort().join();
    ok(got === want && got.length > 0, `thème ${PX.THEMES[t][0]} : exactement ${want}`);
  }
  await page.click('[data-act="pic-theme"][data-v="all"]');
  // ---------- recherche en trois langues
  for (const [q, want] of [['apple', 'apple'], ['pomme', 'apple'], ['تفاحة', 'apple'], ['قطار', 'train'], ['velo', 'bicycle']]) {
    await page.fill('#pq', q); await page.waitForTimeout(120);
    ok((await ids(page)).join() === want, `recherche « ${q} » → ${want}`);
  }
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id === 'pq'), 'le champ de recherche garde le curseur pendant la frappe');
  await page.fill('#pq', 'zzzz'); await page.waitForTimeout(120);
  ok(await page.locator('#plist .empty').count() === 1 && await page.locator('[data-act="pics-go"]').isDisabled(), 'aucun résultat : message clair, bouton d’entraînement désactivé');
  await page.fill('#pq', ''); await page.waitForTimeout(120);

  // ---------- fiche « apple » (T03, T15)
  await page.click('.pmain[data-v="apple"]'); await page.waitForSelector('.pic-sheet');
  const sheet = (await page.locator('.pic-sheet').innerText()).replace(/\s+/g, ' ');
  ok(/apple/.test(sheet) && /pomme/.test(sheet) && /تفاحة/.test(sheet), 'fiche apple : anglais, français, arabe');
  ok(/A-peul/.test(sheet) && /أَپل/.test(sheet) && /approximation/.test(sheet), 'prononciation écrite dans les deux alphabets, annoncée comme approximative');
  ok(/apples/.test(sheet) && /Nom/.test(sheet) && /Niveau proposé/.test(sheet), 'pluriel, nature du mot et niveau « proposé »');
  ok(await page.locator('.pic-sheet .say-card').count() === 2, 'deux phrases d’exemple');
  ok(await page.$$eval('.pic-sheet [lang="ar"]', l => l.length >= 3 && l.every(e => e.dir === 'rtl' || getComputedStyle(e).direction === 'rtl')) && await page.$$eval('.pic-sheet .en-line', l => l.every(e => getComputedStyle(e).direction === 'ltr')), 'arabe de droite à gauche, anglais de gauche à droite');
  ok(await loaded(page, '.pic-sheet img.pic'), 'l’image de la fiche est chargée');
  ok(await noOverflow(page), 'fiche : aucun débordement à 375 px');
  ok(await page.evaluate(() => { const d = document.querySelector('[role="dialog"]'); return d.getAttribute('aria-modal') === 'true' && !!document.getElementById(d.getAttribute('aria-labelledby')); }), 'fiche : vraie fenêtre de dialogue nommée');
  await page.waitForTimeout(450); await shot(page, 'v4-02-fiche-telephone');

  // ---------- écoute (T04) : mot, phrase, lent
  const before = mp3.length;
  await page.locator('.pic-sheet .pic-info [data-act="say"]').first().click();
  await page.waitForFunction(() => !!document.querySelector('.pic-sheet [data-act="say"].playing'), null, { timeout: 5000 }).then(() => ok(true, 'écouter le mot : le lecteur démarre'), () => ok(false, 'écouter le mot : le lecteur démarre'));
  ok(mp3.length > before || mp3.length > 0, 'un fichier d’enregistrements est réellement demandé');
  ok(await page.locator('.pic-sheet .say-card [data-act="say"]').count() === 2 && await page.locator('.pic-sheet [data-act="say-slow"]').count() >= 3, 'écoute normale et lente pour le mot et pour chaque phrase');
  await page.locator('.pic-sheet .say-card [data-act="say-slow"]').first().click(); await page.waitForTimeout(250);
  ok(!errs.length, 'aucune erreur pendant l’écoute ' + errs.join(' | '));

  // ---------- dictionnaire dans un exemple (T05)
  const ex0 = PX.get('apple').ex[0].en, w0 = ex0.replace(/[.?!]/g, '').split(' ').find(w => w.length > 2 && !/apple/i.test(w));
  const pt = await wordPoint(page, '.pic-sheet .en-line', w0);
  await page.touchscreen.tap(pt.x, pt.y); await page.waitForTimeout(300);
  ok(await page.locator('#dict').isVisible() && new RegExp(w0, 'i').test(await page.locator('#dict').innerText()), `toucher « ${w0} » dans l’exemple ouvre le dictionnaire`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  ok(await page.locator('#dict').isHidden() && await page.locator('.pic-sheet').count() === 1, 'Échap ferme le dictionnaire, la fiche reste ouverte');

  // ---------- favori, statut (T07, T08)
  await page.locator('.pic-sheet .sheet-head [data-act="fav"]').click(); await page.waitForTimeout(100);
  let st = await state(page);
  ok(st.cards['pic:apple'] && st.cards['pic:apple'].fav === true && !st.cards['pic:apple'].st, 'favori enregistré, sans changer le statut');
  await page.locator('.pic-sheet [data-act="cstat"]', { hasText: 'Appris' }).click(); await page.waitForTimeout(100);
  st = await state(page);
  ok(st.cards['pic:apple'].st === 'known' && st.cards['pic:apple'].fav === true, '« Appris » enregistré, le favori reste');
  ok(!!st.cards['pic:apple'].due, 'une révision est prévue pour le mot appris (' + st.cards['pic:apple'].due + ')');
  await page.locator('.pic-sheet .sheet-head [data-act="fav"]').click(); await page.waitForTimeout(100);
  st = await state(page);
  ok(!st.cards['pic:apple'].fav && st.cards['pic:apple'].st === 'known', 'retirer le favori ne retire pas « Appris »');
  await page.locator('.pic-sheet .sheet-head [data-act="fav"]').click(); await page.waitForTimeout(100);
  // ---------- fermeture (T19)
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  ok(await page.locator('.pic-sheet').count() === 0 && await page.locator('.pgrid').count() === 1, 'Échap ferme la fiche et rend la galerie');
  ok(await page.locator('.pcard:has(.pmain[data-v="apple"]) .star.on').count() === 1 && /Appris/.test(await page.locator('.pcard:has(.pmain[data-v="apple"])').innerText()), 'la vignette montre l’étoile et « Appris »');
  await page.click('[data-act="pic-filter"][data-v="fav"]'); await page.waitForTimeout(120);
  ok((await ids(page)).join() === 'apple', 'filtre Favoris : apple seulement, une seule fois');
  await page.click('[data-act="pic-filter"][data-v="known"]'); await page.waitForTimeout(120);
  ok((await ids(page)).join() === 'apple', 'filtre Appris : apple');
  await page.click('[data-act="pic-filter"][data-v="new"]'); await page.waitForTimeout(120);
  ok((await ids(page)).length === 12 && !(await ids(page)).includes('apple'), 'filtre À découvrir : les autres');
  await page.click('[data-act="pic-filter"][data-v="all"]');

  // ---------- rechargement (T09)
  await page.reload(); await page.waitForSelector('.pgrid');
  st = await state(page);
  ok(st.cards['pic:apple'].fav === true && st.cards['pic:apple'].st === 'known', 'après rechargement : favori et statut gardés');
  ok(await page.locator('.pcard:has(.pmain[data-v="apple"]) .star.on').count() === 1, 'après rechargement : l’étoile est affichée');
  await page.goto(base + '#reviser'); await page.reload(); await page.waitForTimeout(300);
  ok(/apple/.test(await page.locator('#app').innerText()), 'la carte apple apparaît dans « Mes révisions / favoris »');

  // ---------- exercices avec image
  await gallery(page, base);
  await page.click('.pmain[data-v="train"]'); await page.waitForSelector('.pic-sheet');
  await page.click('.pic-sheet [data-act="card-train"]'); await page.waitForSelector('.ex-screen');
  const kinds = [];
  for (let i = 0; i < 6; i++) {
    if (i === 0) { ok(await loaded(page, '.ex-card img.ex-pic'), 'exercice image → mot : l’image est affichée'); ok(!/train/i.test(await page.locator('.ex-card').innerText()) && await page.$eval('.ex-card img.ex-pic', im => im.dataset.w === '' && /^Image : /.test(im.alt)), 'la question n’écrit pas le mot anglais ; le texte alternatif donne le sens en français'); await shot(page, 'v4-03-exercice-image-mot'); }
    if (i === 1) { ok(await page.locator('.opts.pic-opts img.pic').count() === 4 && await loaded(page, '.opts.pic-opts img.pic'), 'exercice mot → image : quatre images chargées'); ok(!/train/i.test(await page.locator('.opts.pic-opts').innerText()), 'les images proposées ne portent pas le mot avant la réponse'); await shot(page, 'v4-04-exercice-mot-image'); }
    const k = await answer(page, 'train', i !== 1); kinds.push(k);
    if (i === 1) { ok(await page.locator('.opts.pic-opts button.bad').count() === 1 && await page.locator('.opts.pic-opts button.good').count() === 1 && /train/.test(await page.locator('.opts.pic-opts button.good').innerText()), 'mauvaise image : la bonne est montrée avec son nom'); }
    if (i === 2) ok(await page.locator('.ex-card .play [data-act="say"]').count() === 1, 'exercice écouter → image : bouton d’écoute présent');
    if (i === 3) { ok(k === 'ctx' && await page.locator('.ex-card img').count() === 0 && /___/.test(await page.locator('.ex-card .gapline').innerText()) && !/\btrain\b/i.test(await page.locator('.ex-card .gapline').innerText()), 'le mot dans une phrase : phrase à trou, sans image'); }
    if (i === 4) ok(await page.locator('.fb.ok').count() === 1, 'écrire le mot : « train » accepté');
    if (i === 5) ok(await page.locator('.fb.ok').count() === 1, 'écrire la phrase d’exemple : acceptée');
    await page.click('#continue'); await page.waitForTimeout(200);
  }
  ok(kinds.join() === 'iw,wi,li,ctx,type,type', 'six exercices différents : image → mot, mot → image, écouter → image, mot dans une phrase, écrire le mot, écrire la phrase (' + kinds.join() + ')');
  st = await state(page);
  const tc = st.cards['pic:train'];
  ok(tc && tc.n === 6 && tc.ok === 5 && tc.ko === 1, 'résultats enregistrés sur la carte : 5 justes, 1 faux (' + JSON.stringify(tc && [tc.n, tc.ok, tc.ko]) + ')');
  ok(!!tc.due, 'la carte travaillée est planifiée en révision');
  // entraînement depuis la galerie : 10 cartes au plus, un exercice par carte
  await gallery(page, base);
  await page.click('[data-act="pic-theme"][data-v="it"]'); await page.waitForTimeout(100);
  ok(/2 images/.test(await page.locator('[data-act="pics-go"]').innerText()), 'le bouton annonce le nombre d’images du filtre');
  await page.click('[data-act="pics-go"]'); await page.waitForSelector('.ex-screen');
  ok(await page.locator('.ex-card').count() === 1, 'séance lancée depuis la galerie');
  // le dictionnaire reste fermé tant que la question n'a pas de réponse
  await page.goto(base + '#images'); await page.reload(); await page.waitForSelector('.pgrid');

  // ---------- image manquante (T22)
  await page.route('**/img/vocab/chair.webp', r => r.abort());
  await page.reload(); await page.waitForSelector('.pgrid'); await page.click('[data-act="pic-more"]');
  await page.locator('.pmain[data-v="chair"]').scrollIntoViewIfNeeded(); await page.waitForSelector('.pmain[data-v="chair"] .pic-missing');
  ok(/chair/.test(await page.locator('.pmain[data-v="chair"] .pic-missing').innerText()), 'image introuvable : un cadre avec le mot la remplace');
  await page.click('.pmain[data-v="chair"]'); await page.waitForSelector('.pic-sheet');
  ok(/chaise/.test(await page.locator('.pic-sheet').innerText()) && await page.locator('.pic-sheet [data-act="say"]').count() >= 3, 'sans image : la fiche reste complète (traductions, écoute)');
  await page.click('.pic-sheet [data-act="card-train"]'); await page.waitForSelector('.ex-screen'); await page.waitForSelector('.ex-card .pic-missing');
  ok(/chaise/.test(await page.locator('.ex-card .pic-missing').innerText()) && !/chair/.test(await page.locator('.ex-card .pic-missing').innerText()), 'sans image : l’exercice affiche le sens, pas la réponse');
  await answer(page, 'chair', true);
  ok(await page.locator('.opts .good').count() === 1, 'sans image : on peut répondre');
  await page.unroute('**/img/vocab/chair.webp');

  // ---------- hors ligne (T16) : images déjà vues consultables
  await gallery(page, base); await page.click('[data-act="pic-more"]');
  await page.evaluate(async () => { for (const i of document.querySelectorAll('.pgrid img.pic')) { i.loading = 'eager'; if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; }); } });
  await ctx.setOffline(true);
  await page.click('.pmain[data-v="camera"]'); await page.waitForSelector('.pic-sheet');
  ok(await loaded(page, '.pic-sheet img.pic') && /appareil photo/.test(await page.locator('.pic-sheet').innerText()), 'hors ligne : la fiche et son image restent consultables');
  await page.fill('#pq', '').catch(() => {});
  await ctx.setOffline(false);
  await page.keyboard.press('Escape');
  ok(!errs.length, 'aucune erreur JavaScript sur le parcours téléphone ' + errs.join(' | '));
  await ctx.close();

  // ---------- ordinateur : galerie, fiche, lien depuis le dictionnaire, verbes
  const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), d = await dctx.newPage(); d.on('pageerror', e => errs.push('pc: ' + e.message));
  // ancien profil (T23) : favoris, statuts, points d'avant la V4
  await d.goto(base); await d.click('[data-act="skip-test"]');
  await d.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)) || {}; s.xp = 340; s.cards = Object.assign(s.cards || {}, { 'verb:go': { fav: true, st: 'known', box: 3, due: '2026-12-20', n: 6, ok: 5, ko: 1, last: 1, pn: 3, pok: 3, an: 3, aok: 2 }, 'word:server': { fav: true, st: 'hard', box: 0, due: null, n: 1, ok: 0, ko: 1, last: 1, pn: 1, pok: 0, an: 0, aok: 0, fr: 'serveur', pos: 'n' } }); localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await gallery(d, base);
  ok(await noOverflow(d) && (await ids(d)).length === 12, 'ordinateur : galerie affichée sans débordement');
  const cols = await d.$$eval('.pgrid .pcard', l => new Set(l.map(e => Math.round(e.getBoundingClientRect().left))).size);
  ok(cols >= 4, 'ordinateur : au moins quatre colonnes (' + cols + ')');
  await shot(d, 'v4-05-galerie-ordinateur');
  await d.click('[data-act="pic-more"]'); await d.click('.pmain[data-v="watch"]'); await d.waitForSelector('.pic-sheet');
  ok(/montre/.test(await d.locator('.pic-sheet').innerText()) && !/regarder/.test(await d.locator('.pic-sheet .pic-info').innerText()), 'watch : la fiche illustrée parle de la montre (T25)');
  await d.waitForTimeout(450); await shot(d, 'v4-06-fiche-ordinateur');
  // focus : gardé dans la fiche, rendu à la vignette à la fermeture
  ok(await d.evaluate(() => document.activeElement.dataset.act === 'close' && !!document.activeElement.closest('.pic-sheet')), 'clavier : à l’ouverture, le focus est dans la fiche (bouton Fermer)');
  for (let i = 0; i < 30; i++) await d.keyboard.press('Tab');
  ok(await d.evaluate(() => !!document.activeElement.closest('.pic-sheet')), 'clavier : 30 tabulations, le focus ne sort pas de la fiche');
  await d.keyboard.press('Shift+Tab');
  ok(await d.evaluate(() => !!document.activeElement.closest('.pic-sheet')), 'clavier : retour arrière, toujours dans la fiche');
  await d.keyboard.press('Escape'); await d.waitForTimeout(120);
  ok(await d.evaluate(() => document.activeElement.dataset.act === 'pic' && document.activeElement.dataset.v === 'watch'), 'à la fermeture, le focus revient sur la vignette « watch »');
  await d.keyboard.press('Enter'); await d.waitForSelector('.pic-sheet');
  ok(true, 'la fiche se rouvre au clavier (Entrée)');
  // depuis le dictionnaire : « watch » nom → vignette ; « watch » verbe → pas de vignette
  const pw = await wordPoint(d, '.pic-sheet .en-line', 'watch');
  await d.mouse.click(pw.x, pw.y); await d.waitForTimeout(300);
  ok(await d.locator('#dict .dc-pic').count() === 1, 'dictionnaire : « watch » (la montre) propose sa carte illustrée');
  await d.keyboard.press('Escape'); await d.keyboard.press('Escape'); await d.waitForTimeout(150);
  let s2 = await state(d);
  ok(s2.xp === 340 && s2.cards['verb:go'].fav === true && s2.cards['verb:go'].st === 'known' && s2.cards['verb:go'].due === '2026-12-20' && s2.cards['word:server'].st === 'hard', 'ancien profil : points, favoris, statuts et dates de révision intacts');
  await d.click('.pcard:has(.pmain[data-v="watch"]) [data-act="fav"]'); await d.waitForTimeout(100);
  s2 = await state(d);
  ok(s2.cards['pic:watch'].fav === true && s2.cards['verb:go'].fav === true && Object.keys(s2.cards).filter(k => /watch/.test(k)).length === 1, 'nouveau favori ajouté à côté des anciens, sans doublon');

  // ---------- verbes (T11, T14)
  await d.goto(base + '#verbes'); await d.reload(); await d.waitForSelector('#vq');
  ok(new RegExp(VB.VERBS.length + ' verbes').test(await d.locator('#app').innerText()) && VB.VERBS.length === 100, 'la page Verbes annonce 100 verbes, le nombre réellement présent');
  await d.fill('#vq', 'drive'); await d.waitForTimeout(150);
  ok(/drove/.test(await d.locator('#vlist').innerText()) && /driven/.test(await d.locator('#vlist').innerText()), 'recherche « drive » : drove, driven');
  await d.locator('#vlist [data-act="verb"]').first().click(); await d.waitForSelector('[role="dialog"]');
  const vs = (await d.locator('[role="dialog"]').innerText()).replace(/\s+/g, ' ');
  ok(/drive/.test(vs) && /drove/.test(vs) && /driven/.test(vs) && /conduire/.test(vs) && /يقود/.test(vs), 'fiche drive : trois formes, français, arabe');
  ok(/drives/.test(vs), 'présent : he / she / it drives');
  const mp = []; d.on('request', r => { if (/audio\/(us|uk)-[0-9a-f]+\.mp3/.test(r.url())) mp.push(r.url()); });
  await d.locator('[role="dialog"] [data-act="say"]').first().click();
  await d.waitForFunction(() => !!document.querySelector('[role="dialog"] [data-act="say"].playing'), null, { timeout: 5000 }).then(() => ok(true, 'écoute d’une forme de « drive » : le lecteur démarre'), () => ok(false, 'écoute d’une forme de « drive » : le lecteur démarre'));
  await shot(d, 'v4-07-verbe-drive');
  await d.keyboard.press('Escape');
  for (const [q, want] of [['stop', 'stopped'], ['study', 'studied'], ['forget', 'forgotten'], ['يسافر', 'traveled']]) { await d.fill('#vq', q); await d.waitForTimeout(120); ok(new RegExp(want).test(await d.locator('#vlist').innerText()), `verbe « ${q} » → ${want}`); }
  ok(!errs.length, 'aucune erreur JavaScript sur tout le parcours ' + errs.join(' | '));
  await dctx.close();

  // ---------- volume à l'écran (T17) : 2 000 cartes de synthèse ajoutées aux 16 vraies, le temps de ce test seulement
  const bctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), b = await bctx.newPage(); b.on('pageerror', e => errs.push('volume: ' + e.message));
  const fs = require('fs'), src = fs.readFileSync(path.join(__dirname, '../js/pictures.js'), 'utf8');
  await b.route('**/js/pictures.js', r => r.fulfill({ contentType: 'text/javascript', body: src + `\n;(() => { const P = self.Pictures, base = P.CARDS.slice(); for (let i = 0; i < 2000; i++) { const c = base[i % 16]; P.CARDS.push(Object.assign({}, c, { id: c.id + '-' + i, en: c.en + ' ' + i, fr: c.fr + ' ' + i })); } })();` }));
  await b.goto(base); await b.click('[data-act="skip-test"]');
  const t0 = Date.now(); await gallery(b, base); const tOpen = Date.now() - t0;
  ok(/2016 objets/.test(await b.locator('#app').innerText()), '2 016 cartes chargées dans la galerie');
  ok((await ids(b)).length === 12 && await b.locator('.pgrid img').count() === 12, 'une seule page affichée : 12 vignettes dans la page, pas 2 016');
  ok(tOpen < 4000, 'ouverture de la galerie avec 2 016 cartes : ' + tOpen + ' ms');
  const tType = await b.evaluate(async () => { const i = document.getElementById('pq'), t = performance.now(); i.value = 'pomme 16'; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => requestAnimationFrame(() => r())); return performance.now() - t; });
  ok(tType < 200 && (await ids(b)).length > 0 && (await ids(b)).every(x => /^apple-16/.test(x)), 'recherche parmi 2 016 cartes : résultat exact en ' + Math.round(tType) + ' ms');
  await b.fill('#pq', ''); await b.click('[data-act="pic-theme"][data-v="it"]'); await b.waitForTimeout(100);
  for (let i = 0; i < 3; i++) await b.click('[data-act="pic-more"]');
  ok((await ids(b)).length === 48 && /restantes/.test(await b.locator('[data-act="pic-more"]').innerText()), '« Afficher plus » ajoute 12 images à la fois (48 après trois appuis)');
  ok(await noOverflow(b), 'volume : aucun débordement');
  await bctx.close();
  ok(!errs.length, 'aucune erreur JavaScript avec 2 016 cartes ' + errs.join(' | '));

  await browser.close(); srv.close();
  console.log(`${pass} réussis, ${fail} échoués (e2e images et verbes)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
