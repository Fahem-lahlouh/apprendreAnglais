/* Fabrique l'archive de livraison complète : node tools/bundle.js
   → dist/anglais-pas-a-pas.zip (appli, paquets audio, tests, outils, docs).
   Les enregistrements sources audio/us/ et audio/uk/ n'y sont pas : les paquets audio/us-*.mp3 et
   audio/uk-*.mp3 contiennent les mêmes sons, et npm test vérifie alors les paquets seuls. */
'use strict';
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'dist', 'anglais-pas-a-pas.zip');
const r = require('./check-audio.js').check();
if (r.errors.length) { console.error('Paquets audio incomplets :\n' + r.errors.join('\n')); process.exit(1); }
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.rmSync(OUT, { force: true });
const audio = fs.readdirSync(path.join(ROOT, 'audio')).filter(f => fs.statSync(path.join(ROOT, 'audio', f)).isFile()).map(f => 'audio/' + f);
execFileSync('zip', ['-qr', OUT, 'index.html', 'css', 'js', 'img', 'video', 'docs', 'tests', 'tools', 'README.md', 'package.json', 'package-lock.json', ...audio], { cwd: ROOT, stdio: 'inherit' });
console.log(`${path.relative(ROOT, OUT)} : ${(fs.statSync(OUT).size / 1048576).toFixed(1)} Mo, ${r.packs} paquets audio (${r.clips} enregistrements)`);
