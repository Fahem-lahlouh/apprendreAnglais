/* Contrôle de livraison des paquets audio.
   node tools/check-audio.js          vérifie que chaque paquet du manifeste existe, a la bonne taille,
                                      la bonne empreinte SHA-256 et que chaque enregistrement commence par une trame MP3.
   node tools/check-audio.js --write  (après tools/pack_audio.py) réécrit audio/checksums.json. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = path.join(__dirname, '..', 'audio');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const isMp3 = (b, o) => (b[o] === 0x49 && b[o + 1] === 0x44 && b[o + 2] === 0x33) || (b[o] === 0xff && (b[o + 1] & 0xe0) === 0xe0);
function check(dir = DIR, sums) {
  const M = require(path.join(dir, 'manifest.js'));
  sums = sums || JSON.parse(fs.readFileSync(path.join(dir, 'checksums.json'), 'utf8'));
  const errors = []; let packs = 0, clips = 0, bytes = 0;
  const ids = new Set(M.ids.split(' '));
  for (const acc of Object.keys(M.voices)) {
    const seen = new Set();
    for (const [c, list] of Object.entries(M.packs[acc])) {
      const name = `${acc}-${c}.mp3`;
      let b; try { b = fs.readFileSync(path.join(dir, name)); } catch (e) { errors.push(`${name} : fichier absent`); continue; }
      packs++; bytes += b.length;
      if (sums[name] !== sha(b)) errors.push(`${name} : empreinte différente de audio/checksums.json`);
      let off = 0;
      for (const e of list.split(',')) {
        const [id, len] = e.split(':');
        if (off + +len > b.length || +len < 2000 || !isMp3(b, off)) errors.push(`${name} : enregistrement ${id} invalide`);
        seen.add(id); off += +len; clips++;
      }
      if (off !== b.length) errors.push(`${name} : taille ${b.length}, attendu ${off}`);
    }
    for (const id of seen) if (!ids.has(id)) errors.push(`${acc} : ${id} dans un paquet mais absent du manifeste`);
  }
  // Certains mots isolés sont volontairement retirés (prononciation non confirmée) : l'appli les lit avec une autre voix.
  const missing = ids.size * Object.keys(M.voices).length - clips;
  if (missing !== (M.withheld || 0)) errors.push(`${missing} enregistrement(s) manquant(s), ${M.withheld || 0} retrait(s) annoncé(s)`);
  return { errors, packs, clips, bytes };
}
function write(dir = DIR) {
  const out = {};
  for (const f of fs.readdirSync(dir).filter(f => /^(us|uk)-[0-9a-f]\.mp3$/.test(f)).sort()) out[f] = sha(fs.readFileSync(path.join(dir, f)));
  fs.writeFileSync(path.join(dir, 'checksums.json'), JSON.stringify(out, null, 1) + '\n');
  return out;
}
if (require.main === module) {
  if (process.argv.includes('--write')) console.log(`${Object.keys(write()).length} empreintes écrites dans audio/checksums.json`);
  const r = check();
  r.errors.slice(0, 20).forEach(e => console.log(' ✗ ' + e));
  console.log(`${r.packs} paquets, ${r.clips} enregistrements, ${(r.bytes / 1048576).toFixed(1)} Mo : ${r.errors.length ? r.errors.length + ' erreur(s)' : 'tout est présent et intact'}`);
  process.exit(r.errors.length ? 1 : 0);
}
module.exports = { check, write };
