# Dictionnaire intelligent contextuel

Toucher un mot anglais, n'importe où dans un contenu d'apprentissage, ouvre une fiche courte près du mot.
Sélectionner plusieurs mots ou une phrase fait apparaître un bouton « Expliquer / Traduire ».
Tout vient de données locales : aucune connexion n'est nécessaire, et aucun service payant n'est utilisé.

## 1. Avant de coder : ce qui existait et ce qui a été ajouté

| Fonctionnalité | Existant réutilisé | Modification | Fichiers | Risques | Tests |
|---|---|---|---|---|---|
| Sens d'un mot | 50 verbes (`verbs.js`), 40 fiches de vocabulaire (`lexicon.js`), traductions arabes | Glossaire de 410 mots de base, avec nature, français, arabe | `js/dict.js` | Traductions non relues par un locuteur natif | `tests/dict.test.js` : chaque mot affiché par l'appli est connu |
| Forme → mot de base | Formes irrégulières de `verbs.js` | Table d'irréguliers, règles -s / -ed / -ing, comparatifs, formes contractées | `js/dict.js` | Mots hors contenu non reconnus | idem (worked, drank, went, better…) |
| Rôle dans la phrase | — | Détection de 16 constructions (past continuous, present perfect, will, be going to, used to, modaux…) | `js/dict.js` | Règles simples : phrases très complexes mal analysées | idem + parcours réel |
| Prononciation écrite | `Pron.pronounce` (lettres françaises et arabes) | Aucune : réutilisé tel quel, toujours marqué « approximation » | — | Approximation | parcours réel |
| Écoute | Lecteur `audio.js`, 1566 enregistrements US / UK, boutons `say` / `say-slow` | Aucune : la fiche utilise les mêmes boutons | `js/app.js` | Passage sans enregistrement → voix de l'appareil | parcours réel (lecture démarrée) |
| Favoris, statuts, révisions | Cartes `cards.js` (favori, En cours, Difficile, Appris, À réviser, répétition espacée) | Deux nouveaux types de carte : `word:<mot>` et `phr:<empreinte>` ; les verbes et le vocabulaire gardent leurs cartes | `js/app.js` | Doublons → évités par identifiant stable | parcours réel |
| Traduction de phrase | Toutes les phrases de l'appli ont déjà leur traduction | Index des paires connues (`addPair`, `translate`) | `js/dict.js`, `js/app.js` | Passage partiel : pas de traduction d'ensemble | unitaires + parcours réel |
| Mot ou passage inconnu | `askAI` (Claude dans l'artefact) | Appel seulement sur demande, mis en cache, affiché « non vérifié » | `js/app.js` | Claude indisponible hors artefact | circuit testé avec un faux service |
| Interface | Jetons de couleurs, boutons, mode sombre, RTL | Fiche flottante / panneau du bas, bouton de sélection | `js/app.js`, `css/app.css` | Safari iPhone non essayé pour de vrai | `tests/e2e-dict.js` |

## 2. Architecture

- **`js/dict.js`** (nouveau, sans dépendance au navigateur, testable dans Node)
  - `lookup(mot, phrase, rang)` : mot de base, nature, forme, sens, rôle dans la phrase, carte à utiliser, ambiguïté.
  - `constructions(phrase)` : les constructions repérées et les mots qui les composent.
  - `explain(passage)` : traduction si elle est connue, constructions, mot à mot, prononciation, identifiant.
  - `locate(texte, position)` : le mot, sa phrase et son rang à partir d'un point du texte.
  - `addPair` / `translate` : les traductions déjà écrites dans l'appli.
- **`js/app.js`**, section « dictionnaire intelligent contextuel » : un seul composant pour toute l'appli.
  - Un écouteur de clic sur le document trouve le mot sous le doigt (`caretPositionFromPoint` /
    `caretRangeFromPoint`) dans toute zone marquée `lang="en"`. Rien n'est ajouté au HTML des écrans :
    le contenu ajouté plus tard est donc couvert sans rien faire.
  - Sont ignorés : boutons, liens, champs, listes déroulantes, zones éditables.
  - `selectionchange` (attente de 250 ms, aucun appel réseau) affiche le bouton « Expliquer / Traduire ».
    La sélection du navigateur n'est jamais modifiée : copier reste possible.
  - Fiche flottante sous le mot à partir de 600 px de large ; panneau en bas de l'écran en dessous.
  - Entrée au clavier et au lecteur d'écran : le bouton « livre » à côté des boutons d'écoute ouvre le panneau,
    dont chaque mot est un bouton. Échap ferme et rend le focus.
  - Dans un exercice, le dictionnaire reste fermé tant que la réponse n'est pas donnée (il soufflerait la solution).
- **Ordre des sources** : données locales → traductions de l'appli → Claude, seulement si la personne le demande
  et si l'artefact l'autorise. Réponses de Claude gardées dans `localStorage` (`anglais-pas-a-pas.dict`,
  150 entrées au plus, effacées par « Tout effacer »), clé = mot + phrase.
- **Cartes** : `verb:<base>` et `lex:<sens>` existants sont réutilisés ; sinon `word:<mot de base>` (avec son sens
  et sa phrase d'origine) ou `phr:<empreinte du texte>` (avec le texte et sa traduction). Elles apparaissent dans
  « Mes favoris » et « à revoir », et donnent de vrais exercices (reconnaître le sens, écrire le mot,
  traduire l'expression).

## 3. Les dix scénarios demandés

| # | Scénario | Résultat |
|---|---|---|
| 1 | Clic sur `worked` / `working` | mot de base `work`, nature, français, arabe, prononciation, écoute — vérifié |
| 2 | Clic sur `was` dans « I was working » | prétérit de `to be`, auxiliaire du past continuous — vérifié |
| 3 | Sélection de `was working` | construction expliquée, prononciation ; pas de traduction d'ensemble hors Claude, et c'est dit — vérifié |
| 4 | Sélection d'une phrase complète | traduction française et arabe, constructions, audio — vérifié |
| 5 | Bouton d'écoute | le lecteur démarre et les octets audio arrivent (pas d'écoute humaine) — vérifié |
| 6 | Favori puis retour dans favoris et révisions | mot, verbe et expression retrouvés, exercice lancé et compté — vérifié |
| 7 | iPhone : sélection de plusieurs mots | **émulation tactile de Chromium seulement** ; aucun vrai iPhone ni Safari |
| 8 | Mots ambigus | `bank`, `read`, `work`, `book`, `left`, `like` : sens choisi si la phrase le permet, sinon tous montrés — vérifié |
| 9 | Sélection dans une correction d'exercice | correction et progression intactes — vérifié |
| 10 | Réseau coupé | fiche et panneau complets (données locales) ; la demande à Claude affiche « Pas de connexion » — vérifié |

## 4. Tests réellement exécutés

- `npm test` : 7 séries, dont `tests/dict.test.js` (605 vérifications).
- `npm run e2e` : 5 parcours dans Chromium, dont `tests/e2e-dict.js` (118 vérifications) : souris, clavier,
  double et triple clic, sélection, exercice, fenêtres, hors ligne, français seul, arabe seul,
  largeurs 375 / 390 / 430 / 768 / 1280, téléphone tactile émulé.
- Captures : `docs/captures/dico-*.png`.

## 5. Limites connues

- **Aucun essai sur un vrai iPhone (Safari), un vrai Android ni avec VoiceOver / TalkBack.**
- **Claude** (mot ou passage inconnu) : seul le circuit est testé, avec un faux service. Il n'existe que dans
  l'artefact Claude ; ailleurs, la fiche dit simplement que le mot est absent.
- **Darija algérienne** : non proposée. Je n'ai pas de source vérifiée, et une darija approximative serait pire
  que rien.
- **Alphabet phonétique** : affiché seulement pour les mots qui l'ont déjà dans le vocabulaire.
- **Passage partiel** (« was working ») : mot à mot, grammaire et prononciation, mais pas de traduction d'ensemble
  sans Claude.
- **Audio d'un passage partiel** : pas d'enregistrement ; voix de l'appareil si elle existe, sinon c'est indiqué.
- Le glossaire couvre les mots du contenu de l'appli (410 mots de base), pas tout l'anglais. Traductions arabes
  et prononciations écrites non relues par un locuteur natif.
- L'écran d'accueil n'affiche aucune phrase anglaise : il n'y a donc rien à y toucher.

## 6. Services externes et évolutions possibles

- Aucun service externe n'est requis. Aucune clé n'est présente dans le code.
- Évolutions possibles, à décider : dictionnaire plus large (fichier lexical libre embarqué), darija algérienne
  relue par un locuteur, alphabet phonétique pour tous les mots, enregistrements pour les passages les plus
  sélectionnés, phrase du jour sur l'accueil.
