# Rapport d’import contrôlé — listes candidates du pack V4

Produit par `node tools/import-check.js --write`. Ce rapport ne publie rien : il compare les lignes du pack à l’application.

## Verbes (`VERBES_SUPPLEMENTAIRES_A_VALIDER.csv`)

- Lignes candidates : **204**
- Déjà publiées dans l’application (fiche existante conservée, non écrasée) : **50**
- Dont écart entre le fichier et la fiche publiée : **0**
- Doublons dans le fichier : **0**
- Lignes mal formées : **0**
- Restent à compléter et relire avant publication : **154**
- Complètes dans le fichier, prêtes pour relecture : **0**

Verbes publiés aujourd’hui dans l’application : **100** (dont 50 irréguliers).

### Collisions (déjà dans l’application)

| Ligne | Verbe | Traduction du fichier | Traduction publiée |
|---|---|---|---|
| 4 | add | ajouter | ajouter |
| 6 | agree | être d'accord | être d’accord |
| 8 | answer | répondre | répondre |
| 12 | arrive | arriver | arriver |
| 18 | bring | apporter | apporter, amener |
| 20 | cancel | annuler | annuler |
| 22 | catch | attraper | attraper ; prendre (un train) |
| 23 | change | changer | changer |
| 25 | choose | choisir | choisir |
| 26 | clean | nettoyer | nettoyer |
| 28 | click | cliquer | cliquer |
| 29 | close | fermer | fermer |
| 40 | cook | cuisiner | cuisiner, faire cuire |
| 41 | copy | copier | copier |
| 45 | cut | couper | couper |
| 47 | decide | décider | décider |
| 54 | download | télécharger | télécharger |
| 57 | drive | conduire | conduire |
| 62 | enjoy | apprécier | aimer, apprécier |
| 69 | explain | expliquer | expliquer |
| 73 | fall | tomber | tomber |
| 75 | feel | ressentir | se sentir, ressentir |
| 79 | forget | oublier | oublier |
| 82 | grow | grandir / pousser | grandir, pousser |
| 89 | hold | tenir | tenir |
| 100 | keep | garder | garder |
| 111 | lose | perdre | perdre |
| 118 | move | déplacer / bouger | bouger, déplacer ; déménager |
| 121 | open | ouvrir | ouvrir |
| 130 | plan | planifier | prévoir, planifier |
| 154 | remember | se souvenir | se souvenir de |
| 162 | return | revenir / retourner | revenir ; rendre |
| 164 | ride | faire du vélo / monter | monter (à vélo, à cheval), rouler |
| 166 | save | sauvegarder | enregistrer, sauvegarder ; économiser |
| 167 | search | rechercher | chercher, rechercher |
| 170 | share | partager | partager |
| 171 | show | montrer | montrer |
| 176 | spend | dépenser / passer du temps | dépenser ; passer (du temps) |
| 177 | stand | être debout | être debout, se lever |
| 178 | stay | rester | rester |
| 179 | stop | arrêter | arrêter, s’arrêter |
| 181 | study | étudier | étudier |
| 187 | teach | enseigner | enseigner |
| 188 | throw | jeter | jeter, lancer |
| 190 | travel | voyager | voyager |
| 192 | turn | tourner | tourner |
| 197 | visit | visiter | visiter, rendre visite à |
| 200 | walk | marcher | marcher |
| 201 | wear | porter un vêtement | porter (un vêtement) |
| 202 | win | gagner | gagner |

### À compléter

Champs encore vides ou marqués « à réviser » dans le fichier : prétérit, participe, prononciations. Rien de tout cela n’est affiché dans l’application.

accept, achieve, adjust, allow, appear, apply, arrange, avoid, bake, believe, belong, borrow, calculate, carry, charge, clear, collect, compare, compile, complain, complete, confirm, connect, consider, contain, continue, count, cover, create, dance, deliver, describe, design, destroy, detect, discuss, draw, dream, drop, earn, edit, encourage, enter, examine, exchange, exist, expect, experience, explore, export, fail, feed, fill, filter, follow, forgive, freeze, guess, handle, hang, hate, hide, hire, hope, imagine, improve, include, increase, inform, inspect, invite, join, jump, kick, knock, laugh, launch, lead, lend, lift, limit, load, lock, maintain, manage, measure, mention, merge, miss, notice, obtain, order, organize, own, pack, pass, paste, pause, pick, point, prepare, present, press, prevent, print, process, produce, promise, protect, prove, provide, pull, push, raise, reach, receive, recommend, record, reduce, refer, refuse, release, remove, replace, reply, report, require, restart, restore, review, risk, select, seem, sign, skip, solve, sort, store, submit, suggest, support, switch, sync, touch, trust, type, unlock, upload, validate, vote, wake, wish, wonder, worry

## Vocabulaire (`VOCABULAIRE_CANDIDATS_A_ENRICHIR.csv`)

- Lignes candidates : **174**
- Déjà publiées comme cartes illustrées : **0**
- Doublons dans le fichier : **0**
- Sans image, sans niveau et sans prononciation validée (donc non publiables) : **174**
- Parmi elles, mots déjà connus du dictionnaire de l’application (clic sur un mot) : **173**
- Mots qui sont aussi un verbe publié, image à choisir selon le sens : **1** (test)

Cartes illustrées publiées aujourd’hui : **16**.

### Par thème, ce qui attend une image

- **MAISON** (20) : door, window, table, bed, pillow, blanket, mirror, lamp, floor, ceiling, wall, garden, kitchen, bathroom, fridge, oven, sink, towel, soap, stairs
- **NOURRITURE** (20) : bread, water, milk, tea, rice, egg, cheese, chicken, fish, meat, potato, tomato, onion, carrot, banana, orange, strawberry, salt, sugar, breakfast
- **TRANSPORT** (20) : car, bus, plane, station, airport, ticket, passport, suitcase, road, street, bridge, traffic, driver, passenger, seat, platform, delay, departure, arrival, map
- **TRAVAIL** (20) : meeting, colleague, manager, customer, team, project, task, deadline, schedule, report, document, email, contract, office, feedback, priority, decision, solution, issue, approval
- **INFORMATIQUE** (20) : server, database, file, folder, bug, error, code, branch, commit, deployment, release, test, environment, permission, password, account, endpoint, request, response, log
- **VIE** (20) : friend, family, neighbor, child, parent, doctor, pharmacy, hospital, shop, price, money, wallet, receipt, appointment, weather, rain, sun, time, week, weekend
- **CORPS** (15) : head, eye, ear, nose, mouth, hand, arm, leg, foot, heart, hair, face, back, shoulder, finger
- **VETEMENTS** (12) : shirt, t-shirt, trousers, jeans, jacket, coat, dress, hat, socks, gloves, scarf, belt
- **LIEUX** (15) : school, library, bank, park, restaurant, hotel, museum, beach, mountain, river, city, village, country, market, streetlight
- **EMOTIONS** (12) : happy, sad, angry, tired, worried, surprised, excited, calm, confused, confident, proud, afraid
