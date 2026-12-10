#!/usr/bin/env node
/* Import contrôlé des listes candidates du pack V4 (docs/v4/*.csv).
   Ce script ne publie RIEN : il compare les lignes candidates à ce que l'application contient déjà
   et dit, ligne par ligne, ce qui est déjà publié, ce qui est en double et ce qui manque pour publier.
   Usage : node tools/import-check.js [--write]   (--write écrit docs/v4/RAPPORT_IMPORT.md) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const VB = require(path.join(ROOT, 'js/verbs.js'));
const PX = require(path.join(ROOT, 'js/pictures.js'));
const DC = require(path.join(ROOT, 'js/dict.js'));

const PLACEHOLDER = /^(a_|à_)?(reviser|completer|rediger|determiner|creer|valider)$|^a_[a-z_]+$|^brouillon/i;
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift().map(h => h.trim());
  return rows.map((r, n) => { const o = { _line: n + 2 }; head.forEach((h, i) => { o[h] = (r[i] || '').trim(); }); return o; });
}
const empty = v => !v || PLACEHOLDER.test(v);

function checkVerbs(rows, verbs) {
  verbs = verbs || VB.VERBS;
  const have = new Map(verbs.map(v => [v.base, v]));
  const seen = new Map(), out = { total: rows.length, published: [], differs: [], duplicates: [], incomplete: [], ready: [], invalid: [] };
  for (const r of rows) {
    const k = (r.lemma || '').toLowerCase();
    if (!/^[a-z]+( [a-z]+)?$/.test(k)) { out.invalid.push({ line: r._line, lemma: r.lemma, why: 'lemme vide ou mal formé' }); continue; }
    if (seen.has(k)) { out.duplicates.push({ line: r._line, lemma: k, first: seen.get(k) }); continue; }
    seen.set(k, r._line);
    const missing = ['french', 'arabic', 'past', 'past_participle', 'pron_fr', 'pron_ar'].filter(f => empty(r[f]));
    const v = have.get(k);
    if (v) {
      // Collision : le verbe existe déjà. La fiche publiée n'est jamais écrasée ; on signale seulement les écarts.
      const diff = [];
      if (!empty(r.past) && r.past !== v.past) diff.push(`prétérit ${r.past} ≠ ${v.past}`);
      if (!empty(r.past_participle) && r.past_participle !== v.pp) diff.push(`participe ${r.past_participle} ≠ ${v.pp}`);
      (diff.length ? out.differs : out.published).push({ line: r._line, lemma: k, csvFr: r.french, appFr: v.fr, diff });
    } else if (missing.length) out.incomplete.push({ line: r._line, lemma: k, missing });
    else out.ready.push({ line: r._line, lemma: k });
  }
  return out;
}

function checkWords(rows) {
  const cards = new Map(PX.CARDS.map(c => [c.lemma, c]));
  const seen = new Map(), out = { total: rows.length, published: [], duplicates: [], incomplete: [], ambiguous: [], known: 0, invalid: [] };
  for (const r of rows) {
    const k = (r.english || '').toLowerCase();
    if (!k) { out.invalid.push({ line: r._line, why: 'mot anglais vide' }); continue; }
    if (seen.has(k)) { out.duplicates.push({ line: r._line, word: k, first: seen.get(k) }); continue; }
    seen.set(k, r._line);
    if (cards.has(k) || PX.CARDS.some(c => c.en === k)) { out.published.push({ line: r._line, word: k }); continue; }
    const look = /^[a-z]+$/.test(k) ? DC.lookup(k, '') : null;
    if (look && look.known) out.known++;
    // Un mot qui est aussi un verbe courant (watch, book, park…) demande une image choisie pour le bon sens.
    if (VB.VERBS.some(v => v.base === k)) out.ambiguous.push({ line: r._line, word: k });
    const missing = ['french', 'arabic', 'level', 'image', 'pronunciation'].filter(f => empty(r[f]));
    out.incomplete.push({ line: r._line, word: k, category: r.category, missing, inDict: !!(look && look.known) });
  }
  return out;
}

function report() {
  const dir = path.join(ROOT, 'docs/v4');
  const verbs = checkVerbs(parseCSV(fs.readFileSync(path.join(dir, 'VERBES_SUPPLEMENTAIRES_A_VALIDER.csv'), 'utf8')));
  const words = checkWords(parseCSV(fs.readFileSync(path.join(dir, 'VOCABULAIRE_CANDIDATS_A_ENRICHIR.csv'), 'utf8')));
  const L = [];
  L.push('# Rapport d’import contrôlé — listes candidates du pack V4', '',
    'Produit par `node tools/import-check.js --write`. Ce rapport ne publie rien : il compare les lignes du pack à l’application.', '',
    '## Verbes (`VERBES_SUPPLEMENTAIRES_A_VALIDER.csv`)', '',
    `- Lignes candidates : **${verbs.total}**`,
    `- Déjà publiées dans l’application (fiche existante conservée, non écrasée) : **${verbs.published.length + verbs.differs.length}**`,
    `- Dont écart entre le fichier et la fiche publiée : **${verbs.differs.length}**`,
    `- Doublons dans le fichier : **${verbs.duplicates.length}**`,
    `- Lignes mal formées : **${verbs.invalid.length}**`,
    `- Restent à compléter et relire avant publication : **${verbs.incomplete.length}**`,
    `- Complètes dans le fichier, prêtes pour relecture : **${verbs.ready.length}**`, '',
    `Verbes publiés aujourd’hui dans l’application : **${VB.VERBS.length}** (dont ${VB.VERBS.filter(v => v.irregular).length} irréguliers).`, '');
  if (verbs.published.length) L.push('### Collisions (déjà dans l’application)', '', '| Ligne | Verbe | Traduction du fichier | Traduction publiée |', '|---|---|---|---|',
    ...verbs.published.map(x => `| ${x.line} | ${x.lemma} | ${x.csvFr} | ${x.appFr} |`), '');
  if (verbs.differs.length) L.push('### Écarts de formes', '', ...verbs.differs.map(x => `- ligne ${x.line}, ${x.lemma} : ${x.diff.join(' ; ')}`), '');
  if (verbs.duplicates.length) L.push('### Doublons', '', ...verbs.duplicates.map(x => `- ligne ${x.line}, ${x.lemma} (déjà ligne ${x.first})`), '');
  L.push('### À compléter', '', 'Champs encore vides ou marqués « à réviser » dans le fichier : prétérit, participe, prononciations. Rien de tout cela n’est affiché dans l’application.', '',
    verbs.incomplete.map(x => x.lemma).join(', '), '');
  L.push('## Vocabulaire (`VOCABULAIRE_CANDIDATS_A_ENRICHIR.csv`)', '',
    `- Lignes candidates : **${words.total}**`,
    `- Déjà publiées comme cartes illustrées : **${words.published.length}**${words.published.length ? ' (' + words.published.map(x => x.word).join(', ') + ')' : ''}`,
    `- Doublons dans le fichier : **${words.duplicates.length}**${words.duplicates.length ? ' (' + words.duplicates.map(x => `${x.word} l.${x.line}`).join(', ') + ')' : ''}`,
    `- Sans image, sans niveau et sans prononciation validée (donc non publiables) : **${words.incomplete.length}**`,
    `- Parmi elles, mots déjà connus du dictionnaire de l’application (clic sur un mot) : **${words.known}**`,
    `- Mots qui sont aussi un verbe publié, image à choisir selon le sens : **${words.ambiguous.length}**${words.ambiguous.length ? ' (' + words.ambiguous.map(x => x.word).join(', ') + ')' : ''}`, '',
    `Cartes illustrées publiées aujourd’hui : **${PX.CARDS.length}**.`, '',
    '### Par thème, ce qui attend une image', '');
  const by = {};
  for (const x of words.incomplete) (by[x.category] = by[x.category] || []).push(x.word);
  for (const c of Object.keys(by)) L.push(`- **${c}** (${by[c].length}) : ${by[c].join(', ')}`);
  L.push('');
  return { verbs, words, text: L.join('\n') };
}

if (require.main === module) {
  const r = report();
  if (process.argv.includes('--write')) { fs.writeFileSync(path.join(ROOT, 'docs/v4/RAPPORT_IMPORT.md'), r.text); console.log('docs/v4/RAPPORT_IMPORT.md écrit'); }
  console.log(`Verbes : ${r.verbs.total} lignes, ${r.verbs.published.length + r.verbs.differs.length} déjà publiés, ${r.verbs.duplicates.length} doublons, ${r.verbs.incomplete.length} à compléter, ${r.verbs.ready.length} prêts.`);
  console.log(`Vocabulaire : ${r.words.total} lignes, ${r.words.published.length} déjà en carte, ${r.words.duplicates.length} doublons, ${r.words.incomplete.length} sans image/niveau/prononciation, ${r.words.ambiguous.length} ambigus.`);
}
module.exports = { parseCSV, checkVerbs, checkWords, report };
