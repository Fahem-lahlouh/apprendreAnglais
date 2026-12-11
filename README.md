# Anglais pas à pas

Application web pour apprendre l'anglais quand on est francophone et débutant,
avec trois objectifs : voyager, travailler, comprendre.

## Ce qu'elle fait

- **Mini-test de niveau** (12 questions au maximum, A0 → B1). Il s'arrête tout seul
  quand les questions deviennent trop difficiles, puis explique chaque erreur.
- **De vraies phrases** : construire une phrase avec des étiquettes (avec des mots pièges),
  traduire, compléter, corriger une phrase fausse, écrire ce qu'on entend, et des
  situations libres (« Au café : commande poliment un thé et un croissant »).
- **Correction expliquée en français** : le moteur aligne ta phrase sur les réponses
  attendues, surligne les mots fautifs, montre la correction et explique la règle
  (le -s de he/she/it, do/does, l'âge avec be, a/an, l'adjectif avant le nom,
  in/on/at, there is/are, did + base verbale, faux amis…).
- **Adaptation à tes erreurs** : une faute déclenche un exercice de rattrapage sur le
  même point dans la leçon, les points faibles reviennent dans les leçons suivantes,
  et les phrases ratées repassent en révision espacée (1, 2, 4, 8, 16 jours).
- **Progression et série de jours** : XP, objectif quotidien, série et record,
  calendrier des 5 dernières semaines, carnet d'erreurs, passage au niveau suivant
  quand tu réussis plus de 80 % des exercices de ton niveau.
- **Écoute fiable** : chaque phrase et chaque mot ont un enregistrement intégré
  (accent américain ou britannique), en vitesse normale ou lente, phrase entière ou
  mot par mot. Si un son ne peut pas être joué, la page le dit et propose un diagnostic.
- 126 exercices, 17 fiches de grammaire, thèmes Voyage / Boulot / Quotidien.
- **Vocabulaire en contexte** : 40 mots et expressions (travail, informatique, réunions, voyage,
  quotidien), par sens, avec construction, exemple, pièges, collocations, français et arabe.
- **Comprendre les temps** : 4 comparaisons (dont past continuous / past simple / used to) avec frise,
  contrastes et phrases à écrire.
- **Conversations guidées** : 4 situations de 5 répliques à écrire soi-même, avec un verdict
  (juste, juste mais moins naturel, registre, grammaire, sens, ou « impossible à évaluer »).
- **Dictionnaire contextuel** : toucher un mot anglais ouvre une fiche courte (mot de base, nature, forme,
  français, arabe, prononciation écrite, rôle dans la phrase, écoute) ; sélectionner plusieurs mots propose
  « Expliquer / Traduire ». Tout est local et fonctionne sans réseau. Détails : `docs/DICTIONNAIRE.md`.
- **Vocabulaire illustré** : 16 objets en image, par thèmes, avec recherche en anglais, français ou arabe.
  Chaque fiche donne le mot, son pluriel, la traduction française et arabe, la prononciation écrite dans les
  deux alphabets, l'écoute normale et lente, et deux phrases. Exercices avec l'image : image → mot,
  mot → image, écouter → image, le mot dans une phrase, écrire le mot, écrire la phrase. Détails et limites : `docs/V4.md`.
- **Accent américain ou britannique** (V5) : un réglage clair, appliqué partout sans recharger, avec mots d'essai,
  comparaison US / UK sur les fiches, aide écrite britannique pour 28 mots, et un message quand l'appareil doit
  lire avec une autre voix que celle demandée.
- **Mots par niveau** (V5) : 397 verbes, noms, adjectifs, adverbes, prépositions, connecteurs et expressions classés de
  A0 à C1 (niveaux proposés par l'appli), avec filtres par niveau, catégorie, thème et état, exemple traduit, écoute,
  favori et révision. Chaque mot réutilise sa fiche et sa carte existantes.
- **Comprendre des vidéos** (V5) : 3 vidéos originales (voix américaine de synthèse). On prépare 5 mots, on regarde
  sans sous-titres, on raconte par écrit ou à l'oral, on reçoit un retour fondé sur des points-clés validés (sans note
  chiffrée), on réécoute avec sous-titres, puis on redit. Détails, droits et limites : `docs/V5.md`.
- **100 verbes** (50 irréguliers, 50 réguliers) avec leurs trois formes, 10 temps conjugués et l'écoute.
- **Favoris, statuts et révisions** communs aux mots, verbes, règles, temps et expressions enregistrées.
- **S'enregistrer et se réécouter** : sans note de prononciation, rien n'est envoyé ni conservé.

L'audit de l'existant, l'architecture cible et la feuille de route vers la plateforme
complète (A0 à C1, arabe, prononciation, verbes, anglais IT…) sont dans
[`docs/AUDIT.md`](docs/AUDIT.md).

## Utiliser

L'appli doit être servie en **HTTP ou HTTPS**. Ouverte par double-clic (`file://`), elle s'affiche,
mais le navigateur bloque le chargement des enregistrements : elle le dit et passe à la voix du
navigateur, moins bonne.

```
npm ci        # une fois : installe Playwright, seul outil de test
npm start     # sert l'appli sur http://localhost:8080/
```

Aucune compilation. La progression est enregistrée dans le navigateur (bouton « Copier ma
progression » pour la transférer sur un autre appareil). Le micro (s'enregistrer pour se
réécouter) demande HTTPS ou `localhost`.

Publiée comme artefact Claude, la page utilise en plus, quand ils sont disponibles :
la correction des phrases libres par Claude, la voix de Claude pour les phrases sans
enregistrement, et la synchronisation de la progression avec ton compte.

Pas de son ? Réglages → « Tester le son » indique quel moteur fonctionne sur ton appareil.

## Structure

- `index.html` : la page et les pictogrammes
- `css/app.css` : le système de design (couleurs, composants, écrans)
- `js/lessons.js` : le parcours A0 → C1 et les leçons en 5 étapes
- `js/data.js` : le contenu (exercices, fiches, mini-test)
- `js/engine.js` : le moteur (normalisation, correction expliquée, adaptation, série)
- `js/audio.js` : la lecture audio (enregistrements → voix Claude → voix du navigateur)
- `js/cards.js` : favoris, statuts, révisions espacées, conversion de l'ancienne sauvegarde, fusion entre appareils
- `js/lexicon.js`, `js/tenses.js`, `js/scenarios.js` : vocabulaire, temps et conversations
- `js/dict.js` : dictionnaire contextuel (glossaire, formes → mot de base, constructions, passages)
- `js/pictures.js` : cartes illustrées (fiches, thèmes, validation, recherche) ; `img/vocab/` : les images
- `js/catalog.js` : catalogue des mots par niveau (A0 à C1), bâti sur les fiches existantes
- `js/videos.js` : vidéos, points-clés validés, correction d'un résumé ; `video/` : les fichiers MP4, les affiches et les repères de temps
- `js/verbs.js` : les 100 verbes et la conjugaison
- `js/judge.js` : verdict d'une phrase libre ; `js/recorder.js` : enregistrement de la voix
- `js/app.js` : l'interface
- `audio/us`, `audio/uk` : les enregistrements MP3 sources ; `audio/us-*.mp3`, `audio/uk-*.mp3` : les paquets chargés par l'appli (`tools/pack_audio.py`) ; `audio/manifest.js` : leur contenu
- `tools/` : serveur local (`serve.js`), contrôle des paquets audio (`check-audio.js`), archive de livraison (`bundle.js`), génération (`gen_audio.py`) et vérification (`verify_audio.py`) des enregistrements
- `tests/` : moteur, audio, et test de bout en bout dans Chromium
- `docs/V3.md` : état réel, tickets, recette Q01–Q35, procédure de test sur iPhone, limites
- `docs/V4.md` : vocabulaire illustré et 100 verbes (écart avec le pack V4, recette T01–T25, limites) ; `docs/v4/` : listes candidates du pack et rapport d'import
- `docs/V5.md` : accent US / UK, mots par niveau, vidéos (réemploi, fichiers, fonctions, tests par phase, droits, limites)
- `docs/AUDIT.md` : audit, architecture cible, feuille de route
- `docs/DESIGN.md` : refonte de l'interface (audit des écrans, système de design, vérifications, limites) ; captures dans `docs/captures/`

## Tests

```
npm ci             # installe la version exacte de Playwright (package-lock.json)
npm test           # moteur, audio, contenu, verbes, leçons, cartes, dictionnaire, images, import et V5 (Node seul)
npm run e2e        # audio, verbes, interface, V3, dictionnaire, galerie illustrée et V5 (iPhone émulé + ordinateur) dans Chromium
npm run import:check # contrôle des listes candidates du pack V4 (ne publie rien)
npm run audio:check  # chaque paquet audio est présent et intact (empreintes SHA-256)
npm run bundle     # dist/anglais-pas-a-pas.zip : archive complète, audio compris
```

`npm run e2e` a besoin d'un Chromium : `npx playwright install chromium` s'il n'y en a pas.
L'archive de livraison contient les paquets audio mais pas les enregistrements sources
(`audio/us/`, `audio/uk/`) : `npm test` contrôle alors les paquets seuls et le dit.

## Audio

Les enregistrements sont produits hors ligne avec [Piper](https://github.com/OHF-Voice/piper1-gpl)
et deux voix entraînées sur des lectures du domaine public (LibriVox) : `en_US-kristin-medium`
et `en_GB-cori-high`. Après avoir ajouté des phrases dans `js/data.js` :

```
pip install piper-tts faster-whisper
node tools/audio-texts.js > /tmp/texts.json
python -I tools/gen_audio.py /tmp/texts.json DOSSIER_DES_VOIX     # ne génère que ce qui manque
python -I tools/verify_audio.py /tmp/texts.json --voices DOSSIER_DES_VOIX   # retranscription de contrôle, régénère les fichiers mal reconnus
npm test                                                          # échoue si une phrase n'a pas son fichier
```

Le bilan du contrôle est dans [`audio/VERIFICATION.md`](audio/VERIFICATION.md).

Le fichier d'une phrase est nommé d'après son texte (`audioId` dans `js/audio.js`) : une
même phrase n'est enregistrée qu'une fois. Les phrases écrites par l'élève ou proposées
par Claude n'ont pas d'enregistrement : elles passent par la voix Claude (dans l'artefact)
ou par la voix du navigateur.

### Ajouter un exercice

Une ligne dans `ITEMS` (`js/data.js`). Les réponses acceptées sont séparées par `|`,
`(mot)` est facultatif et `[a/b]` propose des variantes :

```js
{id:'r9',l:1,t:'prep',th:'v',k:'tr',fr:"Je suis à la gare.",en:"I am at the (train) station.",n:"Un lieu précis : at."}
```

Les tests vérifient ensuite que chaque réponse est acceptée et qu'aucun détecteur
de faute ne se déclenche sur une phrase juste.
