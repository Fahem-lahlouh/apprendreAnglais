/* S'enregistrer pour se réécouter. Rien n'est envoyé : le son reste dans la mémoire de la page et disparaît
   quand on l'efface, quand on quitte l'écran ou quand on ferme la page. Aucune note n'est calculée.
   États : idle · asking (demande d'autorisation) · recording · ready (enregistrement à réécouter)
           · denied (micro refusé) · unavailable (pas de micro, page non sécurisée, navigateur sans enregistrement) */
(function (root) {
'use strict';
const MSG = {
  insecure: 'Le micro ne fonctionne que sur une page sécurisée (https).',
  unsupported: 'Ce navigateur ne permet pas d’enregistrer depuis cette page.',
  blocked: 'Le micro est bloqué dans cette page (c’est le cas quand l’appli est ouverte dans Claude).',
  denied: 'Tu as refusé l’accès au micro. Tu peux l’autoriser dans les réglages du navigateur, puis réessayer.',
  nomic: 'Aucun micro n’a été trouvé sur cet appareil.',
  failed: 'L’enregistrement n’a pas pu démarrer.'
};
function create(win) {
  win = win || root;
  const R = { state: 'idle', why: '', url: null, key: null, ms: 0, max: 15000 };
  let stream = null, rec = null, chunks = [], t0 = 0, timer = null, listeners = [];
  const emit = () => listeners.forEach(f => { try { f(R); } catch (e) { /* écouteur */ } });
  R.on = f => { listeners.push(f); };
  R.support = () => {
    if (win.isSecureContext === false) return 'insecure';
    if (!win.navigator || !win.navigator.mediaDevices || !win.navigator.mediaDevices.getUserMedia || !win.MediaRecorder) return 'unsupported';
    return '';
  };
  function free() {
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    clearTimeout(timer); timer = null; rec = null;
  }
  R.discard = () => { if (R.url) { win.URL.revokeObjectURL(R.url); R.url = null; } R.ms = 0; if (R.state === 'ready') R.state = 'idle'; emit(); };
  R.reset = () => { if (rec && rec.state !== 'inactive') { rec.onstop = null; try { rec.stop(); } catch (e) { /* déjà arrêté */ } } free(); if (R.url) { win.URL.revokeObjectURL(R.url); R.url = null; } R.state = 'idle'; R.why = ''; R.key = null; R.ms = 0; emit(); };
  R.start = async key => {
    const no = R.support();
    R.reset(); R.key = key;
    if (no) { R.state = 'unavailable'; R.why = MSG[no]; emit(); return false; }
    R.state = 'asking'; emit();
    try { stream = await win.navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) {
      const n = e && e.name;
      if (n === 'NotFoundError' || n === 'OverconstrainedError') { R.state = 'unavailable'; R.why = MSG.nomic; }
      else if (n === 'NotAllowedError' || n === 'SecurityError') {
        // Refus de l'élève, ou micro interdit par la page qui héberge l'appli : la permission dit lequel, quand elle est lisible.
        let blocked = false;
        try { blocked = win.document && win.document.featurePolicy && !win.document.featurePolicy.allowsFeature('microphone'); } catch (x) { /* inconnu */ }
        R.state = blocked ? 'unavailable' : 'denied'; R.why = blocked ? MSG.blocked : MSG.denied;
      } else { R.state = 'unavailable'; R.why = MSG.failed; }
      emit(); return false;
    }
    if (R.key !== key) { free(); return false; } // l'élève a changé de phrase pendant la demande
    try {
      chunks = [];
      rec = new win.MediaRecorder(stream);
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        const type = (rec && rec.mimeType) || (chunks[0] && chunks[0].type) || 'audio/webm';
        R.ms = Date.now() - t0;
        free();
        if (!chunks.length) { R.state = 'unavailable'; R.why = MSG.failed; emit(); return; }
        R.url = win.URL.createObjectURL(new win.Blob(chunks, { type })); chunks = [];
        R.state = 'ready'; emit();
      };
      rec.start(); t0 = Date.now(); R.state = 'recording'; emit();
      timer = setTimeout(() => R.stop(), R.max);
      return true;
    } catch (e) { free(); R.state = 'unavailable'; R.why = MSG.failed; emit(); return false; }
  };
  R.stop = () => { if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e) { free(); R.state = 'idle'; emit(); } } };
  return R;
}
const Recorder = { create, MSG };
if (typeof module !== 'undefined' && module.exports) module.exports = Recorder;
else root.Recorder = Recorder;
})(typeof self !== 'undefined' ? self : this);
