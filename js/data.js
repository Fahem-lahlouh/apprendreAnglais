/* Contenu pédagogique : fiches de grammaire, exercices et mini-test.
   Types d'exercices (k) :
     build  : construire la phrase avec des étiquettes (d = mots pièges)
     tr     : traduire du français vers l'anglais
     gap    : compléter la phrase s (___) ; o = options séparées par /
     fix    : corriger la phrase fausse w
     listen : écouter et écrire
     free   : situation libre (keys = mots attendus, expressions régulières)
     mcq    : QCM (mini-test seulement)
   en : réponses acceptées, séparées par |. (x) = mot facultatif, [a/b] = au choix.
   l : niveau 0 = A0, 1 = A1, 2 = A2, 3 = B1.  th : v = voyage, b = boulot, q = quotidien. */
(function (root) {
'use strict';

const LEVELS = [
  { code: 'A0', name: 'Grand débutant', desc: "Tu découvres les bases : te présenter, commander, demander ton chemin." },
  { code: 'A1', name: 'Débutant', desc: "Tu fais des phrases simples. On consolide les questions, les négations et les prépositions." },
  { code: 'A2', name: 'Élémentaire', desc: "Tu te débrouilles au quotidien. On attaque le passé, le futur et les comparaisons." },
  { code: 'B1', name: 'Intermédiaire', desc: "Tu racontes et tu argumentes. On affine le present perfect et les nuances." }
];

const THEMES = { all: 'Tout', v: 'Voyage', b: 'Boulot', q: 'Quotidien' };

const TAGS = {
  be: { name: 'Le verbe be (être)', l: 0,
    fiche: "I am, you are, he/she/it is, we/they are. Avec be, pas besoin de do : Are you ready? / I am not ready. Attention aux expressions où le français utilise « avoir » : avoir faim = be hungry, avoir froid = be cold, avoir raison = be right, avoir 30 ans = be 30.",
    ex: [['I am tired.', 'Je suis fatigué(e).'], ['She is 25 (years old).', 'Elle a 25 ans.'], ['Are you hungry?', 'Tu as faim ?']] },
  art: { name: 'Les articles a / an / the', l: 0,
    fiche: "a devant un son consonne (a car, a useful app), an devant un son voyelle (an apple, an hour). Un métier prend toujours a/an : I am a nurse. Pas d'article pour parler de quelque chose en général : I like coffee. the = une chose précise, connue ou unique : The train is late.",
    ex: [['She is an engineer.', 'Elle est ingénieure.'], ['I love music.', "J'adore la musique."], ['The hotel is near the beach.', "L'hôtel est près de la plage."]] },
  ps: { name: 'Présent simple : le -s de he/she/it', l: 0,
    fiche: "Pour une habitude ou une vérité, on utilise la base verbale. Avec he, she, it (ou un nom singulier), on ajoute -s : she works, it costs. -es après s, sh, ch, x, o : watches, goes. Consonne + y → ies : study → studies. have → has.",
    ex: [['He lives in London.', 'Il habite à Londres.'], ['My boss speaks Spanish.', 'Mon chef parle espagnol.'], ['The bus leaves at eight.', 'Le bus part à huit heures.']] },
  polite: { name: 'Demander poliment', l: 0,
    fiche: "Pour demander : Can I…? (plus poli : Could I…?). Pour demander un service : Could you…? Pour commander : I would like (I'd like) = je voudrais, plus poli que I want. Après can et could, pas de to. Mais would like + to + verbe : I'd like to book a room. Et n'oublie pas please !",
    ex: [['Could I have the bill, please?', "Je pourrais avoir l'addition ?"], ["I'd like a coffee, please.", 'Je voudrais un café.'], ['Could you repeat that, please?', 'Pourriez-vous répéter ?']] },
  poss: { name: 'Pronoms et possessifs', l: 0,
    fiche: "Le possessif dépend du possesseur, pas de l'objet : his = à lui, her = à elle, their = à eux. Paul and his wife, Anna and her brother. Pour un objet, un lieu ou un animal : it et its. Attention : their (leur) ≠ there (là).",
    ex: [['Anna is with her brother.', 'Anna est avec son frère.'], ['Their office is on the second floor.', 'Leur bureau est au deuxième étage.'], ['The hotel is nice. It is near the beach.', "L'hôtel est sympa. Il est près de la plage."]] },
  ord: { name: 'Ordre des mots', l: 0,
    fiche: "Sujet + verbe + complément, toujours. L'adjectif se place avant le nom et ne prend jamais de -s : two big rooms. Les adverbes de fréquence (always, usually, often, never) se placent avant le verbe, mais après be : I usually take the bus / I am always late. very much se met à la fin : I like tea very much.",
    ex: [['It is a big city.', "C'est une grande ville."], ['He never drinks coffee.', 'Il ne boit jamais de café.'], ['I like tea very much.', "J'aime beaucoup le thé."]] },
  wh: { name: 'Questions : where, what, how…', l: 0,
    fiche: "Mot interrogatif + auxiliaire + sujet + verbe : Where do you live? What time does it start? Avec be : Where is the station? Un prix : How much is it? Un nombre : How many…? Une durée : How long…? Une heure : What time…?",
    ex: [['How much is it?', 'Combien ça coûte ?'], ['How long is the flight?', 'Combien de temps dure le vol ?'], ['What time does the meeting start?', 'À quelle heure commence la réunion ?']] },
  do: { name: 'Questions et négations avec do', l: 1,
    fiche: "Au présent, les questions et les négations utilisent do (does avec he/she/it) + la base verbale : Do you like tea? She doesn't work on Fridays. Le -s passe sur does : he doesn't like, jamais he doesn't likes. Exceptions : be et les modaux (can, will, must) se passent de do : Are you ready? Can you help me?",
    ex: [['Do you speak English?', 'Tu parles anglais ?'], ['Where does he work?', 'Où est-ce qu’il travaille ?'], ["I don't understand.", 'Je ne comprends pas.']] },
  prep: { name: 'Prépositions in / on / at', l: 1,
    fiche: "at : une heure, un lieu précis (at 8, at the airport, at work, at home). on : un jour, une date, un étage (on Monday, on 5 May, on the second floor). in : un mois, une année, une ville, un pays, une partie de la journée (in July, in 2020, in London, in the morning). Transport : by bus, by train. Aller à : go to (go to work, go to London).",
    ex: [['I have a meeting at ten.', "J'ai une réunion à dix heures."], ['The shop is closed on Sunday.', 'Le magasin est fermé le dimanche.'], ['We arrive in July.', 'Nous arrivons en juillet.']] },
  there: { name: 'There is / there are', l: 1,
    fiche: "Il y a = there is (+ singulier) / there are (+ pluriel). Question : Is there…? Are there…? Négation : There isn't… / There is no… Ne traduis pas « il y a » par it has : it has veut dire « il possède ».",
    ex: [['There is a problem with my room.', 'Il y a un problème avec ma chambre.'], ['There are two banks in this street.', 'Il y a deux banques dans cette rue.'], ['Is there a pharmacy near here?', "Il y a une pharmacie près d'ici ?"]] },
  cont: { name: 'Présent en -ing (be + -ing)', l: 1,
    fiche: "be + verbe-ing pour une action en cours, maintenant ou en ce moment : I am working, it is raining. Sans be, la phrase est fausse (I working). Pour une habitude, on garde le présent simple : I work every day. Faux ami : actually = en fait ; actuellement = currently, at the moment.",
    ex: [['What are you doing?', "Qu'est-ce que tu fais ?"], ["We're waiting for the bus.", 'Nous attendons le bus.'], ["Look! It's raining.", 'Regarde ! Il pleut.']] },
  past: { name: 'Le passé (prétérit)', l: 2,
    fiche: "Prétérit pour une action terminée à un moment passé (yesterday, last week, in 2019, ago). Verbes réguliers : -ed (worked, visited). Irréguliers à apprendre : go → went, have → had, buy → bought, get → got, send → sent. Question et négation avec did + base verbale : Did you go? I didn't see it. Jamais did you went.",
    ex: [['I went to London last year.', "Je suis allé(e) à Londres l'année dernière."], ['She bought a ticket.', 'Elle a acheté un billet.'], ['Where did you go last weekend?', 'Où es-tu allé(e) le week-end dernier ?']] },
  fut: { name: 'Le futur (will, going to)', l: 2,
    fiche: "will + base verbale pour une décision, une promesse, une prévision : I'll call you tomorrow. be going to + verbe pour un projet déjà décidé ou quelque chose d'évident : We're going to visit Edinburgh. Look at the clouds, it's going to rain. Jamais de to après will.",
    ex: [['I will call you tomorrow.', "Je t'appellerai demain."], ['We are going to visit Edinburgh.', 'Nous allons visiter Édimbourg.'], ["I'll send the file tonight.", "J'enverrai le fichier ce soir."]] },
  qty: { name: 'Quantités : some, any, much, many', l: 2,
    fiche: "much + indénombrable (much time, much money), many + pluriel (many people). a lot of marche avec les deux. some dans les phrases affirmatives, any dans les questions et les négations. Indénombrables piégeux : information, advice, luggage, news, work : jamais de a/an ni de -s. Un travail = a job.",
    ex: [['How many people are coming?', 'Combien de personnes viennent ?'], ["I don't have much time.", "Je n'ai pas beaucoup de temps."], ['I need some information.', "J'ai besoin d'une information."]] },
  comp: { name: 'Comparer : bigger, more…', l: 2,
    fiche: "Adjectif court : + er than (cheap → cheaper than, big → bigger than). Adjectif long : more + adjectif + than (more important than). Superlatif : the + -est ou the most. Irréguliers : good → better → the best, bad → worse → the worst. Jamais more bigger. « que » = than (pas that).",
    ex: [['The train is faster than the bus.', 'Le train est plus rapide que le bus.'], ['London is bigger than Paris.', 'Londres est plus grande que Paris.'], ["It's the best restaurant in town.", "C'est le meilleur restaurant de la ville."]] },
  mod: { name: 'Devoir et conseiller : must, have to, should', l: 2,
    fiche: "must = obligation forte, souvent une règle. have to = obligation, souvent extérieure. should = conseil. don't have to = pas obligé ; mustn't = interdit. Après must, should, can : pas de to.",
    ex: [['You must show your passport.', 'Vous devez montrer votre passeport.'], ['You should go to bed.', 'Tu devrais aller te coucher.'], ["You don't have to come tomorrow.", "Tu n'es pas obligé(e) de venir demain."]] },
  perf: { name: 'Present perfect (have + participe)', l: 3,
    fiche: "have/has + participe passé relie le passé au présent : une expérience (I have been to New York), une action qui dure encore (I have lived here for ten years), un passé tout récent (We have just finished). for + durée, since + point de départ. Avec un moment précis du passé (yesterday, in 2019), on revient au prétérit.",
    ex: [["I've already been to New York.", 'Je suis déjà allé(e) à New York.'], ['I have worked here since 2020.', 'Je travaille ici depuis 2020.'], ["We've just finished the meeting.", 'Nous venons de finir la réunion.']] }
};

const ITEMS = [
// --- be ---
{id:'b1',l:0,t:'be',th:'v',k:'build',fr:"Je suis en vacances.",en:"I am on holiday.|I am on vacation.",d:"is in",n:"Avec I, be devient am. « En vacances » se dit on holiday (on vacation en anglais américain)."},
{id:'b2',l:0,t:'be',th:'q',k:'gap',fr:"Nous venons de France.",s:"We ___ from France.",o:"am/is/are",en:"are",n:"we → are. Pour dire d'où l'on vient : be from."},
{id:'b3',l:0,t:'be',th:'q',k:'tr',fr:"J'ai 30 ans.",en:"I am 30 (years old).",n:"L'âge se dit avec be : I am 30. Jamais « I have 30 years »."},
{id:'b4',l:0,t:'be',th:'b',k:'fix',fr:"C'est mon chef.",w:"He are my boss.",en:"He is my boss.",n:"he, she, it → is."},
{id:'b5',l:0,t:'be',th:'v',k:'build',fr:"Tu es prêt(e) ?",en:"Are you ready?",d:"Do is",n:"Question avec be : on inverse simplement (Are you…?). Pas de do avec be."},
{id:'b6',l:0,t:'be',th:'b',k:'gap',fr:"Je ne suis pas au bureau aujourd'hui.",s:"I ___ not at the office today.",o:"am/is/do",en:"am",n:"Négation de be : am/is/are + not. Pas de do avec be."},
{id:'b7',l:0,t:'be',th:'q',k:'listen',fr:"Il fait froid aujourd'hui.",en:"It is cold today.",n:"Pour la météo, le sujet est it : it is cold, it is sunny."},
{id:'b8',l:1,t:'be',th:'q',k:'tr',fr:"J'ai faim et j'ai froid.",en:"I am hungry and (I am) cold.",n:"Avoir faim, avoir froid, avoir raison : l'anglais utilise be (I am hungry, I am cold, you are right)."},
// --- articles ---
{id:'a1',l:0,t:'art',th:'b',k:'build',fr:"Je suis infirmière.",en:"I am a nurse.",d:"the an",n:"Pour dire son métier, a/an est obligatoire : I am a nurse."},
{id:'a2',l:0,t:'art',th:'v',k:'gap',fr:"J'ai besoin d'un parapluie.",s:"I need ___ umbrella.",o:"a/an/the",en:"an",n:"an devant un son voyelle : an umbrella, an apple, an hour."},
{id:'a3',l:0,t:'art',th:'q',k:'tr',fr:"J'aime le café.",en:"I like coffee.|I love coffee.",n:"Pour parler d'une chose en général, pas de the : I like coffee, I love music."},
{id:'a4',l:1,t:'art',th:'v',k:'fix',fr:"C'est à une heure d'ici.",w:"It is a hour from here.",en:"It is an hour from here.|It is an hour away.",n:"Dans hour, le h ne se prononce pas : son voyelle → an hour."},
{id:'a5',l:0,t:'art',th:'v',k:'build',fr:"Le train est en retard.",en:"The train is late.",d:"a in",n:"On parle d'un train précis → the."},
{id:'a6',l:1,t:'art',th:'b',k:'gap',fr:"C'est une application utile.",s:"It is ___ useful app.",o:"a/an/the",en:"a",n:"useful se prononce « you-sful » : son consonne → a. C'est le son qui compte, pas la lettre."},
{id:'a7',l:0,t:'art',th:'b',k:'tr',fr:"Elle est ingénieure.",en:"She is an engineer.",n:"Métier → a/an ; engineer commence par un son voyelle → an."},
// --- présent simple ---
{id:'p1',l:0,t:'ps',th:'q',k:'build',fr:"Il habite à Londres.",en:"He lives in London.",d:"live at",n:"he/she/it → -s : he lives. Habiter « à » une ville : in London."},
{id:'p2',l:0,t:'ps',th:'b',k:'gap',fr:"Elle travaille dans une banque.",s:"She ___ in a bank.",o:"work/works/working",en:"works",n:"she → works : le -s de la 3e personne."},
{id:'p3',l:0,t:'ps',th:'b',k:'tr',fr:"Mon collègue parle espagnol.",en:"My [colleague/coworker/co-worker] speaks Spanish.",n:"My colleague = he → speaks. Les langues prennent une majuscule : Spanish."},
{id:'p4',l:1,t:'ps',th:'q',k:'fix',fr:"Ma sœur regarde la télé tous les soirs.",w:"My sister watch TV every evening.",en:"My sister watches TV every [evening/night].",n:"My sister = she → watches (-es après ch, sh, s, x, o)."},
{id:'p5',l:0,t:'ps',th:'v',k:'build',fr:"Le bus part à huit heures.",en:"The bus leaves at eight.",d:"leave on",n:"The bus = it → leaves. Heure précise : at."},
{id:'p6',l:0,t:'ps',th:'q',k:'gap',fr:"Il a deux enfants.",s:"He ___ two children.",o:"have/has/haves",en:"has",n:"have devient has avec he, she, it."},
{id:'p7',l:0,t:'ps',th:'b',k:'listen',fr:"Elle commence le travail à neuf heures.",en:"She starts work at nine.",n:"starts : le -s s'entend, écoute-le bien."},
{id:'p8',l:1,t:'ps',th:'v',k:'tr',fr:"Le magasin ouvre à neuf heures.",en:"The [shop/store] opens at nine (am).",n:"The shop = it → opens."},
// --- demander poliment ---
{id:'c1',l:0,t:'polite',th:'v',k:'build',fr:"Je voudrais un café, s'il vous plaît.",en:"I would like a coffee, please.",d:"want the",n:"I would like (I'd like) = je voudrais. Plus poli que I want."},
{id:'c2',l:0,t:'polite',th:'v',k:'tr',fr:"Est-ce que je peux payer par carte ?",en:"[Can/Could/May] I pay by (credit) card?|[Can/Could/May] I pay [with a/with my/with] (credit) card?",n:"Can I + verbe = puis-je. Payer par carte : pay by card."},
{id:'c3',l:0,t:'polite',th:'v',k:'fix',fr:"Je peux avoir l'addition, s'il vous plaît ?",w:"Can I to have the bill, please?",en:"[Can/Could/May] I [have/get] the [bill/check], please?",n:"Après can, could, must, will : jamais de to."},
{id:'c4',l:1,t:'polite',th:'b',k:'build',fr:"Pourriez-vous répéter, s'il vous plaît ?",en:"Could you repeat that, please?|Could you please repeat that?|Could you repeat, please?",d:"to do",n:"Could you + verbe = pourriez-vous. Pas de to, pas de do."},
{id:'c5',l:0,t:'polite',th:'v',k:'gap',fr:"Est-ce que je peux avoir un verre d'eau ?",s:"___ I have a glass of water, please?",o:"Do/Can/Am",en:"Can|Could",n:"Pour demander quelque chose : Can I have…? (Could I have…? est encore plus poli)."},
{id:'c6',l:1,t:'polite',th:'b',k:'tr',fr:"Je voudrais parler à Mme Smith.",en:"I would like to [speak/talk] [to/with] [Mrs/Ms] Smith.|Could I [speak/talk] to [Mrs/Ms] Smith?",n:"would like + to + verbe : I'd like to speak to… Avec un verbe, to revient."},
{id:'c7',l:0,t:'polite',th:'v',k:'free',fr:"Au café : commande poliment un thé et un croissant.",en:"I would like a tea and a croissant, please.|Can I have a tea and a croissant, please?|Could I have a tea and a croissant, please?",keys:['tea','croissant'],n:"Formules utiles : I'd like…, Can I have…?, Could I have…? + please."},
{id:'c8',l:0,t:'polite',th:'v',k:'listen',fr:"Est-ce que je pourrais avoir le menu, s'il vous plaît ?",en:"Could I have the menu, please?",n:"Could I have…? : la formule la plus utile au restaurant."},
// --- possessifs ---
{id:'o1',l:0,t:'poss',th:'v',k:'build',fr:"C'est mon passeport.",en:"It is my passport.|This is my passport.",d:"me he",n:"mon, ma, mes = my."},
{id:'o2',l:0,t:'poss',th:'q',k:'gap',fr:"Anna est avec son frère.",s:"Anna is with ___ brother.",o:"his/her/its",en:"her",n:"Le possessif suit le possesseur : Anna → her (à elle), même si c'est son frère."},
{id:'o3',l:0,t:'poss',th:'b',k:'tr',fr:"Paul et sa femme travaillent ici.",en:"Paul and his wife work here.",n:"Paul → his (à lui). Et Paul and his wife = they → work, sans -s."},
{id:'o4',l:1,t:'poss',th:'v',k:'fix',fr:"L'hôtel est sympa. Il est près de la plage.",w:"The hotel is nice. He is near the beach.",en:"The hotel is nice. It is [near/close to] the beach.",n:"Pour un objet, un lieu ou un animal : it (jamais he ou she)."},
{id:'o5',l:1,t:'poss',th:'b',k:'build',fr:"Leur bureau est au deuxième étage.",en:"Their office is on the second floor.",d:"There in",n:"their = leur (≠ there = là). Un étage : on the second floor."},
{id:'o6',l:1,t:'poss',th:'q',k:'gap',fr:"Où est mon téléphone ? Je ne le trouve pas.",s:"Where is my phone? I can't find ___.",o:"it/him/its",en:"it",n:"Pour un objet, le pronom complément est it."},
// --- ordre des mots ---
{id:'w1',l:0,t:'ord',th:'v',k:'build',fr:"C'est une grande ville.",en:"It is a big city.|It is a large city.",d:"bigs",n:"L'adjectif se place avant le nom : a big city. Et il ne prend jamais de -s."},
{id:'w2',l:0,t:'ord',th:'q',k:'tr',fr:"J'ai un chat noir.",en:"I have (got) a black cat.",n:"Adjectif avant le nom : a black cat (pas a cat black)."},
{id:'w3',l:0,t:'ord',th:'q',k:'build',fr:"J'aime beaucoup le thé.",en:"I like tea very much.|I really like tea.|I love tea.",d:"the",n:"very much se place à la fin : I like tea very much. Pas de the : le thé en général."},
{id:'w4',l:1,t:'ord',th:'v',k:'fix',fr:"Nous avons deux grandes chambres.",w:"We have two rooms bigs.",en:"We have two [big/large] rooms.",n:"Adjectif avant le nom, et toujours invariable : two big rooms."},
{id:'w5',l:1,t:'ord',th:'b',k:'build',fr:"Je suis toujours en retard le lundi.",en:"I am always late on Mondays.",d:"in",n:"always se place après be (I am always late), mais avant les autres verbes (I always take the bus)."},
{id:'w6',l:1,t:'ord',th:'b',k:'gap',fr:"Elle va généralement au travail en bus.",s:"She ___ to work by bus.",o:"goes usually/usually goes/usually go",en:"usually goes",n:"usually avant le verbe, et le -s reste sur le verbe : she usually goes."},
{id:'w7',l:1,t:'ord',th:'q',k:'tr',fr:"Il ne boit jamais de café.",en:"He never drinks coffee.",n:"never se place avant le verbe et remplace not : he never drinks."},
// --- do ---
{id:'d1',l:0,t:'do',th:'q',k:'build',fr:"Est-ce que tu aimes le thé ?",en:"Do you like tea?",d:"Are the",n:"Question au présent : Do + sujet + verbe. Pas de the : le thé en général."},
{id:'d2',l:1,t:'do',th:'b',k:'tr',fr:"Je ne parle pas allemand.",en:"I do not speak German.",n:"Négation au présent : do not (don't) + verbe."},
{id:'d3',l:1,t:'do',th:'b',k:'fix',fr:"Elle ne travaille pas le vendredi.",w:"She don't work on Fridays.",en:"She does not work on [Fridays/Friday].",n:"she → does not (doesn't), jamais don't."},
{id:'d4',l:1,t:'do',th:'b',k:'gap',fr:"Est-ce qu'il parle anglais ?",s:"___ he speak English?",o:"Do/Does/Is",en:"Does",n:"he/she/it → Does, et le verbe reste sans -s : Does he speak…?"},
{id:'d5',l:1,t:'do',th:'q',k:'fix',fr:"Il n'aime pas le poisson.",w:"He doesn't likes fish.",en:"He does not like fish.",n:"Après does/doesn't, le verbe perd son -s : le -s est déjà sur does."},
{id:'d6',l:1,t:'do',th:'b',k:'tr',fr:"Est-ce que vous travaillez le samedi ?",en:"Do you work on [Saturdays/Saturday]?|Do you work Saturdays?",n:"Question : Do you + verbe ? Un jour de la semaine : on Saturday(s)."},
{id:'d7',l:1,t:'do',th:'v',k:'listen',fr:"Je ne comprends pas. Pouvez-vous parler plus lentement ?",en:"I don't understand. Can you speak more slowly?",n:"Phrase de survie en voyage : I don't understand. Can you speak more slowly?"},
{id:'d8',l:1,t:'do',th:'b',k:'free',fr:"Demande à quelqu'un où il travaille et s'il aime son travail.",en:"Where do you work? Do you like your [job/work]?|Where do you work and do you like your job?",keys:['where','work|job','like'],n:"Deux questions avec do : Where do you work? Do you like your job?"},
// --- questions ---
{id:'h1',l:0,t:'wh',th:'v',k:'tr',fr:"Combien ça coûte ?",en:"How much is [it/this/that]?|How much does [it/this/that] cost?",n:"Pour un prix : How much…? (How much is it? est le plus courant)."},
{id:'h2',l:0,t:'wh',th:'v',k:'build',fr:"Où est la gare ?",en:"Where is the (train) station?",d:"Who are",n:"Where = où. Avec be, on inverse : Where is…?"},
{id:'h3',l:0,t:'wh',th:'v',k:'gap',fr:"Quelle heure est-il ?",s:"___ time is it?",o:"What/How/Which",en:"What",n:"Quelle heure : What time…?"},
{id:'h4',l:0,t:'wh',th:'q',k:'tr',fr:"Comment tu t'appelles ?",en:"What is your name?",n:"On demande le nom avec What : What's your name? (pas How)."},
{id:'h5',l:1,t:'wh',th:'b',k:'tr',fr:"À quelle heure commence la réunion ?",en:"[What time/When] does the meeting [start/begin]?|What time is the meeting?",n:"Question au présent avec un nom singulier : What time does the meeting start? (does + base verbale)."},
{id:'h6',l:1,t:'wh',th:'v',k:'fix',fr:"Combien coûte le billet ?",w:"How much costs the ticket?",en:"How much does the ticket cost?|How much is the ticket?",n:"Pas d'inversion du verbe comme en français : on passe par does (How much does the ticket cost?) ou par be."},
{id:'h7',l:1,t:'wh',th:'v',k:'build',fr:"Combien de temps dure le vol ?",en:"How long is the flight?",d:"much time",n:"Pour une durée : How long…? (pas How much time)."},
{id:'h8',l:1,t:'wh',th:'v',k:'free',fr:"À l'office de tourisme : demande où est le musée et à quelle heure il ouvre.",en:"Where is the museum? What time does it open?|Excuse me, where is the museum? When does it open?",keys:['where','museum','open'],n:"Where is…? puis What time does it open? (does + open sans -s)."},
{id:'h9',l:1,t:'wh',th:'v',k:'listen',fr:"Où est la pharmacie la plus proche ?",en:"Where is the nearest pharmacy?",n:"the nearest = le/la plus proche."},
{id:'h10',l:1,t:'wh',th:'v',k:'free',fr:"Dans la rue : demande ton chemin pour aller à la gare.",en:"Excuse me, where is the station?|Excuse me, how do I get to the station?",keys:['station'],n:"Excuse me, where is…? ou How do I get to…?"},
// --- prépositions ---
{id:'r1',l:0,t:'prep',th:'b',k:'tr',fr:"J'ai une réunion à dix heures.",en:"I have (got) a meeting at ten.",n:"Une heure précise : at (at ten, at 10:30)."},
{id:'r2',l:1,t:'prep',th:'q',k:'gap',fr:"Le magasin est fermé le dimanche.",s:"The shop is closed ___ Sunday.",o:"in/on/at",en:"on",n:"Un jour : on (on Sunday, on Monday morning)."},
{id:'r3',l:1,t:'prep',th:'v',k:'gap',fr:"Nous arrivons en juillet.",s:"We arrive ___ July.",o:"in/on/at",en:"in",n:"Un mois, une année, une saison : in (in July, in 2026, in summer)."},
{id:'r4',l:1,t:'prep',th:'v',k:'build',fr:"Je suis à l'aéroport.",en:"I am at the airport.",d:"in to",n:"Un lieu précis où l'on fait quelque chose : at (at the airport, at work, at home)."},
{id:'r5',l:1,t:'prep',th:'b',k:'tr',fr:"Je vais au travail en métro.",en:"I go to work by [metro/subway/underground/tube].|I take the [metro/subway/underground/tube] to work.",n:"go to work (sans the). Moyen de transport : by + nom (by metro, by bus, by car)."},
{id:'r6',l:1,t:'prep',th:'b',k:'tr',fr:"Je travaille le lundi.",en:"I work on [Mondays/Monday].|I work Mondays.",n:"Un jour : on Monday. Avec -s (on Mondays) : tous les lundis."},
{id:'r7',l:1,t:'prep',th:'b',k:'listen',fr:"La réunion est mardi à quinze heures.",en:"The meeting is on Tuesday at three.",n:"on + jour, at + heure."},
{id:'r8',l:2,t:'prep',th:'q',k:'fix',fr:"Je suis né(e) en 1990.",w:"I was born on 1990.",en:"I was born in 1990.",n:"Une année : in. Et « je suis né(e) » = I was born, au passé."},
// --- there is / are ---
{id:'t1',l:1,t:'there',th:'v',k:'build',fr:"Il y a un problème avec ma chambre.",en:"There is a problem with my room.",d:"It have",n:"il y a + singulier = there is."},
{id:'t2',l:1,t:'there',th:'q',k:'gap',fr:"Il y a deux banques dans cette rue.",s:"There ___ two banks in this street.",o:"is/are/have",en:"are",n:"il y a + pluriel = there are."},
{id:'t3',l:1,t:'there',th:'v',k:'tr',fr:"Est-ce qu'il y a un restaurant près d'ici ?",en:"Is there a restaurant [near here/nearby/around here/close by]?",n:"Question : on inverse → Is there…? Are there…?"},
{id:'t4',l:1,t:'there',th:'b',k:'fix',fr:"Il y a une salle de réunion au premier étage.",w:"It has a meeting room on the first floor.",en:"There is a meeting room on the first floor.",n:"il y a ≠ it has (« il possède »). Il y a = there is."},
{id:'t5',l:1,t:'there',th:'v',k:'listen',fr:"Il n'y a pas de train le dimanche.",en:"There are no trains on Sundays.",n:"there are no + pluriel = il n'y a pas de."},
{id:'t6',l:2,t:'there',th:'q',k:'tr',fr:"Il n'y a pas de lait.",en:"There is no milk.|There is not any milk.",n:"Négation : there is no… ou there isn't any…"},
// --- be + -ing ---
{id:'n1',l:1,t:'cont',th:'q',k:'gap',fr:"Regarde ! Il pleut.",s:"Look! It ___.",o:"rains/is raining/raining",en:"is raining",n:"Action en train de se passer : be + -ing (it is raining)."},
{id:'n2',l:1,t:'cont',th:'b',k:'fix',fr:"Elle travaille de chez elle aujourd'hui.",w:"She working from home today.",en:"She is working from home today.",n:"Le présent en -ing a toujours besoin de be : she is working."},
{id:'n3',l:1,t:'cont',th:'v',k:'tr',fr:"Nous attendons le bus.",en:"We are waiting for the bus.",n:"Action en cours → be + -ing. Attendre quelque chose = wait for something."},
{id:'n4',l:1,t:'cont',th:'q',k:'build',fr:"Qu'est-ce que tu fais ?",en:"What are you doing?",d:"do make",n:"En ce moment → be + -ing : What are you doing?"},
{id:'n5',l:2,t:'cont',th:'b',k:'tr',fr:"En ce moment, je travaille sur un nouveau projet.",en:"[At the moment/Right now/Currently] I am working on a new project.|I am (currently) working on a new project( [at the moment/right now]).",n:"En ce moment → be + -ing. Faux ami : actually = en fait ; actuellement = currently."},
{id:'n6',l:2,t:'cont',th:'b',k:'listen',fr:"J'appelle au sujet de l'offre d'emploi.",en:"I am calling about the job offer.",n:"I'm calling about… : la phrase type au téléphone."},
{id:'n7',l:2,t:'cont',th:'b',k:'tr',fr:"Actuellement, je cherche un travail.",en:"[Currently/At the moment/Right now] I am looking for a job.|I am (currently) looking for a job( [at the moment/right now]).",n:"actuellement = currently (actually = en fait). Un travail = a job (work est indénombrable)."},
// --- passé ---
{id:'s1',l:2,t:'past',th:'v',k:'build',fr:"Je suis allé(e) à Londres l'année dernière.",en:"I went to London last year.",d:"go the",n:"Action terminée (l'année dernière) → prétérit. go est irrégulier : go → went. Pas de the devant last year."},
{id:'s2',l:2,t:'past',th:'b',k:'gap',fr:"Hier, j'ai eu une longue réunion.",s:"Yesterday I ___ a long meeting.",o:"have/had/haved",en:"had",n:"Hier → prétérit. have → had."},
{id:'s3',l:2,t:'past',th:'v',k:'tr',fr:"Nous avons visité le musée hier.",en:"We visited the museum yesterday.|Yesterday we visited the museum.",n:"Avec un moment passé précis (hier), on utilise le prétérit : visited. Pas we have visited."},
{id:'s4',l:2,t:'past',th:'v',k:'fix',fr:"Tu es allé(e) à la plage ?",w:"Did you went to the beach?",en:"Did you go to the beach?",n:"Après did, base verbale : did you go (did porte déjà le passé)."},
{id:'s5',l:2,t:'past',th:'b',k:'tr',fr:"Je n'ai pas reçu ton e-mail.",en:"I did not [get/receive] your email.|I have not [got/received] your email.",n:"Négation au passé : didn't + base verbale (I didn't get). I haven't received est aussi correct."},
{id:'s6',l:2,t:'past',th:'q',k:'build',fr:"Elle a acheté un billet.",en:"She bought a ticket.",d:"buyed buy",n:"buy est irrégulier : buy → bought."},
{id:'s7',l:2,t:'past',th:'q',k:'gap',fr:"Où es-tu allé(e) le week-end dernier ?",s:"Where ___ you go last weekend?",o:"do/did/were",en:"did",n:"Question au passé : did + sujet + base verbale."},
{id:'s8',l:2,t:'past',th:'b',k:'listen',fr:"Je t'ai envoyé le rapport ce matin.",en:"I sent you the report this morning.",n:"send → sent (irrégulier)."},
{id:'s9',l:2,t:'past',th:'q',k:'free',fr:"Raconte en une ou deux phrases ce que tu as fait hier.",en:"Yesterday I went to work and I cooked dinner.|Yesterday I visited my parents.",keys:['\\b(went|was|were|visited|stayed|had|did|saw|ate|worked|watched|played|cooked|bought|met|called|read|slept|walked|made|took)\\b'],n:"Hier → prétérit : went, had, visited, watched…"},
{id:'s10',l:2,t:'past',th:'v',k:'tr',fr:"J'ai réservé une chambre pour deux nuits.",en:"I [booked/reserved] a room for two nights.|I have [booked/reserved] a room for two nights.",n:"réserver = book (ou reserve). Une durée : for two nights."},
// --- futur ---
{id:'f1',l:2,t:'fut',th:'b',k:'build',fr:"Je t'appellerai demain.",en:"I will call you tomorrow.",d:"calling to",n:"will + base verbale pour une promesse ou une décision."},
{id:'f2',l:2,t:'fut',th:'v',k:'tr',fr:"Nous allons visiter Édimbourg.",en:"We are going to visit Edinburgh.|We will visit Edinburgh.",n:"Projet déjà décidé : be going to + verbe."},
{id:'f3',l:2,t:'fut',th:'b',k:'fix',fr:"J'enverrai le fichier ce soir.",w:"I will to send the file tonight.",en:"I will send the file [tonight/this evening].",n:"Après will, jamais de to : I will send."},
{id:'f4',l:2,t:'fut',th:'q',k:'gap',fr:"Regarde les nuages ! Il va pleuvoir.",s:"Look at the clouds! It ___ rain.",o:"is going to/will to/going",en:"is going to|will",n:"Quand on voit que ça va arriver : be going to."},
{id:'f5',l:2,t:'fut',th:'b',k:'free',fr:"Ton collègue te demande quand tu finiras le rapport. Réponds : vendredi.",en:"I will finish it on Friday.|I will finish the report on Friday.",keys:['friday'],n:"I'll + verbe + on Friday."},
{id:'f6',l:2,t:'fut',th:'v',k:'listen',fr:"Je prendrai le train de dix heures.",en:"I will take the ten o'clock train.",n:"the ten o'clock train = le train de 10 h."},
{id:'f7',l:2,t:'fut',th:'b',k:'free',fr:"Écris un court message pour prévenir que tu seras en retard à la réunion.",en:"Sorry, I will be late for the meeting.|I am sorry, I will be ten minutes late for the meeting.",keys:['late'],n:"I'll be late for the meeting (late for = en retard à)."},
// --- quantités ---
{id:'q1',l:2,t:'qty',th:'v',k:'gap',fr:"Combien de personnes viennent ?",s:"How ___ people are coming?",o:"much/many/lot",en:"many",n:"people est un pluriel dénombrable → many."},
{id:'q2',l:2,t:'qty',th:'b',k:'tr',fr:"Je n'ai pas beaucoup de temps.",en:"I do not have [much/a lot of] time.|I have not got much time.",n:"time est indénombrable → much (ou a lot of)."},
{id:'q3',l:2,t:'qty',th:'v',k:'fix',fr:"J'ai besoin d'une information.",w:"I need an information.",en:"I need some information.|I need (a piece of) information.",n:"information est indénombrable en anglais : pas de an, pas de -s."},
{id:'q4',l:2,t:'qty',th:'q',k:'build',fr:"Il y a des pommes dans la cuisine.",en:"There are (some) apples in the kitchen.",d:"any is",n:"Phrase affirmative → some. there are + pluriel."},
{id:'q5',l:2,t:'qty',th:'b',k:'gap',fr:"Nous n'avons aucune réunion aujourd'hui.",s:"We don't have ___ meetings today.",o:"some/any/no",en:"any",n:"Négation → any (we don't have any…)."},
{id:'q6',l:2,t:'qty',th:'v',k:'tr',fr:"Combien de bagages avez-vous ?",en:"How [many bags/many suitcases/much luggage] do you have?|How [many bags/many suitcases/much luggage] have you got?",n:"luggage est indénombrable : How much luggage? ou How many bags?"},
// --- comparer ---
{id:'m1',l:2,t:'comp',th:'v',k:'build',fr:"Cet hôtel est moins cher que l'autre.",en:"This hotel is cheaper than the other (one).",d:"more that",n:"moins cher = cheaper (adjectif court + -er) ; que = than."},
{id:'m2',l:2,t:'comp',th:'q',k:'fix',fr:"Londres est plus grande que Paris.",w:"London is more big than Paris.",en:"London is bigger than Paris.",n:"Adjectif court : -er (bigger, avec doublement du g). Jamais more big."},
{id:'m3',l:2,t:'comp',th:'b',k:'gap',fr:"Ce projet est plus important que le précédent.",s:"This project is ___ than the last one.",o:"more important/importanter/most important",en:"more important",n:"Adjectif long : more + adjectif + than."},
{id:'m4',l:2,t:'comp',th:'v',k:'tr',fr:"C'est le meilleur restaurant de la ville.",en:"[It/This] is the best restaurant in [the city/town/the town].",n:"good → better → the best. « de la ville » après un superlatif : in the city."},
{id:'m5',l:2,t:'comp',th:'q',k:'listen',fr:"Le train est plus rapide que le bus.",en:"The train is faster than the bus.",n:"fast → faster than."},
// --- devoir / conseiller ---
{id:'x1',l:2,t:'mod',th:'b',k:'tr',fr:"Je dois partir à cinq heures.",en:"I [have to/must/need to/have got to] leave at five.",n:"devoir = have to (obligation) ou must."},
{id:'x2',l:2,t:'mod',th:'v',k:'fix',fr:"Vous devez montrer votre passeport.",w:"You must to show your passport.",en:"You [must/have to] show your passport.",n:"Après must, pas de to (have to, lui, garde son to)."},
{id:'x3',l:3,t:'mod',th:'q',k:'gap',fr:"Tu as l'air fatigué(e). Tu devrais aller te coucher.",s:"You look tired. You ___ go to bed.",o:"should/must to/would",en:"should",n:"Conseil : should + base verbale."},
{id:'x4',l:3,t:'mod',th:'b',k:'build',fr:"Tu n'es pas obligé(e) de venir demain.",en:"You don't have to come tomorrow.",d:"mustn't to",n:"don't have to = pas obligé ; mustn't = interdit."},
// --- present perfect ---
{id:'e1',l:3,t:'perf',th:'v',k:'tr',fr:"Je suis déjà allé(e) à New York.",en:"I have already been to New York.|I have been to New York (before).",n:"Une expérience (déjà) → have + participe passé. Être allé quelque part = have been to."},
{id:'e2',l:3,t:'perf',th:'b',k:'gap',fr:"Je travaille ici depuis 2020.",s:"I ___ here since 2020.",o:"work/have worked/am working",en:"have worked",n:"Depuis + action qui continue → present perfect (même si le français dit « je travaille »)."},
{id:'e3',l:3,t:'perf',th:'b',k:'fix',fr:"Je travaille ici depuis trois ans.",w:"I work here since three years.",en:"I have [worked/been working] here for three years.",n:"Depuis + durée → have worked… for three years. for + durée, since + point de départ."},
{id:'e4',l:3,t:'perf',th:'v',k:'build',fr:"Tu as déjà visité l'Écosse ?",en:"Have you ever visited Scotland?|Have you ever been to Scotland?",d:"Did already",n:"« Déjà » dans une question (au moins une fois dans ta vie) = ever : Have you ever…?"},
{id:'e5',l:3,t:'perf',th:'b',k:'tr',fr:"Nous venons de finir la réunion.",en:"We have just finished the meeting.|We just finished the meeting.",n:"venir de + infinitif → have just + participe passé."},
{id:'e6',l:3,t:'perf',th:'q',k:'gap',fr:"J'habite ici depuis dix ans.",s:"I have lived here ___ ten years.",o:"since/for/during",en:"for",n:"for + durée (for ten years) ; since + point de départ (since 2016)."},
{id:'e7',l:3,t:'perf',th:'v',k:'free',fr:"Raconte une expérience de voyage : où es-tu déjà allé(e) ?",en:"I have been to Spain and Italy.|I went to Morocco last year.",keys:['\\b(been|went|visited|travelled|traveled|gone)\\b'],n:"Expérience sans date : I have been to… ; avec une date : I went to… last year."},
// --- situations libres en plus ---
{id:'g1',l:0,t:'be',th:'q',k:'free',fr:"Présente-toi : ton prénom, ton âge et la ville où tu habites.",en:"My name is Sam. I am 30 (years old). I live in Lyon.",keys:['name|i am','live|from'],n:"My name is… / I am 30 (l'âge avec be) / I live in…"},
{id:'g2',l:1,t:'art',th:'b',k:'free',fr:"Présente ton travail : ton métier et l'endroit où tu travailles.",en:"I am an accountant. I work in an office in Paris.|I am a teacher and I work in a school.",keys:['i am|i work'],n:"I am a/an + métier. I work in/at/for…"},
{id:'g3',l:1,t:'polite',th:'v',k:'free',fr:"À l'hôtel : dis que tu as une réservation au nom de Martin.",en:"I have a reservation in the name of Martin.|I have a booking under the name Martin.|Hello, I have a reservation for Martin.",keys:['reservation|booking|booked|reserved','martin'],n:"I have a reservation (a booking) under the name… / in the name of…"},
{id:'g4',l:1,t:'ps',th:'q',k:'free',fr:"Dis ce que tu aimes faire le week-end (deux choses).",en:"At the weekend I like reading and cooking.|I like to go to the cinema and to play football at the weekend.",keys:['like|love|enjoy'],n:"I like + verbe-ing (ou to + verbe) : I like reading, I love cooking."}
];

const TEST = [
{id:'T1',l:0,t:'be',k:'mcq',q:"Comment dit-on « Je suis fatigué(e) » ?",o:['I am tired.','I have tired.','I tired.','Me is tired.'],a:0,n:"Être = be : I am tired."},
{id:'T2',l:0,t:'ps',k:'build',fr:"Elle travaille à Londres.",en:"She works in London.",d:"work at",n:"she → works (le -s de he/she/it) ; une ville : in London."},
{id:'T3',l:0,t:'art',k:'mcq',q:"Choisis la phrase correcte :",o:['I am teacher.','I am a teacher.','I teacher.','I am an teacher.'],a:1,n:"Un métier prend toujours a/an : I am a teacher."},
{id:'T4',l:1,t:'do',k:'tr',fr:"Est-ce que tu parles anglais ?",en:"Do you speak English?|Can you speak English?",n:"Question au présent : Do you + verbe ?"},
{id:'T5',l:1,t:'prep',k:'mcq',q:"Complète : The shop is closed ___ Sunday.",o:['in','on','at','to'],a:1,n:"Un jour de la semaine : on Sunday."},
{id:'T6',l:1,t:'there',k:'build',fr:"Il y a deux chambres.",en:"There are two rooms.",d:"is have",n:"il y a + pluriel = there are."},
{id:'T7',l:2,t:'past',k:'mcq',q:"Complète : Yesterday, we ___ to the cinema.",o:['go','went','goed','have gone'],a:1,n:"Hier → prétérit ; go est irrégulier : went."},
{id:'T8',l:2,t:'fut',k:'tr',fr:"Je partirai demain.",en:"I will leave tomorrow.|I am leaving tomorrow.|I am going to leave tomorrow.",n:"Futur : will + verbe (ou be going to)."},
{id:'T9',l:2,t:'qty',k:'mcq',q:"Complète : How ___ money do you have?",o:['many','much','lot','few'],a:1,n:"money est indénombrable → much."},
{id:'T10',l:3,t:'perf',k:'mcq',q:"Complète : I ___ in Paris since 2019.",o:['live','am living','have lived','lived'],a:2,n:"Depuis + action qui continue → present perfect : I have lived."},
{id:'T11',l:3,t:'mod',k:'mcq',q:"« Tu n'es pas obligé(e) de venir » se dit :",o:["You mustn't come.","You don't have to come.","You haven't to come.","You must not to come."],a:1,n:"don't have to = pas obligé ; mustn't = interdit."},
{id:'T12',l:3,t:'perf',k:'tr',fr:"Je n'ai jamais pris l'avion.",en:"I have never [flown/taken a plane/been on a plane/travelled by plane].",n:"Une expérience (jamais) → have never + participe passé."}
];

const DATA = { LEVELS, THEMES, TAGS, ITEMS, TEST };
if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
else root.DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
