# Prompt complet — créer l'application « Français pas à pas »

> À copier tel quel dans une nouvelle session Claude Code, dans un dépôt vide.
> Les passages entre [crochets] sont à adapter avant l'envoi.

---

## 1. Ce que je veux

Je veux une nouvelle application web pour **apprendre le français en partant de zéro**. Elle s'adresse à des personnes dont la langue maternelle est l'**arabe**, et qui comprennent parfois un peu l'**anglais**. Beaucoup ne lisent pas encore l'alphabet latin avec aisance.

Trois choses rendent cette application différente des autres, et ce sont elles qui comptent le plus :

1. **Chaque mot et chaque phrase en français est traduit en anglais et en arabe.**
2. **La prononciation du français est écrite en lettres arabes**, pour qu'un débutant puisse lire à voix haute dès le premier jour, avant de maîtriser l'alphabet latin.
3. **Un vrai son accompagne chaque mot et chaque phrase**, parce que l'écriture en lettres arabes ne peut pas rendre tous les sons du français.

Nom de travail : « Français pas à pas ». Public de départ : [adultes débutants, par exemple des arabophones d'Algérie qui veulent travailler ou étudier en français]. Appareil principal : le téléphone (iPhone et Android), puis l'ordinateur.

Cette application est la petite sœur d'une application existante, « Anglais pas à pas » (dépôt `fahem-lahlouh/apprendreanglais`). Tu peux t'inspirer de son organisation, mais c'est un **nouveau projet dans un nouveau dépôt**, sans code copié à l'aveugle.

## 2. Les langues, précisément

| Rôle | Langue | Détails |
|---|---|---|
| Langue apprise | Français de France, registre courant | Toujours affiché en premier, en grand |
| Traduction 1 | Arabe standard moderne | Écrit de droite à gauche, avec les voyelles (tashkīl) sur les mots difficiles |
| Traduction 2 | Anglais | Simple, naturel |
| Prononciation | Français écrit en lettres arabes | Voir la section 3 |
| Option | Darija algérienne | Désactivée par défaut, clairement étiquetée « darija algérienne », jamais mélangée à l'arabe standard, jamais de darija marocaine |

L'utilisateur choisit la **langue de l'interface** (arabe ou anglais ; français plus tard) et peut **masquer** la traduction anglaise ou arabe s'il n'en veut qu'une. Quand l'interface est en arabe, toute la page passe de droite à gauche, et les mots français restent de gauche à droite à l'intérieur.

## 3. La prononciation en lettres arabes (la partie la plus délicate)

C'est le cœur du projet et aussi l'endroit où il est le plus facile de mal faire. L'arabe n'a pas de lettre pour plusieurs sons du français : **p, v, g dur, u (comme dans « rue »), eu, é/è, o/ou, et les voyelles nasales an, on, in, un**. Écrire « bonjour » en lettres arabes est donc toujours une approximation.

Ce que j'attends :

- **Une seule convention, écrite et appliquée partout.** Propose-moi un tableau « son français → écriture arabe » avant d'écrire le moindre contenu. Par exemple پ pour p, ڤ pour v, ڨ pour g dur (usages courants en Algérie), et une solution lisible pour chaque voyelle. Je valide ce tableau, puis tu t'y tiens.
- **Un écran « Comment lire la prononciation »** qui montre ce tableau, avec le son de chaque ligne, accessible depuis n'importe quelle fiche.
- **Les sons qui n'existent pas en arabe sont signalés**, par une couleur ou un petit repère, avec un message du type « ce son n'existe pas en arabe : écoute bien ». La leçon sur ces sons (u/ou, é/è, nasales, r français) fait partie du parcours.
- **Les lettres muettes et les liaisons sont visibles** : la prononciation de « ils parlent » ne montre pas le « ent », et celle de « les amis » montre le « z » de liaison.
- **La prononciation est produite à partir du son réel du mot**, pas lettre par lettre depuis l'orthographe. Utilise un dictionnaire de prononciation fiable comme source, puis convertis avec le tableau validé. N'invente jamais une prononciation dont tu n'es pas sûr : marque-la « à vérifier » plutôt que de deviner.
- En option, l'alphabet phonétique international peut être affiché pour ceux qui le connaissent.

Exemple du résultat attendu sur une fiche :

```
bonjour
[prononciation en lettres arabes, selon le tableau validé]   🔊
hello / good morning
مرحباً / صباح الخير
```

## 4. Le son

- Chaque mot et chaque phrase a un bouton d'écoute, avec une **vitesse lente** et une vitesse normale.
- Préfère des **enregistrements préparés à l'avance** avec une voix française libre de droits, rangés dans le projet, pour que l'application marche hors connexion. La voix de l'appareil ne sert que de solution de secours, et l'application le dit quand c'est le cas.
- **Chaque enregistrement est vérifié** : fais-le retranscrire par une machine et retire ceux qui ne disent pas le bon texte. Un mot sans enregistrement fiable n'a pas de faux bouton.
- L'utilisateur peut **s'enregistrer et se réécouter** à côté du modèle. L'enregistrement reste sur son appareil et il peut le supprimer.
- **Aucune note de prononciation inventée.** Une transcription automatique de la voix n'est pas une mesure de la prononciation. Si aucun vrai service d'évaluation n'est branché, l'application ne donne pas de score.

## 5. Le parcours d'apprentissage

Niveaux A0 à B1 pour commencer, A0 étant « je ne connais pas l'alphabet ».

- **A0 — Lire et prononcer** : l'alphabet latin, les sons du français comparés aux sons de l'arabe, les lettres muettes, les accents, se présenter.
- **A1 — Survivre** : saluer, les chiffres, l'heure, la famille, acheter, demander son chemin, le présent, les articles et le genre (le/la/un/une), la négation.
- **A2 — Se débrouiller** : passé composé, futur proche, rendez-vous, médecin, administration, logement, travail.
- **B1 — S'exprimer** : imparfait, donner son avis, raconter, écrire un message ou un courriel.

Chaque leçon suit le même ordre : écouter, comprendre, répéter, s'exercer, réviser. Les explications de grammaire sont courtes, données en arabe (et en anglais), avec des exemples français traduits.

Signale les pièges propres aux arabophones : le genre des noms, « tu » et « vous », les verbes être et avoir, l'ordre des mots, p/b, u/ou, é/i.

## 6. Les fonctionnalités

**Indispensables pour la première version**

- Un test de placement court au premier lancement, que l'on peut passer.
- Des leçons avec exercices variés : choisir la bonne réponse, associer, remettre les mots dans l'ordre, écrire ce que l'on entend, traduire, parler.
- Des cartes de révision espacée (les mots mal sus reviennent plus souvent).
- Un dictionnaire : on touche un mot français n'importe où et l'on voit sa traduction arabe, sa traduction anglaise, sa prononciation en lettres arabes, son genre, un exemple, et on peut l'ajouter aux révisions.
- Un catalogue de mots par niveau et par catégorie (verbes, noms, adjectifs, adverbes, prépositions, expressions), avec filtres.
- Les verbes : conjugaison au présent, passé composé, futur proche, imparfait, avec le son.
- Le suivi de la progression, honnête : ce qui est affiché correspond à ce qui a été réellement fait.

**Pour la suite, à proposer sans les construire tout de suite**

- Dialogues de la vie courante à jouer (médecin, préfecture, entretien d'embauche).
- Courtes vidéos « regarde, puis raconte ce que tu as compris ».
- Correction de textes écrits par une IA, avec explications en arabe.
- Mode hors connexion complet et installation sur l'écran d'accueil.

## 7. Le contenu : la qualité avant la quantité

- Tout contenu que tu écris est un **brouillon à faire relire** par une personne dont le français et l'arabe sont les langues de travail. Marque-le comme tel dans les données ; ne l'étiquette jamais « validé ».
- Ne prétends pas avoir écrit « 10 000 mots ». Je préfère 300 fiches complètes (traductions, prononciation, exemple, son vérifié) à 5 000 lignes creuses. Dis-moi le nombre réel.
- Les niveaux que tu attribues aux mots sont des **propositions**, pas une classification officielle.
- Les traductions arabes doivent être naturelles, pas mot à mot. En cas de doute sur un mot, donne le sens le plus courant et note l'ambiguïté.
- **Rien de copié** depuis Duolingo, Busuu, des manuels ou des sites : ni textes, ni images, ni sons, ni vidéos. Images et sons : originaux ou sous licence libre, avec la source et la licence notées.

## 8. La technique

- Reste simple : une application web statique qui fonctionne sans serveur, sans compte, et qui garde la progression sur l'appareil. Si tu penses qu'un autre choix est meilleur, explique-le avant de le faire.
- Pensée pour le téléphone d'abord : boutons d'au moins 44 px, texte lisible, une main suffit.
- Écriture de droite à gauche correcte partout, y compris quand du français et de l'arabe se mélangent sur une même ligne. Police arabe lisible, voyelles non coupées.
- Accessible : contrastes suffisants, navigation au clavier, lecteurs d'écran.
- Les données d'apprentissage (mots, leçons, tableau de prononciation) sont séparées du code, dans des fichiers faciles à relire et à corriger par un enseignant.
- Une mise à jour ne doit jamais effacer la progression d'un utilisateur.

## 9. Vie privée, sécurité, coûts

- Aucune clé de service dans le code envoyé au navigateur.
- Le micro n'est utilisé qu'après un accord explicite ; un indicateur montre quand il écoute ; une réponse écrite est toujours possible à la place.
- Aucun enregistrement de voix conservé sans nécessité ; un bouton « tout effacer » existe.
- **Avant tout service payant, tout hébergement ou tout changement d'architecture important, présente-moi les options, leur prix et leurs conséquences, et attends ma réponse.**

## 10. Comment travailler

1. **Commence par me poser tes questions** s'il t'en reste après lecture, puis propose : le tableau de prononciation en lettres arabes, le plan des 10 premières leçons, et le découpage en étapes. N'écris pas de code avant mon accord sur ces trois points.
2. **Avance par étapes livrables**, dans cet ordre : (a) fiches de mots avec traductions, prononciation arabe et son ; (b) première leçon A0 complète avec exercices ; (c) révisions et dictionnaire ; (d) catalogue et verbes ; (e) le reste.
3. **Vérifie réellement chaque étape** avant de la dire terminée : tests automatiques, parcours complet dans un navigateur en taille téléphone et en taille ordinateur, interface en arabe et en anglais. Pas de bouton sans effet, pas de fonction simulée.
4. **À la fin de chaque étape, donne-moi** : un tableau des fichiers créés ou modifiés, ce qui fonctionne, les tests faits avec leurs résultats, des captures d'écran réelles, et une liste claire de ce que tu n'as **pas** pu vérifier (par exemple un vrai iPhone, ou la qualité de l'arabe).
5. Tiens à jour un fichier d'explication du projet et un journal des changements.

## 11. Ce qui fera que le travail est réussi

- Un débutant arabophone ouvre l'application, lit « bonjour » grâce aux lettres arabes, l'écoute, le répète, et comprend son sens en arabe en moins d'une minute.
- La prononciation en lettres arabes suit une seule règle, visible et expliquée.
- Chaque son joué dit bien le texte affiché.
- L'application dit toujours la vérité : sur ce qui est relu ou non, sur la voix utilisée, sur la progression.
- Tout marche sur un téléphone, en arabe de droite à gauche, sans connexion après le premier chargement.
