/* Test de bout en bout de l'audio dans un vrai navigateur (Chromium via Playwright).
   Lancer : node tests/e2e-audio.js   (Playwright et Chromium doivent être installés)
   Ce qui est vérifié :
   - chaque MP3 du manifeste se décode dans le navigateur, dure plus de 0,2 s et n'est pas silencieux ;
   - un clic sur « écouter » démarre réellement la lecture (événement « playing », horloge du média qui avance) ;
   - lent, mot par mot, accent UK ;
   - sans fichier et sans voix anglaise, un message d'erreur s'affiche (plus de silence muet) ;
   - repli sur la voix du navigateur quand elle existe (voix simulée) ;
   - le panneau de diagnostic donne le vrai résultat de chaque moteur ;
   - aucune erreur JavaScript. */
'use strict';
// Ouvre la leçon « be » (niveau A0) à l'étape « Observer » : trois phrases avec leurs boutons d'écoute.
const openEx = async page => {
  await page.click('.nav [data-v="path"]');
  await page.click('.lv-tabs [data-v="0"]');
  await page.click('[data-act="course"][data-tag="be"]');
  await page.click('.stepper [data-i="1"]');
};
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright absent : test ignoré.'); process.exit(0); }

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg',  '.css': 'text/css', '.md': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

let pass = 0, fail = 0;
const fails = [];
function ok(c, n) { if (c) pass++; else { fail++; fails.push(n); } }

// Espionne les éléments <audio> : source, vitesse, et garde une référence pour lire currentTime.
const SPY = `window.__plays = []; window.__els = [];
  const _play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: this.src, rate: this.playbackRate }); if (!window.__els.includes(this)) window.__els.push(this); return _play.apply(this, arguments); };`;
// Voix du navigateur simulée (Chromium sans voix installée ne peut pas parler dans ce conteneur).
const FAKE_SYNTH = `(() => {
  const voices = [{ name: 'Fake UK', lang: 'en-GB', localService: true, voiceURI: 'uk' }, { name: 'Fake US', lang: 'en-US', localService: true, voiceURI: 'us' }];
  window.__spoken = [];
  const s = { speaking: false, pending: false, paused: false, getVoices: () => voices, addEventListener() {}, removeEventListener() {}, cancel() {}, resume() {},
    speak(u) { window.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.name, rate: u.rate }); setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 300); }, 20); } };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
})();`;

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const errors = [];
  const newPage = async (init) => {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
    await ctx.addInitScript(SPY);
    if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    page.__packs = [];
    page.on('request', r => { if (/-[0-9a-f]\.mp3$/.test(r.url())) page.__packs.push(r.url()); });
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    return page;
  };
  try {
    // ---------- 1. tous les fichiers se décodent et contiennent du son ----------
    let page = await newPage();
    const dec = await page.evaluate(async () => {
      const M = window.AUDIO_MANIFEST, ids = M.ids.split(' '), out = { n: 0, bad: [] };
      const ctx = new OfflineAudioContext(1, 22050, 22050);
      for (const acc of Object.keys(M.voices)) {
        for (const [c, list] of Object.entries(M.packs[acc])) {
          const bytes = await (await fetch(`audio/${acc}-${c}.mp3`)).arrayBuffer();
          let off = 0;
          for (const e of list.split(',')) {
            const [id, n] = e.split(':');
            try {
              const buf = await ctx.decodeAudioData(bytes.slice(off, off + +n));
              const d = buf.getChannelData(0);
              let sum = 0; for (let k = 0; k < d.length; k++) sum += d[k] * d[k];
              const rms = Math.sqrt(sum / d.length);
              out.n++;
              if (buf.duration < 0.2 || rms < 0.01) out.bad.push(`${acc}/${id} ${buf.duration.toFixed(2)}s rms=${rms.toFixed(3)}`);
            } catch (e) { out.bad.push(`${acc}/${id} indécodable`); }
            off += +n;
          }
          if (off !== bytes.byteLength) out.bad.push(`${acc}-${c} : taille du paquet différente du manifeste`);
        }
      }
      return out;
    });
    ok(dec.n === window_count(), `décodage : ${dec.n} fichiers décodés`);
    ok(dec.bad.length === 0, `décodage : ${dec.bad.length} fichier(s) vide(s) ou illisible(s) ${dec.bad.slice(0, 3).join(', ')}`);

    // ---------- 2. lecture réelle depuis une leçon ----------
    await page.click('[data-act="skip-test"]');
    await openEx(page);
    const first = page.locator('.course [data-act="say"]').first();
    const text = await first.getAttribute('data-text');
    await first.click();
    await page.waitForSelector('.course [data-act="say"][aria-pressed="true"]', { timeout: 6000 }).then(() => ok(true, ''), () => ok(false, 'fiche : la lecture n’a pas été confirmée'));
    const t1 = await page.evaluate(() => { const e = window.__els[0]; return { t: e.currentTime, paused: e.paused, src: e.src, rate: e.playbackRate }; });
    ok(t1.src.startsWith('blob:'), 'fiche : lecture depuis l’enregistrement en mémoire');
    await page.waitForSelector('.course [data-act="say"][aria-pressed="true"]', { state: 'detached', timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => !document.querySelector('.course [data-act="say"][aria-pressed="true"]'), null, { timeout: 10000 }).then(() => ok(true, ''), () => ok(false, 'fiche : l’état « en lecture » ne se termine pas'));
    const t2 = await page.evaluate(() => { const e = window.__els[0]; return { t: e.currentTime, ended: e.ended, d: e.duration }; });
    ok(t2.ended && t2.t > 0.3, `fiche : le média a été lu jusqu’au bout (${t2.t.toFixed(2)} s sur ${t2.d.toFixed(2)} s)`);

    // deux clics rapides sur deux phrases : la seconde doit être confirmée vite, sans repli ni erreur
    const t0 = Date.now();
    await page.evaluate(() => { const b = document.querySelectorAll('.course [data-act="say"]'); b[0].click(); b[1].click(); });
    await page.waitForFunction(() => document.querySelectorAll('.course [data-act="say"]')[1].getAttribute('aria-pressed') === 'true', null, { timeout: 4000 })
      .then(() => ok(Date.now() - t0 < 3000, 'deux clics rapides : seconde phrase confirmée en moins de 3 s'), () => ok(false, 'deux clics rapides : la seconde phrase n’est pas confirmée'));
    ok(!(await page.$('#audio-toast')), 'deux clics rapides : pas de message d’erreur');
    await page.waitForFunction(() => !document.querySelector('.modal [aria-pressed="true"]'), null, { timeout: 10000 }).catch(() => {});

    // lent
    await page.locator('.course [data-act="say-slow"]').first().click();
    await page.waitForSelector('.course [data-act="say-slow"][aria-pressed="true"]', { timeout: 6000 }).then(() => ok(true, ''), () => ok(false, 'lent : lecture non confirmée'));
    ok(await page.evaluate(() => window.__els[0].playbackRate) === 0.7, 'lent : vitesse 0,7');
    // réappui = arrêt
    await page.locator('.course [data-act="say-slow"]').first().click();
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => window.__els[0].paused), 'réappui : la lecture s’arrête');

    // mot par mot
    await page.locator('.course [data-act="words"]').first().click();
    const chips = page.locator('.course .words button');
    ok(await chips.count() >= 2, 'mots : boutons affichés');
    await chips.nth(2).click(); // « tired » (un mot dont l’enregistrement est livré)
    await page.waitForSelector('.course .words button[aria-pressed="true"]', { timeout: 6000 }).then(() => ok(true, ''), () => ok(false, 'mot : lecture non confirmée'));
    if (await page.$('.modal')) await page.click('.modal .row-btns [data-act="close"]');

    // accent UK
    await page.click('.nav [data-v="profile"]');
    await page.click('details.settings summary');
    await page.click('[data-act="set-accent"][data-v="uk"]');
    await openEx(page);
    await page.locator('.course [data-act="say"]').first().click();
    await page.waitForSelector('.course [data-act="say"][aria-pressed="true"]', { timeout: 6000 }).catch(() => {});
    ok(page.__packs.some(u => u.includes('/audio/uk-')), 'accent UK : enregistrement UK');
    if (await page.$('.modal')) await page.click('.modal .row-btns [data-act="close"]');
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('anglais-pas-a-pas.v1')).accent) === 'uk', 'accent UK : réglage enregistré');

    // ---------- 3. diagnostic ----------
    await page.click('.nav [data-v="profile"]');
    await page.click('details.settings summary');
    await page.click('.settings [data-act="audio-diag"]');
    await page.click('[data-act="audio-test"][data-eng="file"]');
    await page.waitForSelector('.diag .ok-t', { timeout: 8000 }).then(() => ok(true, ''), () => ok(false, 'diagnostic : enregistrements non confirmés'));
    await page.click('[data-act="audio-test"][data-eng="browser"]');
    await page.waitForSelector('.diag .ko-t', { timeout: 8000 }).then(() => ok(true, ''), () => ok(false, 'diagnostic : l’échec de la voix du navigateur (aucune voix ici) n’est pas affiché'));
    const diagTxt = await page.textContent('.diag');
    ok(/voix anglaise|a échoué|n'a pas démarré|n’a pas démarré/.test(diagTxt), 'diagnostic : cause lisible');
    await page.click('[data-act="heard"][data-eng="file"][data-v="1"]');
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('anglais-pas-a-pas.v1')).heard.file) === true, 'diagnostic : réponse « entendu » enregistrée');
    if (await page.$('.modal')) await page.click('.modal .row-btns [data-act="close"]');

    // ---------- 4. aucun moteur ne marche → message visible ----------
    await page.close();
    page = await newPage(); // page neuve : rien n'est encore en mémoire
    await page.route('**/*.mp3', r => r.abort());
    await page.click('[data-act="skip-test"]');
    await openEx(page);
    await page.locator('.course [data-act="say"]').first().click();
    await page.waitForSelector('#audio-toast', { timeout: 12000 }).then(() => ok(true, ''), () => ok(false, 'échec total : aucun message affiché'));
    const toast = (await page.textContent('#audio-toast').catch(() => '')) || '';
    ok(/Pas de son/.test(toast), 'échec total : message « Pas de son »');
    ok(/enregistrement/i.test(toast) && /voix anglaise/.test(toast), 'échec total : le message cite la cause de chaque moteur essayé');
    await page.click('#audio-toast [data-act="toast-close"]');
    if (await page.$('.modal')) await page.click('.modal .row-btns [data-act="close"]');
    ok(!(await page.$('#audio-toast')), 'échec total : le message fermé ne revient pas au rafraîchissement de l’écran');
    await openEx(page);
    await page.locator('.course [data-act="say"]').first().click();
    await page.waitForSelector('#audio-toast', { timeout: 12000 }).catch(() => {});
    await page.click('#audio-toast [data-act="audio-diag"]');
    ok(await page.isVisible('.diag'), 'échec total : le message mène au diagnostic');
    await page.close();

    // ---------- 5. repli sur une voix du navigateur (simulée) ----------
    page = await newPage(FAKE_SYNTH);
    await page.route('**/*.mp3', r => r.abort());
    await page.click('[data-act="skip-test"]');
    await openEx(page);
    await page.locator('.course [data-act="say"]').first().click();
    await page.waitForSelector('.course [data-act="say"][aria-pressed="true"]', { timeout: 12000 }).then(() => ok(true, ''), () => ok(false, 'repli navigateur : lecture non confirmée'));
    const sp = await page.evaluate(() => window.__spoken[window.__spoken.length - 1]);
    ok(sp && sp.voice === 'Fake US' && sp.lang === 'en-US', 'repli navigateur : voix US choisie');
    ok(!(await page.$('#audio-toast')), 'repli navigateur : pas de message d’erreur');
    await page.close();

    // ---------- 6. exercice d'écoute dans une leçon ----------
    page = await newPage();
    await page.click('[data-act="skip-test"]');
    // Entraînement sur « be » : il contient toujours l'exercice d'écoute b7 (la leçon du jour est tirée au sort).
    await openEx(page);
    await page.click('.stepper [data-i="3"]');
    await page.click('.course [data-act="train"]');
    let seenListen = false;
    for (let i = 0; i < 16 && !seenListen; i++) {
      if (await page.$('.play [data-act="say"]')) {
        seenListen = true;
        // à l'arrivée sur l'exercice, la phrase est lue automatiquement
        await page.waitForSelector('.play [data-act="say"][aria-pressed="true"]', { timeout: 6000 }).then(() => ok(true, ''), () => ok(false, 'écoute : pas de lecture automatique confirmée'));
        await page.click('.play [data-act="say"]');
        ok(await page.evaluate(() => window.__plays.length) >= 2, 'écoute : « Écouter » relance la phrase depuis le début');
        await page.waitForSelector('.play [data-act="say"][aria-pressed="true"]', { timeout: 6000 }).then(() => ok(true, ''), () => ok(false, 'écoute : lecture non confirmée'));
        break;
      }
      if (!(await page.$('[data-act="idk"]'))) break;
      await page.click('[data-act="idk"]');
      await page.click('[data-act="continue"]');
    }
    ok(seenListen, 'leçon : un exercice d’écoute est proposé');
    await page.close();

    ok(errors.length === 0, `aucune erreur JavaScript (${errors.slice(0, 3).join(' | ')})`);
  } catch (e) {
    ok(false, 'exception : ' + (e && e.stack || e));
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`${pass} réussis, ${fail} échoués`);
  if (fail) { console.log(fails.map(f => ' ✗ ' + f).join('\n')); process.exit(1); }
})();

function window_count() {
  const M = require('../audio/manifest.js');
  return M.count * Object.keys(M.voices).length - M.withheld;
}
