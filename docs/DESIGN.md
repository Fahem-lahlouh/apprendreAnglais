# Refonte UX/UI — audit, choix de conception et vérifications

Version 2.0.0. Ce document accompagne la refonte complète de l'interface.
Les maquettes fournies ont servi de référence de qualité et d'organisation ;
aucun de leurs textes ou chiffres n'a été repris comme donnée.

## 1. Audit des écrans d'origine

| Écran | Problème constaté | Conséquence UX | Solution proposée | Composants concernés | Priorité |
|---|---|---|---|---|---|
| Accueil | Fond bleu nuit uniforme, blocs sombres empilés | Fatigue visuelle, aucune hiérarchie | Thème clair et chaud, cartes blanches, couleur réservée aux actions | jetons de couleur, `.card` | Haute |
| Accueil | Leçon du jour noyée sous la ligne de niveaux | L'action principale n'est pas évidente | Carte « Leçon du jour » en premier : titre, objectif, durée, nombre d'exercices, progression, bouton jaune | `todayCard` | Haute |
| Accueil | Calendrier de 5 semaines et XP très présents | La motivation écrase le contenu | Série en pastille discrète ; calendrier replié dans le Profil ; XP en simple chiffre | `weekStrip`, `calendar` | Moyenne |
| Accueil | Pas de navigation : tout sur une seule page longue | On ne trouve pas les verbes ni les fiches | 5 onglets fixes en bas + raccourcis Grammaire, Verbes, Prononciation, Révisions | `.nav`, `.shorts` | Haute |
| Exercice | Grand vide sous les réponses, boutons sombres peu lisibles | Impression d'écran inachevé | Phrase dans une carte, réponses en grandes touches claires à états nets | `exerciseBody`, `.opt` | Haute |
| Exercice | « Vérifier » flotte au milieu de l'écran, « Je ne sais pas » en lien | Action principale mal reliée à l'exercice | Barre d'action fixe en bas : « Je ne sais pas » + « Vérifier », puis « Continuer » | `dock` | Haute |
| Exercice | Correction peu distincte | On ne voit pas tout de suite si c'est juste | Trou coloré vert/rouge, bonne réponse mise en avant, explication courte « Pourquoi » en français et en arabe | `feedback` | Haute |
| Leçon de grammaire | Gros paragraphes dans une fenêtre | Lecture pénible sur téléphone | Leçon en 5 étapes courtes : Comprendre, Observer, Prononcer, S'entraîner, Retenir | `viewCourse`, `STEPS` | Haute |
| Leçon de grammaire | Français et arabe à la suite, anglais mêlé à l'arabe | Ordre des mots cassé, lecture difficile | Deux blocs séparés ; arabe de droite à gauche ; chaque fragment anglais isolé de gauche à droite | `biBlock`, `rich`, `arRich` | Haute |
| Parcours | Simple ligne A0–B1 sans contenu | On ne sait pas ce qu'on va apprendre | Écran Parcours : niveaux, modules, leçons terminée / en cours / à venir | `viewPath` | Moyenne |
| Révisions / progression | Chiffres dispersés | Pas de vue claire de ce qui est à revoir | Écran Réviser (à revoir aujourd'hui, erreurs fréquentes) et Profil (chiffres réels) | `viewReview`, `viewProfile` | Moyenne |

## 2. Direction graphique

- **Clair par défaut**, fond lavande très pâle, cartes blanches, ombres légères.
- **Indigo** pour les actions courantes, **violet** en accent, **jaune** pour
  l'action du jour et les réussites, **vert** pour la validation, **rouge**
  uniquement pour l'erreur.
- Typographie Plus Jakarta Sans (latin) et Noto Sans Arabic (arabe), tailles
  généreuses, ton adulte : pas de mascotte, une seule illustration originale.
- Mode sombre facultatif (Profil → Réglages), avec des surfaces étagées et non
  un aplat marine. Le thème ne suit pas celui du téléphone, sauf choix « Auto ».
- Animations limitées aux transitions d'état ; coupées si « réduire les
  animations » est actif.

## 3. Système de design (`css/app.css`)

| Élément | Contenu |
|---|---|
| Jetons | couleurs sémantiques (`--bg --card --ink --mute --primary --sun --ok --ko --warn` et variantes `-soft`), espacements `--s1…--s6` (4 à 32 px), rayons `--r-s/m/l/pill`, ombre `--shadow` |
| Boutons | `.btn` + `.primary .cta .good .soft .ghost .danger .big .block`, `.icon-btn` ; hauteur tactile ≥ 44 px |
| Surfaces | `.card`, teintes douces, `.note-box`, `.modal`, `.sheet` |
| Indicateurs | `.badge`, `.progress`, `.ring`, `.segs`, `.stat` |
| Saisie | `.field`, `.seg`, zone de réponse `.say` |
| Bilingue | `.en` (anglais isolé), `.ar` (arabe, droite à gauche), `.bi`, `.say-card`, `.pron` |
| Navigation | `.nav` (barre basse sur téléphone, rail à gauche dès 900 px), `.page-head`, `.dock` |
| États | sélectionné, correct, incorrect, désactivé, occupé, vide, erreur |

Composants d'interface réutilisables dans `js/app.js` : `badge`, `bar`, `ring`,
`biBlock`, `sayCard`, `tabBar`, `pageHead`, `weekStrip`, `calendar`, `dock`.

## 4. Changements par écran

| Écran | Fichier / composant | Problème résolu | Résultat |
|---|---|---|---|
| Accueil | `viewHome`, `todayCard` | Leçon du jour peu visible | Carte en tête d'écran, bouton visible sans défiler à 375 px |
| Navigation | `index.html`, `render`, `.nav` | Tout sur une page | 5 onglets : Accueil, Parcours, Pratiquer, Réviser, Profil ; adresses `#accueil`, `#parcours`… |
| Parcours | `js/lessons.js` (`PATH`), `viewPath` | Pas de vue d'ensemble | A0 à C1, 17 leçons en 7 modules ; B2 et C1 marqués « en préparation » |
| Leçon | `js/lessons.js` (`LESSONS`), `viewCourse` | Paragraphes longs | 5 étapes, 3 à 5 règles courtes, exemples avec audio normal et lent |
| Exercice | `exerciseBody`, `dock`, `feedback` | Vide, bouton détaché | Barre d'action fixe, états de réponse, explication puis « Continuer » |
| Bilan de série | `viewDone` | Fin abrupte | Score, erreurs à revoir, prochaine étape proposée |
| Verbes | `viewVerbs`, `verbModal` | Section introuvable | Raccourci sur l'accueil et dans Pratiquer ; favoris, statut, audio lent |
| Prononciation | `viewPron` | Mélangée aux fiches | Écran dédié, repères en lettres françaises et arabes |
| Réviser | `viewReview`, `engine.js` (mode `review`) | Rien de dédié | Phrases dues aujourd'hui, erreurs fréquentes, série de révision |
| Profil | `viewProfile` | XP et calendrier dominants | Chiffres réels, points forts et faibles, calendrier replié, réglages |

Règles de fond ajoutées : une leçon n'est « terminée » qu'avec au moins 60 %
de bonnes réponses ; « Vérifier » reste inactif tant qu'il n'y a pas de réponse
(ou tant que la phrase à corriger n'a pas été modifiée).

## 5. Vérifications réalisées

| Vérification | Résultat |
|---|---|
| `npm test` (moteur, audio, contenu, verbes, leçons) | 5 151 contrôles réussis, 0 échec |
| `npm run e2e` (Chromium : audio, verbes, interface) | 231 contrôles réussis, 0 échec |
| Largeurs testées | 375, 430 et 1280 px |
| Points contrôlés dans le navigateur | thème clair par défaut, bouton de leçon visible sans défiler, 5 onglets, cibles tactiles ≥ 44 px, aucun défilement horizontal, sens arabe/anglais, états des réponses, validation à 60 %, favoris, réglages, sauvegarde après rechargement, reprise d'une ancienne sauvegarde |

Captures : `docs/captures/` (`avant-apres-accueil.png`,
`avant-apres-exercice.png`, `avant-apres-lecon.png` et les écrans `apres-*`).

## 6. Limites connues

- **Pas d'écran Vocabulaire ni Conversation** : l'application n'a pas encore de
  liste de vocabulaire ni de dialogue ; aucun écran factice n'a été créé.
- **B2 et C1 sans contenu** : affichés « en préparation ».
- **Micro indisponible dans l'artifact** : pas de répétition enregistrée ni de
  note de prononciation ; l'écran le dit clairement.
- **Pas de bouton d'écoute avant de répondre à une phrase à trou** : il
  donnerait la réponse ; l'audio apparaît après la validation.
- **Textes arabes non relus** par un locuteur natif.
- **Non testé sur un vrai iPhone ni dans Safari** : vérifications faites dans
  Chromium aux largeurs d'iPhone.
- **Polices** chargées depuis Google Fonts ; sans réseau, une police système
  prend le relais.
- L'ordinateur reçoit une adaptation de la même identité, pas une mise en page
  conçue à part.
