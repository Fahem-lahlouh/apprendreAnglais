/* Dessine les images des vidéos originales (une image par phrase, sans texte anglais : l'image aide à comprendre,
   elle ne donne pas la réponse écrite). Usage : node tools/video-scenes.js DOSSIER_DE_SORTIE
   Sortie : <id>-<n>.png (1280 × 720) et <id>-poster.jpg. Utilisé par tools/gen_video.py. */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const V = require('../js/videos.js');
const SCENES = {
  'a1-new-job': [['👋', '🙂'], ['🆕', '🏢'], ['🏢', '🏙️'], ['🌅', '🚌'], ['📅', '👥', '🕙'], ['📞', '🧑‍🤝‍🧑']],
  'a2-lost-keys': [['🌅', '🔑', '❓'], ['👜', '🗄️', '🚪'], ['📱', '👨'], ['👉', '🍳'], ['🔑', '☕'], ['⏰', '🏃‍♀️', '🏢']],
  'b1-login-bug': [['👥', '💻', '🔐'], ['🙂', '✅', '😕', '❌'], ['📜', '🔍', '🔄'], ['↩️', '🧪', '✅'], ['🛠️', '👀', '🤝']]
};
const BG = ['#ecebff,#e4f0ff', '#e0f6ec,#e4f0ff', '#fff4d1,#ffeedd', '#e4f0ff,#ecebff', '#ffeedd,#ecebff', '#e0f6ec,#fff4d1'];
const page = (inner, bg) => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:1280px;height:720px;overflow:hidden}
body{display:grid;place-items:center;background:linear-gradient(135deg,${bg});font-family:"Noto Color Emoji","DejaVu Sans",sans-serif}
.row{display:flex;gap:70px;align-items:center}.e{font-size:210px;line-height:1;filter:drop-shadow(0 18px 24px rgba(40,32,110,.18))}.e.s{font-size:150px}
.n{position:absolute;left:44px;bottom:36px;display:flex;gap:12px}.n i{width:46px;height:10px;border-radius:9px;background:#1d1b3f22}.n i.on{background:#4f46e5}
.card{background:#fff;border-radius:56px;padding:70px 80px;min-width:900px;box-shadow:0 30px 80px -30px rgba(40,32,110,.35);text-align:center;font-family:"DejaVu Sans",sans-serif;color:#1d1b3f}
.card h1{font-size:92px;margin:30px 0 16px}.card p{font-size:64px;margin:0;color:#5d5a7c}.lv{display:inline-block;background:#4f46e5;color:#fff;border-radius:20px;padding:10px 30px;font-size:56px;font-weight:700}</style>${inner}`;
(async () => {
  const out = process.argv[2]; if (!out) { console.error('Dossier de sortie manquant'); process.exit(1); }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  for (const v of V.VIDEOS) {
    const sc = SCENES[v.id];
    if (!sc || sc.length !== v.cues.length) throw new Error(`${v.id} : ${sc ? sc.length : 0} images pour ${v.cues.length} phrases`);
    for (let i = 0; i < sc.length; i++) {
      await p.setContent(page(`<div class="row">${sc[i].map(e => `<span class="e ${sc[i].length > 3 ? 's' : ''}">${e}</span>`).join('')}</div><div class="n">${sc.map((x, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>`, BG[i % BG.length]));
      await p.screenshot({ path: path.join(out, `${v.id}-${i + 1}.png`) });
    }
    await p.setContent(page(`<div class="card"><span class="lv">${v.level}</span><h1>${v.title}</h1><p>${sc[0].join(' ')}</p></div>`, BG[0]));
    await p.screenshot({ path: path.join(out, `${v.id}-poster.jpg`), type: 'jpeg', quality: 82 });
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
