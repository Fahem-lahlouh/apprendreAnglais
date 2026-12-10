/* Parcours réel dans Chromium : rubrique Verbes (recherche, filtre, fiche, changement de temps, lecture audio). */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.env.SHOTS;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log(' ✓ ' + n); } else { fail++; console.log(' ✗ ' + n); } };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html; charset=utf-8' : p.endsWith('.js') ? 'text/javascript; charset=utf-8' : p.endsWith('.css') ? 'text/css; charset=utf-8' : 'audio/mpeg' });
  fs.createReadStream(p).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  for (const w of [1280, 390]) {
    const page = await b.newPage({ viewport: { width: w, height: 900 } });
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.click('[data-act="skip-test"]');
    await page.click('.shorts [data-v="verbs"]');
    const n = await page.locator('#vlist .vmain').count();
    ok(n === 100, `${w}px : 100 verbes listés (${n})`);
    await page.fill('#vq', 'boire');
    ok(await page.locator('#vlist .vmain').count() === 1 && (await page.textContent('#vlist')).includes('drink'), `${w}px : recherche en français « boire » → drink`);
    ok(await page.evaluate(() => document.activeElement.id === 'vq'), `${w}px : le champ de recherche garde le focus`);
    await page.fill('#vq', 'went');
    ok((await page.textContent('#vlist')).includes('go'), `${w}px : recherche par prétérit « went » → go`);
    await page.fill('#vq', 'zzz');
    ok((await page.textContent('#vlist')).includes('Aucun verbe'), `${w}px : message si aucun résultat`);
    await page.fill('#vq', '');
    await page.click('[data-act="vfilter"][data-v="reg"]');
    const reg = await page.locator('#vlist .vmain').allTextContents();
    ok(reg.length > 5 && reg.some(t => t.trim().startsWith('work')) && !reg.some(t => t.trim().startsWith('drink')), `${w}px : filtre « Réguliers » (${reg.length})`);
    await page.click('[data-act="vfilter"][data-v="all"]');
    if (OUT) await page.screenshot({ path: `${OUT}/verbes-liste-${w}.png` });
    await page.click('#vlist .vmain[data-v="drink"]');
    const t1 = await page.textContent('.vmodal');
    ok(t1.includes('drank') && t1.includes('drunk') && t1.includes('irrégulier') && t1.includes('boire') && /[؀-ۿ]/.test(t1), `${w}px : fiche drink (3 formes, français, arabe)`);
    ok(t1.includes('he / she / it drinks') && t1.includes("I don't drink") && t1.includes('Does he / she / it drink?'), `${w}px : présent simple affiché`);
    if (OUT) await page.screenshot({ path: `${OUT}/verbe-drink-${w}.png` });
    await page.selectOption('#vtense', 'pastc');
    const t2 = await page.textContent('.vmodal');
    ok(t2.includes('I was drinking') && t2.includes('Were they drinking?') && t2.includes('imparfait'), `${w}px : passage au past continuous + note sur l’imparfait`);
    await page.selectOption('#vtense', 'perf');
    ok((await page.textContent('.vmodal')).includes('he / she / it has drunk'), `${w}px : present perfect`);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}px : pas de défilement horizontal`);
    if (OUT) await page.locator('.vmodal').screenshot({ path: `${OUT}/verbe-perf-${w}.png` });
    // audio : forme de base enregistrée → vraie lecture
    await page.click('.forms tbody tr:first-child .spk');
    const played = await page.waitForFunction(() => { const a = document.querySelector('audio') || window.__a; return [...document.querySelectorAll('.spk.playing')].length > 0; }, null, { timeout: 6000 }).then(() => true, () => false);
    ok(played, `${w}px : « drink » est réellement lu (bouton à l’état lecture)`);
    // forme conjuguée sans enregistrement ni voix disponible ici → message d'erreur visible, pas de silence
    await page.waitForTimeout(1500);
    await page.click('.conj li:nth-child(3) .spk');
    const toast = await page.waitForSelector('.toast', { timeout: 15000 }).then(() => true, () => false);
    ok(toast, `${w}px : forme conjuguée sans voix disponible → message « pas de son » visible`);
    await page.click('.toast [data-act="toast-close"]').catch(() => {});
    await page.click('.sheet-head [data-act="close"]');
    ok(await page.locator('.vmodal').count() === 0, `${w}px : fermeture de la fiche`);
    await page.close();
  }
  ok(errs.length === 0, 'aucune erreur JavaScript ' + errs.join(' | '));
  console.log(`${pass} réussis, ${fail} échoués`);
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})();
