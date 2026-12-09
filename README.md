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
- 126 exercices, 17 fiches de grammaire, thèmes Voyage / Boulot / Quotidien.

## Utiliser

Ouvre `index.html` dans un navigateur : aucune installation, aucun serveur.
La progression est enregistrée dans le navigateur (bouton « Copier ma progression »
pour la transférer sur un autre appareil).

Publiée comme artefact Claude, la page utilise en plus, quand ils sont disponibles :
la correction des phrases libres par Claude, la voix de Claude pour l'écoute, et la
synchronisation de la progression avec ton compte.

## Structure

- `index.html` : la page et les styles
- `js/data.js` : le contenu (exercices, fiches, mini-test)
- `js/engine.js` : le moteur (normalisation, correction expliquée, adaptation, série)
- `js/app.js` : l'interface
- `tests/engine.test.js` : les tests du moteur (`node tests/engine.test.js`)

### Ajouter un exercice

Une ligne dans `ITEMS` (`js/data.js`). Les réponses acceptées sont séparées par `|`,
`(mot)` est facultatif et `[a/b]` propose des variantes :

```js
{id:'r9',l:1,t:'prep',th:'v',k:'tr',fr:"Je suis à la gare.",en:"I am at the (train) station.",n:"Un lieu précis : at."}
```

Les tests vérifient ensuite que chaque réponse est acceptée et qu'aucun détecteur
de faute ne se déclenche sur une phrase juste.
