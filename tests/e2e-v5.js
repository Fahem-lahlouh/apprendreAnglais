/* Pack V5, parcouru dans Chromium, en format iPhone (émulation « iPhone 13 », 390 px) et sur ordinateur (1280 px) :
   A. accent US / UK : réglage, application sans rechargement, comparaison, aide écrite, repli annoncé honnêtement ;
   B. mots par niveau : filtres, fiche, écoute, favori, révision, rechargement, pas de doublon ;
   C. vidéos : mots-clés, lecture, résumé écrit, retour, micro (autorisé, refusé, absent), réécoute, suivi, pannes.
   Limites : aucun appareil réel. Le micro et les voix du navigateur sont simulés ; l'accent réellement entendu
   ne peut pas être prouvé par un test automatique (on vérifie quelle voix est demandée et annoncée). */
'use strict';
const { chromium, devices } = require('playwright');
const path = require('path');
const { create } = require('../tools/serve.js');
const CT = require('../js/catalog.js'), VD = require('../js/videos.js');
const OUT = process.env.SHOTS;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log(' ✓ ' + n); } else { fail++; console.log(' ✗ ' + n); } };
const KEY = 'anglais-pas-a-pas.v1';
const state = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const shot = async (page, name, full) => { if (OUT) { await page.waitForTimeout(350); await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: !!full }); } };
const last = page => page.evaluate(() => window.AppAudio.last());
const said = async (page, sel) => { await page.locator(sel).first().click(); await page.waitForFunction(() => { const s = window.AppAudio.state(); return s.playing || (window.AppAudio.last() && !s.loading); }, null, { timeout: 8000 }); await page.waitForTimeout(120); return last(page); };
const FAKE_SYNTH = voices => `(() => { const voices = ${JSON.stringify(voices)}; window.__spoken = [];
  const s = { speaking: false, pending: false, paused: false, getVoices: () => voices, addEventListener() {}, removeEventListener() {}, cancel() {}, resume() {},
    speak(u) { window.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.name }); setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 200); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; })();`;
// Dictée vocale simulée : mode 'ok' (rend un texte), 'denied' (permission refusée).
const FAKE_SR = mode => `(() => { window.__sr = { started: 0, lang: '' };
  window.SpeechRecognition = function () { const r = this; r.start = () => { window.__sr.started++; window.__sr.lang = r.lang;
      setTimeout(() => { if (${JSON.stringify(mode)} === 'denied') { r.onerror && r.onerror({ error: 'not-allowed' }); return; }
        r.onresult && r.onresult({ results: [Object.assign([{ transcript: 'She could not find her keys yesterday. Her brother called and said check the kitchen.' }], { isFinal: true })] }); }, 150); };
    r.stop = () => setTimeout(() => r.onend && r.onend(), 30); r.abort = () => {}; }; })();`;
async function fresh(browser, opts, init = []) {
  const ctx = await browser.newContext(opts); for (const i of init) await ctx.addInitScript(i);
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FAILED|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  return { ctx, page, errs };
}
const start = async (page, base, hash) => { await page.goto(base); await page.click('[data-act="skip-test"]'); await page.goto(base + '#' + hash); await page.reload(); };
const openSettings = async (page, base) => { await page.goto(base + '#profil'); await page.reload(); await page.click('details.settings summary'); await page.waitForSelector('#accent-set', { state: 'visible' }); };
const watchAll = async page => { await page.waitForFunction(() => { const v = document.getElementById('vplayer'); return v && v.readyState >= 2; }, null, { timeout: 15000 }); await page.$eval('#vplayer', v => { v.muted = true; v.currentTime = Math.max(0, v.duration - 1.6); return v.play(); }); await page.waitForFunction(() => !document.getElementById('vnext').disabled, null, { timeout: 10000 }); };

(async () => {
  const srv = create(path.join(__dirname, '..')).listen(0), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const PHONE = Object.assign({}, devices['iPhone 13']), DESK = { viewport: { width: 1280, height: 800 } };

  for (const [dev, opts] of [['iphone', PHONE], ['ordi', DESK]]) {
    console.log(`\n=== ${dev} ===`);
    // ---------- A. accent
    let { ctx, page, errs } = await fresh(browser, opts);
    await start(page, base, 'profil'); await openSettings(page, base);
    ok(await page.$eval('[data-act="set-accent"][data-v="us"]', b => b.getAttribute('aria-pressed')) === 'true', `${dev} ACC : américain par défaut`);
    ok(/Américain \(US\)/.test(await page.textContent('#accent-set')) && /Britannique \(UK\)/.test(await page.textContent('#accent-set')), `${dev} ACC : les deux choix sont nommés clairement`);
    let r = await said(page, '#accent-set [data-act="say"][data-text="water"]');
    ok(r && r.engine === 'file' && r.played === 'us', `${dev} ACC-01 : water lu avec l’enregistrement américain (${r && r.engine}/${r && r.played})`);
    const usVoice = await page.textContent('#acc-voice');
    ok(/Kristin/.test(usVoice), `${dev} ACC : la voix utilisée est indiquée (${usVoice.trim().slice(0, 60)}…)`);
    await shot(page, `v5-${dev}-01-accent-us`);
    // changement sans rechargement, le son en cours s'arrête
    await page.locator('#accent-set [data-act="say"][data-text="schedule"]').click();
    await page.click('[data-act="set-accent"][data-v="uk"]');
    ok(await page.evaluate(() => !window.AppAudio.state().playing), `${dev} ACC : changer d’accent coupe le son en cours`);
    ok((await state(page)).accent === 'uk', `${dev} ACC-02 : choix britannique enregistré`);
    r = await said(page, '#accent-set [data-act="say"][data-text="water"]');
    ok(r && r.engine === 'file' && r.played === 'uk', `${dev} ACC-02 : water lu avec l’enregistrement britannique, sans recharger la page`);
    ok(/Cori/.test(await page.textContent('#acc-voice')), `${dev} ACC : la voix britannique est indiquée`);
    for (const w of ['schedule', "can't", 'tomato', 'work']) { r = await said(page, `#accent-set [data-act="say"][data-text="${w}"]`); ok(r && r.played === 'uk' && r.text === w, `${dev} ACC : ${w} en britannique`); }
    // comparer : deux vraies lectures différentes
    const cmp = page.locator('#accent-set [data-act="cmp"]');
    ok(await cmp.count() === 2, `${dev} ACC-03 : deux boutons de comparaison US / UK`);
    const a = await said(page, '#accent-set [data-act="cmp"][data-acc="us"]'), b = await said(page, '#accent-set [data-act="cmp"][data-acc="uk"]');
    ok(a.played === 'us' && b.played === 'uk' && a.engine === 'file' && b.engine === 'file', `${dev} ACC-03 : comparer joue bien les deux enregistrements (US puis UK)`);
    await shot(page, `v5-${dev}-02-accent-uk`);
    // persistance + application ailleurs
    await page.reload(); ok((await state(page)).accent === 'uk', `${dev} ACC-05 : l’accent reste après rechargement`);
    await page.goto(base + '#mots'); await page.reload(); await page.waitForSelector('#clist');
    await page.fill('#cq', 'water'); await page.click('[data-act="cat"][data-v="water|n"]'); await page.waitForSelector('.cat-sheet');
    ok(/Prononciation britannique/.test(await page.textContent('.cat-sheet')), `${dev} ACC-04 : fiche de water, aide écrite britannique annoncée`);
    const ukHelp = await page.textContent('.cat-sheet');
    r = await said(page, '.cat-sheet .say-tools [data-act="say"]'); ok(r.played === 'uk', `${dev} ACC : la fiche du catalogue lit en britannique`);
    ok(await page.locator('.cat-sheet [data-act="cmp"]').count() === 2, `${dev} ACC : comparaison disponible sur la fiche`);
    await page.click('.cat-sheet [data-act="close"]');
    await page.goto(base + '#verbes'); await page.reload(); await page.waitForSelector('[data-act="verb"]'); await page.locator('[data-act="verb"][data-v="work"]').first().click(); await page.waitForSelector('.modal');
    r = await said(page, '.modal [data-act="say"], .modal [data-act="say-word"]'); ok(r.played === 'uk', `${dev} ACC : la fiche d’un verbe lit en britannique`);
    await page.click('.modal [data-act="close"]');
    await page.goto(base + '#images'); await page.reload(); await page.waitForSelector('.pgrid');
    r = await said(page, '.pgrid [data-act="say"]'); ok(r.played === 'uk', `${dev} ACC : le vocabulaire illustré lit en britannique`);
    // retour US : l'aide écrite change
    await openSettings(page, base); await page.click('[data-act="set-accent"][data-v="us"]');
    await page.goto(base + '#mots'); await page.reload(); await page.fill('#cq', 'water'); await page.click('[data-act="cat"][data-v="water|n"]'); await page.waitForSelector('.cat-sheet');
    const usHelp = await page.textContent('.cat-sheet');
    ok(!/Prononciation britannique/.test(usHelp) && usHelp !== ukHelp, `${dev} ACC-04 : l’aide écrite de water change en repassant en américain`);
    await page.click('.cat-sheet [data-act="close"]'); await page.fill('#cq', 'work'); await page.click('[data-act="cat"][data-v="work|v"]'); await page.waitForSelector('.cat-sheet');
    ok(!/Prononciation britannique/.test(await page.textContent('.cat-sheet')), `${dev} ACC : work, aucune différence écrite annoncée`);
    ok(await noOverflow(page), `${dev} ACC : aucun débordement horizontal`);
    ok(!errs.length, `${dev} ACC : aucune erreur console (${errs.join(' | ')})`);
    await ctx.close();

    // ACC-06 : voix britannique absente de l'appareil et enregistrements injoignables → repli annoncé
    ({ ctx, page, errs } = await fresh(browser, opts, [FAKE_SYNTH([{ name: 'Fake US', lang: 'en-US', localService: true, voiceURI: 'us' }])]));
    await page.route('**/audio/*.mp3', x => x.abort());
    await start(page, base, 'profil'); await openSettings(page, base); await page.click('[data-act="set-accent"][data-v="uk"]');
    ok(/pas de voix britannique/.test(await page.textContent('#acc-voice')), `${dev} ACC-06 : « pas de voix britannique sur cet appareil » affiché dans les réglages`);
    await page.locator('#accent-set [data-act="say"][data-text="water"]').click();
    await page.waitForSelector('#accent-note', { timeout: 8000 }).catch(() => {});
    const note = await page.$('#accent-note') ? await page.textContent('#accent-note') : '';
    ok(/Voix britannique indisponible/.test(note) && /américaine/.test(note), `${dev} ACC-06 : repli annoncé honnêtement (${note.trim().slice(0, 90)})`);
    r = await last(page); ok(r && r.engine === 'browser' && r.played === 'us', `${dev} ACC-06 : le lecteur sait qu’il a joué une voix américaine`);
    await shot(page, `v5-${dev}-03-accent-repli`);
    await ctx.close();

    // ---------- B. mots par niveau
    ({ ctx, page, errs } = await fresh(browser, opts));
    await start(page, base, 'pratiquer');
    await page.click('[data-act="go"][data-v="cat"]'); await page.waitForSelector('#clist');
    ok(/#mots$/.test(page.url()), `${dev} LEX : l’écran a son adresse (#mots)`);
    ok(new RegExp(CT.ENTRIES.length + ' mot').test(await page.textContent('#ccount')), `${dev} LEX : ${CT.ENTRIES.length} mots annoncés, tous filtres ouverts`);
    ok(await page.locator('#clist .crow').count() === 30, `${dev} LEX : 30 mots sur la première page`);
    await shot(page, `v5-${dev}-04-niveaux`);
    const pickF = async (k, v) => page.click(`[data-act="cat-f"][data-k="${k}"][data-v="${v}"]`);
    const rows = () => page.$$eval('#clist [data-act="cat"]', l => l.map(b => b.dataset.v));
    const expectSet = async (f, name) => { const want = CT.search(f).map(e => e.id), got = await rows(); ok(want.length > 0 && got.length === Math.min(30, want.length) && got.every((id, i) => id === want[i]), `${dev} ${name} : ${want.length} mots, liste exacte`); };
    await pickF('l', 'A1'); await pickF('p', 'adv'); await expectSet({ level: 'A1', pos: 'adv' }, 'LEX-01 A1 + adverbes');
    await shot(page, `v5-${dev}-05-a1-adverbes`);
    await pickF('l', 'B1'); await pickF('p', 'adj'); await expectSet({ level: 'B1', pos: 'adj' }, 'LEX-02 B1 + adjectifs');
    await pickF('l', 'A2'); await pickF('p', 'v'); await expectSet({ level: 'A2', pos: 'v' }, 'LEX-03 A2 + verbes');
    await page.click('[data-act="cat-more"]'); ok((await rows()).length > 30, `${dev} LEX : « afficher plus » ajoute des mots`);
    await pickF('l', 'all'); await pickF('p', 'all'); await page.selectOption('.cat-pick[data-k="t"]', 'it'); await expectSet({ topic: 'it' }, 'LEX-04 thème Travail IT');
    await page.selectOption('.cat-pick[data-k="t"]', 'all');
    for (const l of ['B2', 'C1']) { await pickF('l', l); await expectSet({ level: l }, `LEX niveau ${l}`); }
    await pickF('l', 'all'); await pickF('p', 'expr'); await expectSet({ pos: 'expr' }, 'LEX expressions'); await pickF('p', 'conj'); await expectSet({ pos: 'conj' }, 'LEX connecteurs'); await pickF('p', 'prep'); await expectSet({ pos: 'prep' }, 'LEX prépositions'); await pickF('p', 'n'); await expectSet({ pos: 'n' }, 'LEX noms');
    await pickF('p', 'all'); await page.selectOption('.cat-pick[data-k="s"]', 'az'); await expectSet({ sort: 'az' }, 'LEX tri alphabétique'); await page.selectOption('.cat-pick[data-k="s"]', 'level');
    await page.fill('#cq', 'souvent'); ok((await rows()).includes('often|adv'), `${dev} LEX : recherche en français`);
    await page.fill('#cq', 'كثير'); ok((await rows()).includes('often|adv'), `${dev} LEX : recherche en arabe`);
    await page.fill('#cq', 'qzqz'); ok(/Aucun mot/.test(await page.textContent('#clist')) && await page.$eval('#ctrain', b => b.disabled), `${dev} LEX : état vide expliqué, entraînement désactivé`);
    // work : deux sens distincts (LEX-05)
    await page.fill('#cq', 'work'); const ws = await rows();
    ok(ws.includes('work|v') && ws.includes('work|n'), `${dev} LEX-05 : work apparaît comme verbe et comme nom`);
    await page.click('[data-act="cat"][data-v="work|n"]'); await page.waitForSelector('.cat-sheet');
    let sheet = await page.textContent('.cat-sheet');
    ok(/Nom/.test(sheet) && /travail/.test(sheet) && /Niveau proposé A1/.test(sheet) && /Même mot, autre nature/.test(sheet), `${dev} LEX-05 : fiche du nom, avec renvoi vers le verbe`);
    await page.click('.cat-sheet [data-act="cat"][data-v="work|v"]'); await page.waitForFunction(() => /Verbe/.test(document.querySelector('.cat-sheet .tags').textContent));
    sheet = await page.textContent('.cat-sheet'); ok(/travailler/.test(sheet) && /Conjugaison/.test(sheet), `${dev} LEX-05 : fiche du verbe, avec lien vers la conjugaison`);
    await page.click('.cat-sheet [data-act="close"]');
    // fiche, écoute, favori, statut, révision
    await page.fill('#cq', 'often'); await page.click('[data-act="cat"][data-v="often|adv"]'); await page.waitForSelector('.cat-sheet');
    sheet = await page.textContent('.cat-sheet');
    ok(/souvent/.test(sheet) && /I often take the bus\./.test(sheet) && /Je prends souvent le bus\./.test(sheet) && /كثيرًا/.test(sheet), `${dev} LEX : fiche complète (sens, exemple, français, arabe)`);
    ok(/proposé par l’appli/.test(sheet), `${dev} LEX : le niveau est annoncé comme une proposition`);
    await shot(page, `v5-${dev}-06-fiche-often`);
    // L'enregistrement américain de « often » seul a été retiré par le contrôle de retranscription : pas de comparaison trompeuse sur cette fiche.
    ok(await page.locator('.cat-sheet [data-act="cmp"]').count() === 0, `${dev} LEX : pas de bouton « Comparer » quand une des deux voix manque (often)`);
    r = await said(page, '.cat-sheet .say-card [data-act="say"]'); ok(r.engine === 'file' && r.text === 'I often take the bus.', `${dev} LEX : écoute de l’exemple`);
    await page.click('.cat-sheet [data-act="close"]'); await page.fill('#cq', 'usually'); await page.click('[data-act="cat"][data-v="usually|adv"]'); await page.waitForSelector('.cat-sheet');
    r = await said(page, '.cat-sheet .say-tools [data-act="say"]'); ok(r.engine === 'file' && r.text === 'usually', `${dev} LEX : écoute du mot (enregistrement)`);
    ok(await page.locator('.cat-sheet [data-act="cmp"]').count() === 2, `${dev} LEX : « Comparer » présent quand les deux voix existent (usually)`);
    await page.click('.cat-sheet [data-act="close"]'); await page.fill('#cq', 'often'); await page.click('[data-act="cat"][data-v="often|adv"]'); await page.waitForSelector('.cat-sheet');
    await page.click('.cat-sheet [data-act="fav"]'); await page.click('.cat-sheet [data-act="cstat"][data-v="hard"]');
    ok(await page.$eval('.cat-sheet [data-act="card-add"]', b => b.getAttribute('aria-pressed')) === 'true', `${dev} LEX : « difficile » met le mot dans les révisions`);
    let S = await state(page); const card = CT.get('often|adv').card;
    ok(S.cards[card] && S.cards[card].fav && S.cards[card].st === 'hard' && S.cards[card].due, `${dev} LEX : favori, « difficile » et révision enregistrés sur ${card}`);
    await page.click('.cat-sheet [data-act="close"]'); await page.fill('#cq', '');
    await page.selectOption('.cat-pick[data-k="f"]', 'fav'); ok((await rows()).join() === 'often|adv', `${dev} LEX : filtre Favoris`);
    await page.selectOption('.cat-pick[data-k="f"]', 'hard'); ok((await rows()).join() === 'often|adv', `${dev} LEX : filtre Difficile`);
    await page.selectOption('.cat-pick[data-k="f"]', 'due'); ok((await rows()).includes('often|adv'), `${dev} LEX : filtre À réviser`);
    await page.reload(); await page.waitForSelector('#clist');
    ok((await rows()).includes('often|adv') && await page.$eval('.cat-pick[data-k="f"]', s => s.value) === 'due', `${dev} LEX : filtres et progression conservés après rechargement`);
    await page.selectOption('.cat-pick[data-k="f"]', 'all');
    // la même carte ailleurs : révisions (LEX-06, pas de doublon)
    await page.goto(base + '#reviser'); await page.reload(); await page.waitForTimeout(300);
    const rev = await page.textContent('#app, body'); ok((rev.match(/often/g) || []).length >= 1, `${dev} LEX-06 : often apparaît dans Réviser`);
    S = await state(page); ok(Object.keys(S.cards).filter(k => /often/.test(k)).length === 1, `${dev} LEX-06 : une seule carte pour often`);
    // s'entraîner depuis la fiche
    await page.goto(base + '#mots'); await page.reload(); await page.fill('#cq', 'often'); await page.click('[data-act="cat"][data-v="often|adv"]'); await page.click('.cat-sheet [data-act="card-train"]'); await page.waitForSelector('.ex-card');
    ok(/Mots par niveau/.test(await page.textContent('.screen')), `${dev} LEX : exercices du mot lancés depuis la fiche`);
    await page.locator('.opts button', { hasText: /^souvent$/ }).click(); await page.click('#check'); await page.waitForSelector('#continue'); await shot(page, `v5-${dev}-07-exercice-mot`); await page.click('#continue'); await page.waitForTimeout(150);
    S = await state(page);
    ok(S.cards[card].n === 1 && S.cards[card].ok === 1, `${dev} LEX : la réponse fait avancer la carte du mot`);
    ok(await noOverflow(page), `${dev} LEX : aucun débordement horizontal`);
    ok(!errs.length, `${dev} LEX : aucune erreur console (${errs.join(' | ')})`);
    await ctx.close();

    // ---------- C. vidéos : parcours complet, par écrit puis micro simulé
    ({ ctx, page, errs } = await fresh(browser, opts, [FAKE_SR('ok')]));
    await start(page, base, 'pratiquer');
    await page.click('[data-act="go"][data-v="videos"]'); await page.waitForSelector('.vcat');
    ok(/#videos$/.test(page.url()) && await page.locator('.vcard').count() === 3, `${dev} VID-01 : catalogue de 3 vidéos, accessible depuis Pratiquer`);
    const cat = await page.textContent('.screen');
    ok(/voix américaine de synthèse/.test(cat) && /originales/.test(cat) && /Accent américain/.test(cat), `${dev} VID : nature des vidéos annoncée (originales, voix de synthèse, accent)`);
    ok(await page.$$eval('.vcard img', l => l.every(i => i.complete && i.naturalWidth > 0)), `${dev} VID : affiches chargées`);
    ok(await page.$$eval('.vsrc a', l => l.length === 3 && l.every(a => a.target === '_blank' && /noopener/.test(a.rel) && /^https:\/\/learningenglish\.voanews\.com\//.test(a.href))), `${dev} VID-10 : sources externes en lien sortant sûr, non intégrées`);
    await shot(page, `v5-${dev}-08-videos`, true);
    await page.click('[data-act="vid-level"][data-v="A2"]'); ok(await page.locator('.vcard').count() === 1, `${dev} VID : filtre par niveau`);
    await page.click('[data-act="vid-open"][data-v="a2-lost-keys"]'); await page.waitForSelector('.vkws');
    ok(await page.locator('.vkws .vkw').count() === 5 && /Consigne d’écoute/.test(await page.textContent('.screen')), `${dev} VID-02 : 5 mots-clés et une consigne avant l’écoute`);
    ok(!/coffee machine/.test(await page.textContent('.screen')), `${dev} VID : le texte de la vidéo n’est pas montré avant l’écoute`);
    r = await said(page, '.vkws [data-act="say"]'); ok(r.engine === 'file' && r.text === 'keys', `${dev} VID : mot-clé écouté dans l’accent des réglages (${r.played})`);
    await shot(page, `v5-${dev}-09-video-avant`);
    await page.click('[data-act="vid-step"][data-v="watch"]');
    ok(await page.$eval('#vnext', b => b.disabled), `${dev} VID-03 : on ne peut pas raconter avant d’avoir regardé`);
    ok(await page.$eval('#vsub', e => e.hidden) && await page.locator('[data-act="vid-subs"]').count() === 0 && await page.locator('.vcues').count() === 0, `${dev} VID-03 : première écoute sans sous-titres ni texte`);
    await page.waitForFunction(() => { const v = document.getElementById('vplayer'); return v && v.readyState >= 2; }, null, { timeout: 15000 });
    const meta = await page.$eval('#vplayer', v => ({ d: v.duration, w: v.videoWidth, inline: v.playsInline, controls: v.controls, box: v.getBoundingClientRect().width }));
    ok(Math.abs(meta.d - VD.get('a2-lost-keys').dur) < 0.5 && meta.w === 854 && meta.inline && meta.controls, `${dev} VID-03 : vraie vidéo chargée (${meta.d.toFixed(1)} s, ${meta.w} px, lecture dans la page)`);
    ok(meta.box <= (await page.evaluate(() => innerWidth)), `${dev} VID : lecteur à la largeur de l’écran (${Math.round(meta.box)} px)`);
    await page.$eval('#vplayer', v => { v.muted = true; return v.play(); }); await page.waitForFunction(() => document.getElementById('vplayer').currentTime > 1.2, null, { timeout: 8000 });
    ok(true, `${dev} VID-03 : la vidéo avance réellement (lecture vérifiée par le compteur de temps)`);
    await page.click('[data-act="vid-rate"][data-v="0.75"]'); ok(await page.$eval('#vplayer', v => v.playbackRate) === 0.75, `${dev} VID : lecture ralentie`);
    await page.click('[data-act="vid-rate"][data-v="1"]');
    await shot(page, `v5-${dev}-10-video-lecture`);
    await watchAll(page); ok(true, `${dev} VID : la suite se débloque à la fin de la vidéo`);
    await page.click('#vnext'); await page.waitForSelector('#vtext');
    ok(await page.$eval('#vgo', b => b.disabled), `${dev} VID-04 : analyse impossible tant que rien n’est écrit`);
    await page.fill('#vtext', 'She lost her keys yesterday. Her sister called her. The keys were in her bag. She was late for work.');
    await shot(page, `v5-${dev}-11-video-resume`);
    await page.click('#vgo'); await page.waitForSelector('.vgrid');
    let fb = await page.textContent('.screen');
    ok(/Ce que tu as compris \(3 sur 5\)/.test(fb), `${dev} VID-04 : 3 points sur 5 reconnus dans le résumé écrit`);
    ok(/Attention au sens/.test(fb) && /C’est son frère qui a appelé/.test(fb) && /machine à café/.test(fb), `${dev} VID-06 : contresens signalés à partir des points validés (frère, machine à café)`);
    ok(!/\d+ ?%|\/ ?20|\/ ?100/.test(fb) && /non évalué/.test(fb) && /acquis|partiel|à travailler/.test(fb), `${dev} VID-07 : appréciations qualitatives, aucune note chiffrée`);
    ok(/Réponse écrite : rien à juger à l’oral/.test(fb) && /ne juge pas la grammaire/.test(fb), `${dev} VID-07 : oral et grammaire « non évalué », avec la raison`);
    ok(!/My brother called while I was looking/.test(fb), `${dev} VID : le texte exact n’est pas donné avant la réécoute`);
    await shot(page, `v5-${dev}-12-video-retour`, true);
    await page.click('[data-act="vid-q"][data-i="0"][data-j="1"]'); await page.click('[data-act="vid-q"][data-i="1"][data-j="2"]');
    ok(await page.locator('.vq .good').count() === 2 && await page.locator('.vq .bad').count() === 1, `${dev} VID : questions de compréhension corrigées tout de suite`);
    // sauver 2 mots (VID-09)
    await page.click('[data-act="vid-save"][data-k="u"][data-i="1"]'); await page.click('[data-act="vid-save"][data-k="k"][data-i="3"]');
    S = await state(page); const dueNow = Object.entries(S.cards).filter(([k, c]) => c.due);
    ok(dueNow.length === 2 && dueNow.some(([k]) => k === CT.ENTRIES.find(e => e.w === 'kitchen').card) && dueNow.some(([k, c]) => /^phr:/.test(k) && c.en === 'next to' && c.fr), `${dev} VID-09 : 2 mots ajoutés aux révisions (kitchen réutilise sa carte, « next to » devient une expression)`);
    ok(S.videos['a2-lost-keys'].tries.length === 1 && S.videos['a2-lost-keys'].tries[0].pts.length === 3 && !S.videos['a2-lost-keys'].tries[0].oral, `${dev} VID : premier essai enregistré dans le suivi`);
    // réécoute : sous-titres, phrase par phrase
    await page.click('[data-act="vid-again"]'); await page.waitForSelector('.vcues');
    ok(await page.locator('[data-act="vid-subs"]').count() === 3 && await page.locator('.vcues li').count() === 6, `${dev} VID-08 : sous-titres et phrases disponibles après le premier essai`);
    await page.waitForFunction(() => { const v = document.getElementById('vplayer'); return v && v.readyState >= 2; }); await page.$eval('#vplayer', v => { v.muted = true; });
    await page.click('[data-act="vid-cue"][data-i="4"]'); await page.waitForFunction(() => /coffee machine/.test(document.getElementById('vsub').textContent), null, { timeout: 8000 });
    ok(true, `${dev} VID-08 : rejouer la phrase 5 affiche son sous-titre`);
    await page.click('[data-act="vid-subs"][data-v="tr"]'); await page.waitForFunction(() => /machine à café/.test(document.getElementById('vsub').textContent), null, { timeout: 4000 }).catch(() => {});
    ok(/machine à café/.test(await page.textContent('#vsub')), `${dev} VID-08 : sous-titre avec traduction`);
    await page.waitForFunction(() => document.getElementById('vplayer').paused, null, { timeout: 8000 }); ok(await page.$eval('#vplayer', v => v.currentTime) < 18.5, `${dev} VID-08 : la lecture s’arrête à la fin de la phrase`);
    await page.click('[data-act="vid-subs"][data-v="off"]'); ok(await page.$eval('#vsub', e => e.hidden), `${dev} VID : sous-titres masquables`);
    await shot(page, `v5-${dev}-13-video-reecoute`, true);
    await watchAll(page); await page.click('#vnext'); await page.waitForSelector('#vtext');
    // micro simulé : consentement, dictée, texte modifiable
    await page.fill('#vtext', ''); await page.click('[data-act="vid-mic"]');
    ok(/Avant d’ouvrir le micro/.test(await page.textContent('#vmic')) && /n’enregistre et ne garde aucun son/.test(await page.textContent('#vmic')) && (await page.evaluate(() => window.__sr.started)) === 0, `${dev} VID-07 : explication et accord demandés avant d’ouvrir le micro`);
    await shot(page, `v5-${dev}-14-micro-accord`);
    await page.click('[data-act="vid-mic-ok"]');
    ok(/Micro ouvert/.test(await page.textContent('#vmic')) && await page.$eval('#vgo', b => b.disabled), `${dev} VID-07 : état « micro ouvert » visible, analyse bloquée pendant la dictée`);
    await page.waitForFunction(() => /brother/.test(document.getElementById('vtext').value));
    ok((await page.evaluate(() => window.__sr.lang)) === 'en-US', `${dev} VID-07 : dictée demandée en anglais américain`);
    await page.click('[data-act="vid-mic-stop"]'); await page.waitForFunction(() => /Relis le texte/.test(document.getElementById('vmic').textContent));
    ok(/ne juge pas ta prononciation/.test(await page.textContent('#vmic')), `${dev} VID-07 : la dictée est présentée comme un texte à relire, pas comme une note`);
    await page.locator('#vtext').pressSequentially(' The keys were next to the coffee machine. She was late.');
    ok(/coffee machine\. She was late\.$/.test(await page.inputValue('#vtext')), `${dev} VID-07 : le texte dicté reste modifiable`);
    await page.click('#vgo'); await page.waitForSelector('.vgrid'); fb = await page.textContent('.screen');
    ok(/Ce que tu as compris \(5 sur 5\)/.test(fb) && !/Attention au sens/.test(fb), `${dev} VID-08 : deuxième résumé (dicté puis corrigé) : 5 points sur 5`);
    ok(/La dictée donne un texte, pas une mesure de ta prononciation/.test(fb), `${dev} VID-07 : expression orale « non évalué », même après dictée`);
    S = await state(page); ok(S.sttOk === true && S.videos['a2-lost-keys'].tries.length === 2 && S.videos['a2-lost-keys'].tries[1].oral && S.videos['a2-lost-keys'].tries[1].pts.length === 5, `${dev} VID : deuxième essai enregistré comme oral`);
    ok(!JSON.stringify(S).includes('blob:') && !Object.keys(S).some(k => /audio|record/i.test(k)), `${dev} VID : aucun son conservé dans la sauvegarde`);
    await page.click('[data-act="vid-end"]'); await page.waitForSelector('.vhist');
    const end = await page.textContent('.screen');
    ok(/3 \/ 5/.test(end) && /5 \/ 5/.test(end) && /2 mots ajoutés/.test(end) && /My brother called while I was looking/.test(end), `${dev} VID-09 : bilan (3 puis 5 points, 2 mots ajoutés, texte de la vidéo affiché à la fin)`);
    await shot(page, `v5-${dev}-15-video-bilan`, true);
    await page.click('[data-act="go"][data-v="videos"]'); await page.waitForSelector('.vcat'); await page.click('[data-act="vid-level"][data-v="all"]');
    ok(/Fait · 5 points sur 5/.test(await page.textContent('.vcat')) && /1 séance vidéo terminée/.test(await page.textContent('.screen')), `${dev} VID-09 : la séance apparaît dans le suivi du catalogue`);
    await page.reload(); await page.waitForSelector('.vcat'); ok(/Fait · 5 points sur 5/.test(await page.textContent('.vcat')), `${dev} VID : suivi conservé après rechargement`);
    await page.goto(base + '#reviser'); await page.reload(); await page.waitForTimeout(300); ok(/next to/.test(await page.textContent('body')), `${dev} VID-09 : « next to » est dans Réviser`);
    // effacer le suivi
    ok(await noOverflow(page), `${dev} VID : aucun débordement horizontal`);
    ok(!errs.length, `${dev} VID : aucune erreur console (${errs.join(' | ')})`);
    await ctx.close();

    // micro refusé, puis navigateur sans dictée : la réponse écrite reste possible
    for (const [mode, init, re] of [['refusé', [FAKE_SR('denied')], /Micro refusé ou bloqué/], ['absent', ['delete window.SpeechRecognition; delete window.webkitSpeechRecognition; Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined });'], /n’existe pas dans ce navigateur/]]) {
      ({ ctx, page, errs } = await fresh(browser, opts, init));
      await start(page, base, 'videos'); await page.click('[data-act="vid-open"][data-v="a1-new-job"]'); await page.click('[data-act="vid-step"][data-v="watch"]'); await watchAll(page); await page.click('#vnext');
      await page.click('[data-act="vid-mic"]'); if (mode === 'refusé') await page.click('[data-act="vid-mic-ok"]');
      await page.waitForFunction(x => new RegExp(x).test(document.getElementById('vmic').textContent), re.source, { timeout: 5000 }).catch(() => {});
      ok(re.test(await page.textContent('#vmic')), `${dev} VID micro ${mode} : message clair, sans blocage`);
      if (mode === 'refusé') await shot(page, `v5-${dev}-16-micro-refuse`);
      await page.fill('#vtext', 'Alex is new. She takes the bus. She has a meeting at ten.'); ok(!(await page.$eval('#vgo', b => b.disabled)), `${dev} VID micro ${mode} : la réponse écrite reste possible`);
      await page.click('#vgo'); await page.waitForSelector('.vgrid'); ok(/Ce que tu as compris \(3 sur 5\)/.test(await page.textContent('.screen')), `${dev} VID micro ${mode} : correction obtenue par écrit`);
      await page.click('[data-act="vid-end"]'); await page.waitForSelector('.vhist'); await page.click('[data-act="vid-forget"]');
      ok(!(await state(page)).videos['a1-new-job'], `${dev} VID micro ${mode} : suivi et dernier texte effaçables`);
      await ctx.close();
    }

    // vidéo supprimée ou hors ligne : message, version audio de secours, puis retour à la normale
    ({ ctx, page, errs } = await fresh(browser, opts));
    await start(page, base, 'videos');
    await page.route('**/video/*.mp4', x => x.abort());
    await page.click('[data-act="vid-open"][data-v="b1-login-bug"]'); await page.click('[data-act="vid-step"][data-v="watch"]'); await page.waitForSelector('.verr');
    ok(/ne peut pas être lue ici/.test(await page.textContent('.verr')) && await page.locator('[data-act="vid-audio"]').count() === 1, `${dev} VID panne : vidéo introuvable → message et version audio proposée`);
    await shot(page, `v5-${dev}-17-video-panne`);
    await page.click('[data-act="vid-audio"]'); await page.waitForFunction(() => { const l = window.AppAudio.last(); return l && /stand-up/.test(l.text); }, null, { timeout: 8000 });
    r = await last(page); ok(r.engine === 'file' && r.played === 'us', `${dev} VID panne : la version audio garde la voix américaine de la vidéo`);
    await page.unroute('**/video/*.mp4'); await page.click('[data-act="vid-retry"]'); await page.waitForFunction(() => { const v = document.getElementById('vplayer'); return v && v.readyState >= 2; }, null, { timeout: 15000 });
    ok(true, `${dev} VID panne : « Réessayer » recharge la vidéo quand elle revient`);
    await ctx.setOffline(true); await page.click('[data-act="vid-quit"]'); await page.click('[data-act="vid-open"][data-v="b1-login-bug"]'); await page.click('[data-act="vid-step"][data-v="watch"]');
    await page.waitForFunction(() => { const v = document.getElementById('vplayer'); return v && v.readyState >= 2; }, null, { timeout: 8000 }).catch(() => {});
    ok(await page.$eval('#vplayer', v => v.readyState >= 2).catch(() => false), `${dev} VID hors ligne : une vidéo déjà chargée se relit sans connexion`);
    await page.click('[data-act="vid-quit"]'); await page.click('[data-act="vid-open"][data-v="a1-new-job"]'); await page.click('[data-act="vid-step"][data-v="watch"]'); await page.waitForSelector('.verr', { timeout: 8000 }).catch(() => {});
    ok(await page.locator('.verr').count() === 1, `${dev} VID hors ligne : une vidéo jamais chargée affiche le message de panne`);
    await ctx.setOffline(false); await ctx.close();

    // affichage arabe seul (RTL dans les blocs arabes) et résumé hors sujet
    ({ ctx, page, errs } = await fresh(browser, opts));
    await start(page, base, 'videos'); await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.lang = 'ar'; localStorage.setItem(k, JSON.stringify(s)); }, KEY); await page.reload();
    await page.click('[data-act="vid-open"][data-v="a1-new-job"]'); await page.waitForSelector('.vkws');
    ok(await page.$$eval('.vkws [lang="ar"]', l => l.length === 5 && l.every(e => e.dir === 'rtl' && /[؀-ۿ]/.test(e.textContent))), `${dev} VID arabe : mots-clés traduits en arabe, de droite à gauche`);
    ok(await noOverflow(page), `${dev} VID arabe : aucun débordement`);
    await shot(page, `v5-${dev}-18-video-arabe`);
    await page.click('[data-act="vid-step"][data-v="watch"]'); await watchAll(page); await page.click('#vnext');
    await page.fill('#vtext', 'I like football very much and I play with my friends on Sunday.'); await page.click('#vgo'); await page.waitForSelector('.vgrid');
    fb = await page.textContent('.screen'); ok(!/Ce que tu as compris/.test(fb) && !/Attention au sens/.test(fb) && /à travailler/.test(fb), `${dev} VID-05 : résumé hors sujet → « à travailler », aucun fait inventé`);
    ok(!errs.length, `${dev} VID arabe : aucune erreur console (${errs.join(' | ')})`);
    await ctx.close();

    // ---------- ancien profil (V4) : rien n'est perdu
    ({ ctx, page, errs } = await fresh(browser, opts));
    await start(page, base, 'accueil');
    await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); delete s.cat; delete s.videos; delete s.sttOk; s.accent = 'uk'; s.xp = 321;
      s.cards = { 'verb:work': { fav: true, ft: 1, st: 'known', box: 2, due: null, n: 4, ok: 4, ko: 0, last: 1, pn: 2, pok: 2, an: 2, aok: 2 }, 'pic:apple': { fav: false, ft: 0, st: 'hard', box: 0, due: '2026-01-01', n: 1, ok: 0, ko: 1, last: 1, pn: 1, pok: 0, an: 0, aok: 0 }, 'word:often': { fav: true, ft: 2, st: '', box: 1, due: null, n: 2, ok: 2, ko: 0, last: 1, pn: 1, pok: 1, an: 1, aok: 1, fr: 'souvent', ar: '', pos: 'adv', src: 'I often take the bus.' } };
      localStorage.setItem(k, JSON.stringify(s)); }, KEY);
    await page.goto(base + '#mots'); await page.reload(); await page.waitForSelector('#clist');
    S = await state(page); ok(S.xp === 321 && S.accent === 'uk' && S.cards['verb:work'].n === 4 && S.cards['word:often'].fav, `${dev} TECH : profil V4 relu sans perte (points, accent, cartes)`);
    await page.selectOption('.cat-pick[data-k="f"]', 'fav'); const favs = await rows();
    ok(favs.includes('work|v') && favs.includes('often|adv') && favs.length === 2, `${dev} TECH : les favoris d’avant apparaissent dans le catalogue (${favs.join(', ')})`);
    await page.selectOption('.cat-pick[data-k="f"]', 'known'); ok((await rows()).join() === 'work|v', `${dev} TECH : le statut « appris » d’avant est repris`);
    await page.selectOption('.cat-pick[data-k="f"]', 'hard'); ok((await rows()).join() === 'apple|n', `${dev} TECH : la carte image « difficile » est reprise`);
    ok(!errs.length, `${dev} TECH : aucune erreur console (${errs.join(' | ')})`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(`\n${pass} réussis, ${fail} échoués (V5 dans le navigateur)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
