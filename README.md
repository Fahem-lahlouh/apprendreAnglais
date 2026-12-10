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

L'audit de l'existant, l'architecture cible et la feuille de route vers la plateforme
complète (A0 à C1, arabe, prononciation, verbes, anglais IT…) sont dans
[`docs/AUDIT.md`](docs/AUDIT.md).

## Utiliser

Ouvre `index.html` dans un navigateur : aucune installation, aucun serveur.
La progression est enregistrée dans le navigateur (bouton « Copier ma progression »
pour la transférer sur un autre appareil).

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
- `js/app.js` : l'interface
- `audio/us`, `audio/uk` : les enregistrements MP3 sources ; `audio/us-*.mp3`, `audio/uk-*.mp3` : les paquets chargés par l'appli (`tools/pack_audio.py`) ; `audio/manifest.js` : leur contenu
- `tools/` : génération (`gen_audio.py`) et vérification (`verify_audio.py`) des enregistrements
- `tests/` : moteur, audio, et test de bout en bout dans Chromium
- `docs/AUDIT.md` : audit, architecture cible, feuille de route
- `docs/DESIGN.md` : refonte de l'interface (audit des écrans, système de design, vérifications, limites) ; captures dans `docs/captures/`

## Tests

```
npm test       # moteur de correction + audio + contenu + verbes + leçons (Node seul)
npm run e2e    # audio, verbes et parcours complet de l'interface dans Chromium (Playwright)
```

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
