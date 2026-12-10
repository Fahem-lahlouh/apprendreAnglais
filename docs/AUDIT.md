# Audit, architecture cible et feuille de route

Date : 9 décembre 2026. Branche : `claude/sweet-babbage-ocvfn1`.

> Mise à jour du 10 décembre 2026 : l'état réel après la V3 (vocabulaire, temps, conversations, cartes,
> enregistrement de la voix), la recette Q01–Q35 et les limites sont dans [`V3.md`](V3.md).

Ce document répond à la première étape demandée : auditer l'existant avant toute grosse modification, proposer une architecture et une feuille de route réalistes, puis corriger en priorité la lecture audio. La phase 1 (audio) est réalisée et testée ; son bilan est en fin de document (§ 10).

---

## 1. État des lieux

### 1.1 Architecture et technologies

| Élément | Constat |
|---|---|
| Type d'application | Site statique, sans serveur ni étape de compilation. Fonctionne en ouvrant `index.html`, sur n'importe quel hébergement statique, ou comme artefact Claude. |
| Langage | JavaScript « vanilla » (ES2020), HTML, CSS. Pas de framework, pas de TypeScript. |
| Découpage | `js/data.js` (contenu), `js/engine.js` (correction, adaptation, progression ; exécutable sous Node), `js/app.js` (interface), `index.html` (gabarit et styles). Phase 1 : `js/audio.js` (lecture audio) et `audio/` (enregistrements). |
| Rendu | Rendu par chaînes HTML (`innerHTML`) avec échappement systématique (`esc`). Délégation des clics par `data-act`. |
| Stockage | `localStorage` (clé `anglais-pas-a-pas.v1`) ; dans Claude, synchronisation avec un document privé par utilisateur (capacités `db` et `user`), fusion « le plus récent gagne ». Export/import manuel en JSON. |
| Services externes | Uniquement dans l'artefact Claude : `sample` (correction des phrases libres par Claude), `tts` (voix Claude). Aucune clé d'API dans le code. |
| Tests | `tests/engine.test.js` (841 vérifications du moteur de correction). Phase 1 : `tests/audio.test.js` et `tests/e2e-audio.js`. |
| Volume | ~2 900 lignes de code. 126 exercices (A0 à B1), 17 fiches de grammaire, mini-test de 12 questions. |

### 1.2 Écrans

Accueil (introduction), mini-test de niveau, résultat du test, tableau de bord (ligne de progression, leçon du jour, série, objectif, points faibles, carnet d'erreurs, fiches, réglages), leçon (6 types d'exercices + correction détaillée), bilan de leçon, fenêtres (fiche de grammaire, confirmation, export/import, et en phase 1 : diagnostic audio).

### 1.3 Ce qui marche bien (à conserver)

- **Moteur de correction** : alignement mot à mot, tolérance aux fautes de frappe, plusieurs formulations acceptées (syntaxe `a|b`, `(facultatif)`, `[x/y]`), ~40 détecteurs d'erreurs typiques des francophones avec explication de la règle. Couvert par 841 vérifications.
- **Adaptation** : force par point de grammaire, boîtes de Leitner, exercice de rattrapage immédiat après une erreur, proposition de passage au niveau supérieur sur des données réelles.
- **Série et progression** calculées à partir des leçons réellement terminées.
- **Séparation contenu / logique / interface** déjà amorcée : c'est la base de l'architecture cible, inutile de tout réécrire.

### 1.4 Anomalie audio : diagnostic

Reproduction : dans Chromium sans voix de synthèse installée, `speechSynthesis.speak()` déclenche l'erreur `synthesis-failed`. L'ancienne version affichait quand même le bouton et ignorait l'erreur, d'où un clic sans aucun son ni message.

Défauts trouvés dans l'ancien code (`js/app.js`, fonction `speak`) :

1. Le bouton s'affichait dès que `speechSynthesis` existait, même sans aucune voix anglaise (cas fréquent : Linux, certains Android, navigateurs intégrés à des applis).
2. Toutes les erreurs étaient avalées (`catch` vide) : aucun retour visible pour l'utilisateur.
3. Pas d'attente de l'événement `voiceschanged` : au premier clic, la liste des voix est souvent vide.
4. `cancel()` suivi immédiatement de `speak()` : Chrome perd parfois la phrase.
5. Quand la voix Claude échouait, le repli vers la voix du navigateur se faisait après une attente, donc hors du geste de l'utilisateur (Safari peut alors bloquer).
6. Aucune vérification que la lecture avait réellement démarré.
7. Sur iPhone, le mode silencieux coupe la synthèse vocale du navigateur.

Correction (phase 1) : voir § 10.

### 1.5 Reconnaissance vocale

Aucune infrastructure n'existe encore. Pistes vérifiées :

- `SpeechRecognition` (Web Speech API) : présente dans Chrome, mais elle envoie l'audio aux serveurs de Google, et elle n'existe pas dans Firefox.
- **Dans l'artefact Claude, le micro brut est refusé** : la page tourne dans un cadre isolé où `getUserMedia` et `SpeechRecognition` sont bloqués. La seule voie est la capacité `dictation`, qui renvoie du texte (navigateur Chromium ou application de bureau) et jamais le son.
- Conséquence : dans l'artefact, on peut faire « je parle → texte reconnu → comparaison avec la cible ». En revanche, réécouter sa propre voix, comparer deux enregistrements ou envoyer l'audio à un service d'évaluation phonétique exige que l'appli soit aussi hébergée hors de Claude (voir § 3.2).
- Dans tous les cas, une transcription dit quels mots ont été reconnus, pas si les sons étaient bien prononcés (voir § 4).

### 1.6 Sécurité, navigation, performance, UX

- **Sécurité** : pas de clé d'API dans le frontend ; contenu dynamique échappé ; données uniquement locales ou dans le document privé de l'utilisateur.
- **Navigation** : tout est sur une seule page d'accueil très longue. Il n'y a ni menu, ni rubriques (vocabulaire, verbes, etc.), ni URL par écran, et le bouton « retour » du navigateur n'a aucun effet.
- **Performance** : contenu chargé d'un bloc (négligeable aujourd'hui, mais à paginer pour des milliers de mots).
- **UX** :
  - Le panneau de réglages se refermait à chaque mise à jour de l'écran (corrigé en phase 1).
  - Il n'y a pas de mode sombre manuel.
  - Les explications existent seulement en français : pas d'arabe et pas de prise en charge RTL.

---

## 2. Tableau des fonctionnalités

Priorités : **P0** bloquant, **P1** important (phases 2 à 4), **P2** utile (phases 5 et 6), **P3** confort (phase 7).

| Fonctionnalité | État actuel | Problème | Amélioration proposée | Composants concernés | Priorité |
|---|---|---|---|---|---|
| Lecture audio (mot, phrase) | **Corrigée en phase 1** | Silence sans message (voir 1.4) | Fait : enregistrements intégrés, 3 moteurs, lecture vérifiée, erreurs visibles | `js/audio.js`, `audio/`, `js/app.js` | P0 ✔ |
| Écoute lente / normale / réécouter | **Fait en phase 1** | — | — | `js/audio.js`, `js/app.js` | P0 ✔ |
| Accent US / UK | **Fait en phase 1** | — | À étendre aux futurs contenus | `audio/us`, `audio/uk` | P0 ✔ |
| Écoute mot par mot | **Fait en phase 1** | Prononciation isolée (forme forte : *a* /eɪ/) | Ajouter les formes faibles avec l'API (phase 4) | `js/app.js` | P1 |
| Mini-test de niveau | Fait (A0 à B1) | 12 questions, pas de B2/C1 | Test adaptatif avec banque élargie jusqu'à C1 | contenu, `engine` | P1 |
| Parcours A0 → C1 | A0 à B1 seulement, sans modules | Pas de modules, ni de leçons structurées, ni de prérequis | Modules → leçons → exercices, graphe de prérequis, contenus en paquets JSON | `content/`, `engine/path` | P1 |
| Leçon structurée (objectif, explication, exemples, exercices guidés puis libres, test, révision) | Partiel : séance d'exercices + fiche | Pas d'objectif ni de déroulé pédagogique | Modèle de leçon standard (§ 5) | `content/`, vues | P1 |
| Explications en arabe + darija algérienne | Absent | — | Langue d'explication FR / AR / FR+AR, RTL, contenus relus | `i18n/`, contenu, CSS | P1 |
| Transcription FR/AR + API | Absent | — | API depuis des dictionnaires ouverts (CMUdict, Britfone), approximations FR/AR générées par règles puis relues | `tools/`, `content/lexicon` | P1 |
| Pratique de prononciation au micro | Absent | La transcription seule ne mesure pas la prononciation | Phase 3 : enregistrement → transcription → comparaison mot à mot → retour honnête ; évaluation phonétique seulement avec un service dédié (§ 4) | `js/speech.js`, adaptateurs | P1 |
| Correction expliquée | Fait (moteur + Claude) | Explications en français seulement | Format complet du § 14 (ce qui est juste, règle, version naturelle, exercice de contrôle) | `engine`, vues | P1 |
| Plusieurs formulations acceptées | Fait | — | Enrichir au fil du contenu | contenu | — |
| Section verbes et conjugaison | Absent (quelques irréguliers dans le moteur) | — | Fiches verbes complètes (§ 8 de la demande), tableau filtrable, exercices | `content/verbs`, vue | P1 |
| Quand utiliser quel temps | Partiel (fiches) | Pas de comparaisons ni de frises | Comparatifs, frises SVG, exercices « choisis le temps » | contenu, vue | P1 |
| Mots grammaticaux | Partiel (articles, prépositions) | — | Fiches complètes + erreurs de francophones | contenu | P2 |
| Vocabulaire oral US par catégorie | Absent | — | Expressions avec registre, contexte, alternatives | `content/vocab` | P2 |
| Anglais professionnel IT | Quelques phrases « boulot » | — | Module complet (Java, API, Git, réunions…) | `content/it` | P2 |
| Prendre la parole / présenter | Absent | Mesure limitée de l'oral | Structure + exercices chronométrés, analyse par transcription (limites affichées) | contenu, `speech` | P2 |
| Types d'exercices | 6 (build, tr, gap, fix, listen, free) | Il manque : AR→EN, conjugaison, dictée longue, répétition orale, dialogue, simulation, description | Ajouter les types un par un, avec des tests | `engine`, vues | P2 |
| Favoris et statuts d'apprentissage | Absent | — | 6 statuts + favoris indépendants, sans doublon | `store`, vues | P2 |
| Révision espacée | Fait (Leitner) | Ne couvre que les exercices | L'étendre aux mots, verbes et expressions | `engine/srs` | P2 |
| Tableau de bord | Partiel (série, XP, points faibles) | Pas de temps d'étude, ni de mots connus, ni de suivi mensuel | Indicateurs calculés sur des événements réels | `store`, vue | P2 |
| Mode Professeur / conversations guidées | Partiel (Claude corrige les phrases libres) | — | Questions-réponses FR/AR et scénarios (Claude dans l'artefact) | `services/ai`, vue | P2 |
| « À éviter → correct → naturel » | Partiel (moteur) | Pas de rubrique dédiée | Rubrique + catégories d'erreur | contenu, vue | P2 |
| Navigation par rubriques | Absent | Page unique | Menu des 13 rubriques, routage par `#`, retour navigateur | `js/router.js`, vues | P1 |
| Progression, série | Fait | — | Migration vers le modèle v2 sans perte | `store` | — |
| Synchronisation | Fait (artefact Claude) | Hors de Claude, export manuel | Inchangé ; option serveur plus tard si besoin | `store` | P3 |
| Accessibilité | Correcte (contrastes, focus, ARIA) | Pas d'audit complet | Audit WCAG AA, tests au clavier | tout | P3 |
| Tests | Moteur + audio | Pas de tests des contenus | Validation automatique de chaque paquet de contenu | `tests/` | P1 |

---

## 3. Architecture cible

### 3.1 Principe : faire évoluer, pas réécrire

L'existant est sain : site statique, logique testable sous Node, contenu séparé. On garde cette base et on la structure :

```
index.html
js/
  core/      store.js (état v2 + migrations), router.js, i18n.js, errors.js (erreurs et journal centralisés)
  domain/    engine.js (correction), srs.js (révisions), path.js (parcours et prérequis), stats.js
  services/  audio.js (fait), speech.js (micro), ai.js (Claude), sync.js : chacun avec un adaptateur et un mode dégradé
  ui/        une vue par rubrique (home, path, lesson, vocab, verbs, grammar, pronunciation, talk, it, favorites, review, progress, settings)
content/
  index.json             catalogue (niveaux, modules, leçons) : petit, chargé au démarrage
  a1/m03-l02.json        une leçon = un fichier, chargé à la demande
  lexicon/*.json         mots, verbes, expressions (par lettre ou par catégorie)
  schema/*.json          schémas de validation
audio/  us/ uk/ manifest.js  (fait)
i18n/   fr.json ar.json
tools/  génération audio (fait), vérification audio (fait), validation des contenus, import API
tests/  unitaires (Node), contenus, bout en bout (Playwright)
```

Ce découpage permet d'ajouter des centaines de leçons et des milliers de mots en ajoutant des fichiers JSON validés, sans toucher au code.

Audio à grande échelle : les enregistrements sont regroupés en 16 paquets par accent (~260 Ko chacun), chargés à la demande et préchargés pour les phrases affichées. Au-delà de quelques milliers de phrases, on passera à un paquet par leçon, chargé à l'ouverture de la leçon ; `audioId` et le manifeste restent les mêmes.

### 3.2 Choix à valider (alternatives et conséquences)

| Décision | Option A (recommandée) | Option B | Conséquences |
|---|---|---|---|
| Typage | JSDoc + `// @ts-check`, vérifié par `tsc --noEmit` en test, sans compilation | TypeScript + Vite (étape de build) | A : rien à changer au déploiement ni à l'artefact. B : meilleur outillage, mais build obligatoire et migration de tous les fichiers. |
| Framework d'interface | Rester sans framework, vues en modules | Preact ou Svelte | A : léger et déjà en place. B : utile si l'interface devient très riche (tableaux filtrables, conversations). On pourra décider en phase 4. |
| Contenu | Paquets JSON validés par schéma, statut `brouillon / relu` | Base de données + back-office | A : gratuit, versionné dans Git, révisable. B : nécessaire seulement si plusieurs rédacteurs non techniques. |
| Serveur | Aucun pour l'instant | Petit serveur proxy (ex. Cloudflare Worker) | Indispensable **seulement** pour un service payant à clé secrète (évaluation de prononciation, synthèse vocale dans le nuage). |
| Hébergement | Garder l'artefact Claude **et** publier le même code sur un hébergement statique gratuit (ex. GitHub Pages) | Artefact Claude seul | Artefact : correction par Claude, voix Claude, synchronisation du compte, mais pas de micro brut. Hébergement statique : micro complet (s'enregistrer, se réécouter), mais sans les services Claude. Le code est le même : chaque service s'active selon ce qui est disponible. |

Contraintes de l'artefact à respecter dans le code : routes de la forme `#nom` uniquement (pas de `#/chemin`), lecture audio lancée depuis un clic, pas de téléchargement de fichier (bouton « Copier » à la place).

### 3.3 Services audio, micro et IA : adaptateurs et mode dégradé

Chaque service a la même interface et plusieurs implémentations, essayées dans l'ordre. Si aucune ne marche, l'utilisateur voit un message clair.

| Service | Implémentations | Mode dégradé |
|---|---|---|
| Synthèse vocale | 1. Enregistrements Piper intégrés (fait) · 2. Voix Claude (artefact) · 3. Voix du navigateur · (option payante) synthèse dans le nuage pour les phrases dynamiques | Texte affiché + message « pas de son » + diagnostic |
| Transcription | 1. `dictation` (artefact Claude) · 2. Web Speech API (hors artefact, Chrome) · 3. Whisper dans le navigateur (hors artefact ; WebAssembly, ~40 à 150 Mo à télécharger, aucune donnée envoyée) | Exercice écrit à la place |
| Évaluation de prononciation | Uniquement avec un service dédié (§ 4) | Pas de note : comparaison des mots reconnus + écoute du modèle |
| Correction libre | Claude (`sample`) | Correction intégrée simplifiée (existe déjà) |

### 3.4 Sécurité et vie privée

- Aucune clé d'API dans le frontend. Un service payant passera par un proxy serveur qui garde la clé.
- Enregistrements au micro : traités en mémoire, jamais stockés par défaut. Une option explicite permettra d'en garder trois au plus pour comparer, en local, avec un bouton de suppression.
- Consentement demandé avant le premier usage du micro, avec une explication de ce qui est envoyé et à qui (selon le moteur).
- « Tout effacer » supprime aussi l'historique de prononciation.

---

## 4. Prononciation : ce qui est mesurable honnêtement

| Approche | Ce qu'elle mesure | Coût | Confidentialité |
|---|---|---|---|
| Transcription (Web Speech, dictation, Whisper) | Les mots reconnus. Une prononciation correcte mais différente peut être mal reconnue ; une erreur peut passer inaperçue. | Gratuit | Dépend du moteur (Whisper local : rien ne sort) |
| Azure Speech « Pronunciation Assessment » | Scores par phonème, mot et phrase (exactitude, fluidité, complétude, prosodie) | Payant à l'heure d'audio ; offre gratuite limitée ; clé à protéger par un proxy | Audio envoyé à Microsoft |
| API spécialisées (SpeechSuper, ELSA…) | Évaluation phonétique détaillée | Payant, sur devis | Audio envoyé au fournisseur |

Recommandation : en phase 3, commencer par la transcription gratuite, avec un retour du type « mots reconnus / non reconnus », sans note. On n'intègre un service payant qu'après ton accord, une fois connus le coût et le compromis sur la confidentialité.

---

## 5. Modèle de données

### 5.1 Contenu (fichiers JSON, schémas validés)

```
Level      { id: "A1", name, description, modules: [moduleId] }
Module     { id, level, title, objective, prerequisites: [moduleId|lessonId], lessons: [lessonId] }
Lesson     { id, module, title, objective, prerequisites, status: "draft"|"reviewed",
             explain: { fr, ar, examplesDarija? }, examples: [Example], steps: [Exercise], check: [Exercise], review: [ref] }
Example    { en, fr, ar?, darija?, audio: auto (id calculé), note? }
Exercise   { id, type, prompt: { fr, ar? }, answers: "a|b|(c)", distractors?, tags: [grammarPointId], level, explain? }
Lexeme     { id, en, pos, translations: { fr, ar }, ipa: { us, uk }, approx: { fr, ar }, frequency, register, examples, category }
Verb       { lemma, forms: { base, past, pp, ing, s3 }, irregular, frequency, difficulty, translations, constructions, prepositions, errors, examples }
GrammarPoint { id, title, level, rule: { fr, ar }, compare?: [GrammarPointId], timeline?, errors: [AvoidCase] }
AvoidCase  { avoid, correct, natural, kind: "grammaire"|"traduction littérale"|"peu naturel"|"registre"|"US/UK", why: { fr, ar } }
```

L'identifiant audio d'un texte est calculé (`audioId`) : un seul fichier par phrase, quel que soit l'endroit où elle apparaît.

### 5.2 Données de l'utilisateur (état v2, migration automatique depuis v1)

```
Settings   { explainLang: "fr"|"ar"|"fr+ar", accent: "us"|"uk", engine, rate, goalMinutes, goals: [...] }
Progress   { level, lessons: { [id]: { status, score, completedAt } }, placement }
Items      { [ref]: { status: "decouvrir"|"en_cours"|"difficile"|"appris"|"a_reviser"|"maitrise", box, due, seen, ok, ko, lastSeen } }
Favorites  Set<ref>   (indépendant du statut)
Events     [{ t, type: "answer"|"lesson_done"|"audio"|"pronunciation", ref, ok, ms }]  agrégés, bornés
Mistakes, Streak, Days   (existants, repris tels quels)
```

Les indicateurs du tableau de bord (temps d'étude, mots connus, etc.) sont calculés à partir des événements réels, jamais estimés.

---

## 6. Organisation pédagogique

- **Niveaux** A0, A1, A2, B1, B2, C1 ; environ 6 à 10 modules par niveau ; 3 à 6 leçons par module.
- **Déroulé d'une leçon** :
  1. objectif ;
  2. prérequis vérifiés ;
  3. explication (FR / AR) ;
  4. exemples réalistes avec audio, traduction et transcriptions ;
  5. exercices guidés ;
  6. exercices autonomes ;
  7. correction détaillée ;
  8. test de compréhension (au moins 80 % pour valider) ;
  9. révisions programmées.
- **Libre accès** au dictionnaire, aux verbes et aux règles, sans contrainte de parcours.
- **Qualité du contenu** : tout contenu généré reste en `draft` tant qu'il n'a pas passé la validation automatique (schéma, réponses acceptées par le moteur, audio présent et vérifié par Whisper) puis une relecture. Les textes en arabe et en darija demandent un relecteur qui les maîtrise ; je ne les marquerai pas « relu » moi-même.

---

## 7. Feuille de route

Chaque phase se termine par une version qui fonctionne, des tests au vert et un tableau de bilan.

| Phase | Contenu | Critères d'acceptation |
|---|---|---|
| **1. Fiabilité audio** ✔ | Audit, correction audio, diagnostic, tests de non-régression | Voir § 10 |
| **2. Fondations** | État v2 + migration, routeur et menu des 13 rubriques, i18n FR/AR + RTL, format de contenu JSON + validation, modèle de leçon | Progression v1 conservée après migration (test) ; chaque rubrique accessible et avec une URL ; bascule FR/AR sans perte ; contenu invalide refusé par les tests |
| **3. Prononciation** | Micro (consentement, permissions, mobile), transcription, comparaison mot à mot, historique, limites affichées ; décision sur un service payant | Dans l'artefact : parler → texte reconnu → comparaison (via `dictation`). Hors artefact : enregistrement et réécoute en plus. Aucun enregistrement conservé par défaut ; aucune note inventée |
| **4. Vocabulaire, grammaire, conjugaison** | Lexique avec API / FR / AR, verbes complets, temps comparés, mots grammaticaux, tableaux filtrables | Chaque entrée valide son schéma ; audio US/UK présent et vérifié ; recherche et filtres testés |
| **5. Révisions et personnalisation** | Statuts, favoris, révision espacée sur tout, tableau de bord réel, objectifs | Indicateurs recalculés à partir des événements (tests) ; aucun doublon |
| **6. Conversations et IT** | Mode Professeur, scénarios guidés, module IT, prise de parole | Scénarios jouables de bout en bout ; dégradation propre hors Claude |
| **7. Qualité** | Accessibilité, performance, tests E2E de toutes les rubriques, documentation | Audit WCAG AA, Lighthouse > 90, E2E au vert sur ordinateur et mobile |

---

## 8. Stratégie de tests

- **Unitaires (Node, sans dépendance)** : moteur de correction (`tests/engine.test.js`), audio (`tests/audio.test.js`), puis SRS, migrations et statistiques.
- **Contenu** : chaque paquet JSON est validé par schéma. Toute réponse modèle doit être acceptée par le moteur et sans faux positif, et chaque phrase doit avoir son audio dans les deux accents.
- **Audio** : retranscription Whisper de chaque phrase générée (`tools/verify_audio.py`, rapport dans `audio/VERIFICATION.md`), puis décodage de chaque MP3 dans Chromium.
- **Bout en bout (Playwright)** : parcours réels dans Chromium, sur ordinateur et en vue mobile. Le test vérifie les événements réels (lecture démarrée, média lu jusqu'au bout), pas seulement la présence d'un bouton.
- **Règle** : une fonctionnalité n'est déclarée terminée qu'avec un test concluant.

Commandes : `npm test` (unitaires + audio), `npm run e2e` (navigateur).

---

## 9. Questions à trancher avant la phase 2

1. Typage : JSDoc + `@ts-check` sans build (recommandé) ou TypeScript + Vite ?
2. Hébergement : en plus de l'artefact Claude, publier aussi sur un hébergement statique (GitHub Pages) pour disposer du micro complet ?
3. Prononciation : se limiter à la transcription gratuite (avec ses limites), ou prévoir un service payant d'évaluation (Azure ou autre) avec un petit serveur proxy ?
4. Relecture de l'arabe et de la darija algérienne : qui relira ? Sans relecteur, ces contenus resteront en « brouillon ».

---

## 10. Bilan de la phase 1 : lecture audio

| Fonctionnalité | Modifications réalisées | Tests effectués | Résultat | Limites restantes |
|---|---|---|---|---|
| Lecture d'une phrase | Nouveau module `js/audio.js` : 3 moteurs (enregistrements intégrés → voix Claude → voix du navigateur), lecture comptée seulement si le moteur signale le démarrage, sinon passage au moteur suivant | Unitaires avec moteurs simulés (démarrage, délai dépassé, repli, annulation) ; Chromium : événement `playing`, média lu jusqu'au bout, `currentTime` > 0,3 s | ✔ | La page ne peut pas savoir si le volume de l'appareil est coupé : le diagnostic demande à l'utilisateur de confirmer |
| Enregistrements intégrés | 579 phrases et mots × 2 voix Piper (Kristin US, Cori UK, données du domaine public), MP3 de 40 kbit/s, ~8 Mo, livrés en 32 paquets ; les phrases affichées sont préchargées | Chaque enregistrement décodé dans Chromium (durée > 0,2 s, signal non silencieux) ; retranscription Whisper de chaque fichier, régénération automatique des fichiers mal reconnus (`audio/VERIFICATION.md`) | ✔ pour les 488 phrases (100 % reconnues) ; partiel pour les mots | Voix de synthèse, pas un locuteur humain. 80 enregistrements de mots isolés sur 670 n'ont pas été reconnus par le contrôle : ils ne sont pas livrés, et ces mots sont dits par la voix Claude ou celle du navigateur. Idem pour les phrases écrites par l'élève ou par Claude |
| Écoute lente / normale | Vitesse 0,7 sans changer la hauteur de la voix ; vitesse réglable (lente, posée, normale) | Chromium : `playbackRate` = 0,7 vérifié | ✔ | — |
| Réécouter / arrêter | Réappuyer arrête la phrase ; les gros boutons de l'exercice d'écoute la relancent depuis le début ; lecture automatique à l'arrivée sur un exercice d'écoute | Chromium : arrêt vérifié, relance vérifiée, lecture automatique confirmée | ✔ | — |
| Écoute mot par mot | Bouton « mots » : chaque mot devient un bouton qui le prononce | Chromium : lecture d'un mot confirmée | ✔ | Prononciation isolée (forme forte) |
| Accent US / UK | Réglage « Accent » ; fichiers séparés ; choix de la voix du navigateur selon la région | Unitaires (choix de voix) ; Chromium : fichier UK joué, réglage enregistré | ✔ | La voix Claude n'a pas d'accent réglable |
| Erreurs visibles | Message « Pas de son » avec la cause et un bouton vers le diagnostic ; état « en attente » / « en lecture » sur les boutons | Chromium : fichiers bloqués + aucune voix → message affiché ; repli vers une voix navigateur (simulée) sans message | ✔ | — |
| Diagnostic audio | Réglages → « Tester le son » : état de chaque moteur, test réel, « Tu as entendu ? », conseils, journal ; un moteur déclaré inaudible est évité | Chromium : succès des enregistrements et échec de la voix du navigateur (sans voix dans le conteneur) affichés avec leur cause | ✔ | — |
| Non-régression | `tests/audio.test.js` (52 vérifications), `tests/e2e-audio.js` (32 vérifications), moteur (841 vérifications) | Tous au vert | ✔ | Le test E2E utilise Chromium ; Safari/iOS et Firefox restent à vérifier sur un vrai appareil |

**Non vérifiable ici** : ton appareil précis. La voix Claude n'existe que dans l'artefact, et les vraies voix du navigateur ne sont pas installées dans ce conteneur (leur comportement est vérifié avec une voix simulée). Si le son reste absent chez toi, Réglages → « Tester le son » indique exactement quel moteur échoue et pourquoi.

---

## 11. Ajout : rubrique « Verbes et conjugaison »

| Fonctionnalité | Modifications réalisées | Tests effectués | Résultat | Limites restantes |
|---|---|---|---|---|
| Liste des verbes | `js/verbs.js` : 50 verbes courants (quotidien, travail, informatique) avec traduction française et arabe, marqueur régulier / irrégulier ; recherche (anglais, prétérit, français, arabe) et filtre | `tests/verbs.test.js` (données bien formées, pas de doublon) ; Chromium : 50 verbes, recherche « boire » et « went », filtre, message si aucun résultat | ✔ | 50 verbes seulement ; pas encore de fréquence, de constructions ni de prépositions (phase 3) |
| Fiche d'un verbe | Base, prétérit, participe passé avec prononciation écrite en lettres françaises et arabes, bouton d'écoute | Chromium à 1280 et 390 px : contenu, pas de défilement horizontal, 0 erreur JavaScript | ✔ | Prononciations approximatives et arabe non relus par un locuteur natif |
| Conjugaison | 10 temps (present simple, present continuous, past simple, past continuous, present perfect, present perfect continuous, will, going to, used to, would) ; affirmation, négation, question pour 5 personnes ; « quand l'utiliser » ; note sur l'imparfait | 2 307 vérifications : orthographe -ing et -s, `be`, `have`, `do`, toutes les combinaisons verbe × temps sans trou | ✔ | Pas de passif, de past perfect ni de futur continu |
| Audio des verbes | 76 formes verbales ajoutées aux enregistrements (655 textes × 2 voix), contrôlées par retranscription | Whisper sur les 152 nouveaux fichiers, 61 corrigés par régénération ; Chromium : « drink » réellement lu | Partiel | 11 formes (US) et 13 (UK) non reconnues par le contrôle ne sont pas livrées ; les phrases conjuguées n'ont pas d'enregistrement : elles sont lues par la voix Claude ou celle du navigateur, et un message s'affiche si aucune voix n'est disponible |
