/* Petit serveur local sans dépendance : node tools/serve.js [port]
   L'appli doit être servie en HTTP(S) : ouverte en file://, le navigateur bloque fetch()
   et les enregistrements intégrés ne se chargent pas (voir README, « Utiliser »). */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8' };
function create(root = ROOT) {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.normalize(path.join(root, p));
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (err, buf) => {
      if (err) { res.writeHead(404); return res.end('Introuvable'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': buf.length, 'Cache-Control': 'no-store' });
      res.end(buf);
    });
  });
}
if (require.main === module) {
  const port = +process.argv[2] || 8080;
  create().listen(port, () => console.log(`Anglais pas à pas : http://localhost:${port}/`));
}
module.exports = { create };
