/* Parcours réel dans Chromium de la nouvelle interface, sur mobile (375, 430) et ordinateur (1280) :
   accueil, navigation, parcours, leçon en 5 étapes, exercice (états des réponses), validation d'une leçon,
   révisions, favoris, profil, langues (RTL), thème, persistance, ancien état enregistré. */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const D = require('../js/data.js'), E = require('../js/engine.js');
const ROOT = path.join(__dirname, '..'), OUT = process.env.SHOTS;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log(' ✓ ' + n); } else { fail++; console.log(' ✗ ' + n); } };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const KEY = 'anglais-pas-a-pas.v1';
const state = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
// Plus petite cible tactile visible de l'écran (boutons, listes déroulantes, champs).
const smallTargets = page => page.evaluate(() => [...document.querySelectorAll('button,select,input,textarea,summary')].filter(e => e.offsetParent && !e.closest('.words')).map(e => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), t: (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 30) }; }).filter(x => x.h < 44 || x.w < 44));
// Ouvre les réglages (en les amenant au milieu de l'écran, hors de la barre d'onglets fixe).
const openSettings = async page => { await page.evaluate(() => document.querySelector('details.settings summary').scrollIntoView({ block: 'center' })); await page.click('details.settings summary'); };
// Répond juste à l'exercice affiché, en retrouvant la bonne réponse dans les données.
async function answerRight(page) {
  if (await page.locator('.gapline').count()) {
    const fr = (await page.locator('.ex-card .tr-fr').textContent()).trim();
    const it = D.ITEMS.find(i => i.k === 'gap' && i.fr === fr);
    await page.click(`.opts button[data-v="${E.answersOf(it.en)[0]}"]`);
  } else if (await page.locator('.play').count()) {
    await page.fill('#say', await page.locator('.play [data-act="say"]').getAttribute('data-text'));
  } else {
    const fr = (await page.locator('.ex-card .prompt').first().textContent()).trim();
    const it = D.ITEMS.find(i => i.fr === fr && i.k !== 'gap');
    if (await page.locator('[data-act="typemode"]').count()) await page.click('[data-act="typemode"]');
    await page.fill('#say', E.answersOf(it.en)[0]);
  }
  await page.click('#check');
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch(); const errs = [];
  for (const w of [375, 430, 1280]) {
    const ctx = await b.newContext({ viewport: { width: w, height: w > 800 ? 900 : 812 }, colorScheme: 'dark' });
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push(w + ' ' + e)); page.on('console', m => { if (m.type() === 'error') errs.push(w + ' ' + m.text()); });
    const shot = async n => { if (OUT) { await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/ui-${n}-${w}.png` }); } };
    const T = n => `${w}px : ${n}`;
    await page.goto(url);
    ok(await page.evaluate(() => document.documentElement.dataset.app) === 'light', T('thème clair par défaut, même si l’appareil est en mode sombre'));
    ok(await page.locator('.nav').count() === 0, T('pas de barre d’onglets pendant l’accueil du mini-test'));
    await page.click('[data-act="skip-test"]');

    // accueil
    ok((await page.locator('.today h2').textContent()).includes('be'), T('accueil : la leçon du jour est la première leçon du niveau (be)'));
    const cta = await page.locator('.today .btn.cta').boundingBox();
    ok(cta && cta.y + cta.height <= (w > 800 ? 900 : 812), T('accueil : le bouton de la leçon est visible sans défiler'));
    ok((await page.locator('.today .meta').textContent()).match(/\d+ min/) && /exercice/.test(await page.locator('.today .meta').textContent()), T('accueil : durée et nombre d’exercices affichés'));
    ok(await page.locator('.nav button').count() === 5, T('navigation : 5 onglets'));
    ok(await noOverflow(page), T('accueil : pas de défilement horizontal'));
    let small = await smallTargets(page);
    ok(small.length === 0, T('accueil : cibles tactiles ≥ 44 px ' + JSON.stringify(small.slice(0, 3))));
    await shot('accueil');

    // parcours
    await page.click('.nav [data-v="path"]');
    ok(await page.evaluate(() => location.hash) === '#parcours', T('parcours : adresse #parcours'));
    ok(await page.locator('.lv-tabs button').count() === 6, T('parcours : niveaux A0 à C1'));
    ok(await page.locator('.steps li').count() === 7 && await page.locator('.steps li.doing').count() === 1 && await page.locator('.steps li.done').count() === 0, T('parcours A0 : 7 leçons, une seule mise en avant, aucune terminée'));
    await page.click('.lv-tabs [data-v="4"]');
    ok((await page.locator('.soon').textContent()).includes('en préparation'), T('parcours : B2 annoncé « en préparation », sans faux contenu'));
    await page.click('.lv-tabs [data-v="2"]');
    ok(await page.locator('.steps li.later').count() === 5 && await page.locator('.steps li.later .step-card:not([disabled])').count() === 5, T('parcours A2 : leçons « conseillées plus tard » mais ouvrables'));
    await page.click('.lv-tabs [data-v="1"]');
    ok(await noOverflow(page), T('parcours : pas de défilement horizontal'));
    await shot('parcours');

    // leçon en 5 étapes
    await page.click('[data-act="course"][data-tag="there"]');
    ok(await page.locator('.stepper button').count() === 5, T('leçon : 5 étapes'));
    ok(await page.locator('.fr-rule .rules li').count() === 4 && await page.locator('.ar-rule .rules li').count() === 4, T('leçon : 4 règles courtes, français et arabe dans deux blocs séparés'));
    const bidi = await page.evaluate(() => { const r = document.querySelector('.ar-rule'), e = r.querySelector('bdi.en'); return [getComputedStyle(r).direction, getComputedStyle(e).direction, e.textContent]; });
    ok(bidi[0] === 'rtl' && bidi[1] === 'ltr' && /^There is/.test(bidi[2]), T('leçon : bloc arabe de droite à gauche, anglais isolé de gauche à droite'));
    await shot('lecon-comprendre');
    await page.click('.dock .btn.primary');
    ok(await page.locator('.say-card').count() === 3 && await page.locator('.say-card .ar').count() === 3, T('leçon · Observer : 3 exemples avec traduction arabe'));
    ok(await page.locator('.say-card [data-act="say"]').count() === 3 && await page.locator('.say-card [data-act="say-slow"]').count() === 3, T('leçon · Observer : écoute normale et lente sur chaque exemple'));
    await page.click('.dock .btn.primary');
    ok(await page.locator('.say-card .pron .pf').count() === 3 && await page.locator('.say-card .pron .pa').count() === 3, T('leçon · Prononcer : prononciation en lettres françaises et arabes'));
    ok((await page.locator('.note-box').textContent()).includes('aucune note de prononciation'), T('leçon · Prononcer : limite du micro annoncée, pas de fausse note'));
    await shot('lecon-prononcer');
    await page.click('.dock .btn.primary');
    ok(await noOverflow(page), T('leçon : pas de défilement horizontal'));

    // exercices de la leçon : tout juste
    await page.click('.course [data-act="train"]');
    ok(await page.locator('.nav').count() === 0 && await page.locator('.ex-top .segs span').count() >= 5, T('exercice : plein écran avec barre de progression'));
    ok(await page.locator('#check').isDisabled(), T('exercice : « Vérifier » désactivé tant qu’il n’y a pas de réponse'));
    let n = 0, sawGap = false;
    while (await page.locator('.ex-screen').count() && n < 14) {
      n++;
      if (!sawGap && await page.locator('.gapline').count()) {
        sawGap = true;
        ok(await page.locator('.ex-card [data-act="say"]').count() === 0, T('exercice à trou : pas d’écoute avant la réponse (elle donnerait la solution)'));
        // d'abord une mauvaise réponse : états visuels
        const fr = (await page.locator('.ex-card .tr-fr').textContent()).trim(), it = D.ITEMS.find(i => i.k === 'gap' && i.fr === fr);
        const right = E.answersOf(it.en)[0], wrong = it.o.split('/').find(o => o !== right);
        await page.click(`.opts button[data-v="${wrong}"]`);
        ok(await page.locator('.opts button[aria-pressed="true"]').count() === 1 && await page.locator('.slot.set').count() === 1, T('exercice à trou : réponse sélectionnée mise en évidence'));
        if (w === 375) await shot('exercice-choix');
        await page.click('#check');
        ok(await page.locator('.opts button.bad').count() === 1 && await page.locator('.opts button.good').count() === 1, T('exercice à trou : réponse fausse en rouge, bonne réponse en vert'));
        ok(await page.locator('.fb.ko').count() === 1 && (await page.locator('.fb').textContent()).length > 60, T('exercice à trou : correction avec explication'));
        ok(await page.locator('.ex-card [data-act="say"]').count() === 1, T('exercice à trou : écoute de la phrase complète après la réponse'));
        ok(await page.locator('#continue').isVisible(), T('exercice : bouton « Continuer »'));
        if (w === 375) { await shot('exercice-corrige'); }
        await page.click('#continue');
        continue;
      }
      await answerRight(page);
      const good = await page.locator('.fb.ok').count();
      if (!good) console.log('   (réponse refusée : ' + (await page.locator('.ex-card').textContent()).slice(0, 60) + ')');
      await page.click('#continue');
    }
    ok(sawGap, T('exercice : un exercice à trou rencontré'));
    ok(await page.locator('.done').count() === 1, T('bilan de séance affiché'));
    let S = await state(page);
    ok(S.lessons.there && S.lessons.there.done && S.lessons.there.score >= 60, T(`leçon validée avec ${S.lessons.there && S.lessons.there.score} % de bonnes réponses`));
    ok((await page.locator('.done').textContent()).includes('Leçon validée'), T('bilan : « Leçon validée » et prochaine action proposée'));
    ok(await page.locator('.week .on').count() === 1, T('bilan : jour d’entraînement marqué dans la semaine'));
    await shot('bilan');
    await page.click('.done [data-act="course"]');
    ok(await page.locator('.keep').count() === 1 && await page.locator('.stepper [aria-selected="true"]').textContent().then(t => t.includes('Retenir')), T('après les exercices : synthèse « Retenir »'));
    await page.click('[data-act="rev-toggle"]');
    S = await state(page);
    ok(S.v === 2 && S.cards['rule:there'] && S.cards['rule:there'].due === E.day(), T('synthèse : leçon ajoutée aux révisions (carte « règle »)'));
    await page.click('.nav [data-v="path"]');
    await page.click('.lv-tabs [data-v="1"]');
    ok(await page.locator('.steps li.done').count() === 1, T('parcours : la leçon apparaît « Terminée »'));

    // révisions : données réelles
    await page.click('.nav [data-v="review"]');
    const due = Object.values(S.items).filter(x => x.box < 5 && x.due <= E.day()).length + Object.values(S.cards).filter(c => c.due && c.due <= E.day()).length;
    ok(+(await page.locator('.stats3 .stat b').first().textContent()) === due, T(`révisions : ${due} phrase(s) et carte(s) dues, chiffre calculé sur les réponses`));
    ok((await page.locator('#due-cards').textContent()).includes('There is'), T('révisions : la leçon ajoutée y figure'));
    ok(await page.locator('.note').count() >= 1, T('révisions : carnet d’erreurs rempli par la vraie erreur'));
    ok(await noOverflow(page), T('révisions : pas de défilement horizontal'));
    await shot('reviser');

    // verbes : favoris et statut
    await page.click('.nav [data-v="practice"]');
    await page.click('[data-act="go"][data-v="verbs"]');
    await page.click('.vrow [data-k="verb:go"]');
    await page.click('.vmain[data-v="go"]');
    await page.click('.vmodal [data-act="cstat"][data-v="known"]');
    await page.click('.sheet-head [data-act="close"]');
    S = await state(page);
    ok(S.cards['verb:go'].fav === true && S.cards['verb:go'].st === 'known', T('verbes : favori et statut « appris » enregistrés'));
    await page.click('[data-act="vfilter"][data-v="fav"]');
    ok(await page.locator('#vlist .vmain').count() === 1, T('verbes : filtre « Favoris »'));
    await shot('verbes');

    // profil : chiffres réels, langue, thème
    await page.click('.nav [data-v="profile"]');
    const txt = await page.locator('.overview').textContent();
    ok(txt.includes('1 / 17'), T('profil : 1 leçon terminée sur 17'));
    const acc = Math.round(S.hist.filter(h => h.ok).length / S.hist.length * 100);
    ok(txt.includes(acc + ' %'), T(`profil : réussite récente ${acc} % (calculée sur ${S.hist.length} réponses)`));
    ok(await noOverflow(page), T('profil : pas de défilement horizontal'));
    await shot('profil');
    await openSettings(page);
    small = await smallTargets(page);
    ok(small.length === 0, T('profil : cibles tactiles ≥ 44 px ' + JSON.stringify(small.slice(0, 3))));
    await page.selectOption('#mode', 'dark');
    ok(await page.evaluate(() => document.documentElement.dataset.app) === 'dark', T('thème sombre sur demande'));
    if (w === 375) await shot('profil-sombre');
    await page.selectOption('#mode', 'light');
    await page.selectOption('#lang', 'fr');
    await page.click('.nav [data-v="path"]'); await page.click('.lv-tabs [data-v="1"]'); await page.click('[data-act="course"][data-tag="there"]'); await page.click('.stepper [data-i="0"]');
    ok(await page.locator('.ar-rule').count() === 0 && await page.locator('.course .ar').count() === 0, T('langue « français seulement » : plus de bloc arabe'));
    await page.click('.nav [data-v="profile"]'); await openSettings(page); await page.selectOption('#lang', 'ar');
    await page.click('.nav [data-v="path"]'); await page.click('.lv-tabs [data-v="1"]'); await page.click('[data-act="course"][data-tag="there"]'); await page.click('.stepper [data-i="0"]');
    ok(await page.locator('.ar-rule').count() === 1 && await page.locator('.fr-rule.hide').count() === 1, T('langue « arabe seulement » : règle en arabe seule'));
    const S2 = await state(page);
    ok(S2.lessons.there.done === S.lessons.there.done && Object.keys(S2.items).length === Object.keys(S.items).length, T('changer de langue ne fait perdre aucune progression'));

    // persistance et retour le lendemain
    await page.reload();
    ok(await page.locator('.course').count() === 0 && await page.locator('.nav').count() === 1, T('rechargement : l’appli rouvre sur un écran principal'));
    await page.goto(url + '#accueil'); await page.reload();
    ok(!(await page.locator('.today h2').textContent()).includes('There is'), T('accueil après rechargement : la leçon du jour est la suivante'));
    ok((await page.locator('.hello').textContent()).includes('Belle séance'), T('accueil : message adapté à la séance déjà faite'));
    await ctx.close();
  }

  // ancien état enregistré (avant la refonte) : aucune erreur, données conservées
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push('ancien état ' + e));
  const old = { v: 1, level: 1, placement: { level: 1 }, xp: 120, streak: 3, best: 4, lastDay: E.addDays(E.day(), -1), days: {}, sd: { [E.addDays(E.day(), -1)]: 1 }, goal: 40, theme: 'all', rate: 0.9,
    tags: { be: { s: 0.8, n: 6, ko: 1 }, prep: { s: 0.4, n: 5, ko: 3 } }, items: { b1: { box: 2, due: E.day(), n: 2, ok: 2, ko: 0, last: 1 }, b2: { box: 4, due: E.addDays(E.day(), 3), n: 4, ok: 4, ko: 0, last: 2 } },
    fav: { 'v:take': 1 }, vst: { take: 'known', go: 'doing' }, rev: { be: E.addDays(E.day(), -1) },
    hist: [{ t: 1, id: 'b1', l: 0, ok: true }, { t: 2, id: 'b2', l: 0, ok: false }], mistakes: [{ t: 1, id: 'b2', user: 'We is from France', right: 'We are from France.', why: 'we → are', tag: 'be' }], sessions: 2, updated: 5 };
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify(old)]);
  await page.goto(url);
  ok(await page.locator('.today').count() === 1 && (await page.locator('.streak-chip').textContent()).trim() === '3', 'ancien état : accueil affiché, série de 3 jours conservée');
  ok((await page.locator('.review-mini').textContent()).includes('1 phrase'), 'ancien état : 1 phrase à réviser aujourd’hui');
  await page.click('.nav [data-v="review"]');
  ok(await page.locator('ul.list:not(#due-cards) .rowcard').count() === 1 && (await page.locator('ul.list:not(#due-cards) .rowcard').textContent()).includes('Prépositions'), 'ancien état : notion fragile (prépositions) listée');
  const mig = await page.evaluate(k => ({ now: JSON.parse(localStorage.getItem(k)), backup: JSON.parse(localStorage.getItem('anglais-pas-a-pas.backup-v1')) }), KEY);
  ok(mig.backup && mig.backup.v === 1 && mig.backup.fav['v:take'] === 1 && mig.backup.xp === 120, 'ancien état : copie de la sauvegarde v1 gardée avant conversion');
  ok((await page.locator('#favs').textContent()).includes('to take') && (await page.locator('#due-cards').textContent()).includes('be'), 'ancien état : favori (verbe) et leçon à revoir repris dans les révisions');
  await page.click('.nav [data-v="profile"]'); await page.click('.nav [data-v="review"]');
  const now = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok(now.xp === 120 && now.streak === 3 && now.items.b2.box === 4 && now.mistakes.length === 1 && now.tags.prep.ko === 3, 'ancien état : XP, série, phrases, erreurs et notions identiques après conversion');
  await page.click('[data-act="review-go"]');
  ok(await page.locator('.ex-top .segs span').count() === 1, 'ancien état : la révision contient exactement la phrase due');
  await ctx.close();

  ok(errs.length === 0, 'aucune erreur JavaScript ' + errs.slice(0, 3).join(' | '));
  console.log(`${pass} réussis, ${fail} échoués`);
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
