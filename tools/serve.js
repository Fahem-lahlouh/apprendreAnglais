/* Petit serveur local sans dépendance : node tools/serve.js [port]
   L'appli doit être servie en HTTP(S) : ouverte en file://, le navigateur bloque fetch()
   et les enregistrements intégrés ne se chargent pas (voir README, « Utiliser »). */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8' };
function create(root = ROOT) {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.normalize(path.join(root, p));
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (err, buf) => {
      if (err) { res.writeHead(404); return res.end('Introuvable'); }
      const head = { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
      // Lecture partielle : Safari (iPhone) l'exige pour lire une vidéo.
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (m && (m[1] || m[2])) {
        const start = m[1] ? +m[1] : Math.max(0, buf.length - +m[2]), end = m[1] && m[2] ? Math.min(+m[2], buf.length - 1) : buf.length - 1;
        if (start > end || start >= buf.length) { res.writeHead(416, { 'Content-Range': `bytes */${buf.length}` }); return res.end(); }
        res.writeHead(206, Object.assign(head, { 'Content-Range': `bytes ${start}-${end}/${buf.length}`, 'Content-Length': end - start + 1 }));
        return res.end(buf.subarray(start, end + 1));
      }
      res.writeHead(200, Object.assign(head, { 'Content-Length': buf.length }));
      res.end(buf);
    });
  });
}
if (require.main === module) {
  const port = +process.argv[2] || 8080;
  create().listen(port, () => console.log(`Anglais pas à pas : http://localhost:${port}/`));
}
module.exports = { create };
