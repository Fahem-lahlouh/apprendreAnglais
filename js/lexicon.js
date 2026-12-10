/* Vocabulaire en contexte : mots et expressions utiles, classés par SENS (un sens = une carte à réviser).
   Entrée : { id, w, type, cats, ipa, verb, senses }
     type   mot | expr (expression) | pv (verbe à particule)
     cats   quotidien | it | reunion | voyage | amis | admin
     ipa    [US, UK] d'après les dictionnaires courants, ou null (jamais inventé pour remplir)
     verb   base du verbe correspondant dans js/verbs.js, s'il existe
   Sens : { id, fr, ar, reg, build, ex:[anglais, français, arabe], also, ok2, ko, col, trap, note }
     reg    n neutre · f familier · p professionnel
     also   autres réponses justes (séparées par |)      ok2  [phrase, remarque] : juste mais moins naturel
     ko     [phrase, type, explication] : type g = grammaire, m = sens différent, r = registre, u = peu naturel
     col    [expression, traduction]   trap  piège ou faux ami   fa  le faux sens tentant pour un francophone
   État éditorial : contenu rédigé pour l'appli, NON RELU par un enseignant ni par un locuteur arabophone (EDITORIAL). */
(function (root) {
'use strict';
const EDITORIAL = 'à relire';
const CATS = { quotidien: 'Quotidien', it: 'Travail IT', reunion: 'Réunion', voyage: 'Voyage', amis: 'Entre amis', admin: 'Administration' };
const TYPES = { mot: 'Mot', expr: 'Expression', pv: 'Verbe à particule' };
const REG = { n: 'neutre', f: 'familier', p: 'professionnel' };
const KO = { g: 'Erreur de grammaire', m: 'Le sens change', r: 'Registre inadapté', u: 'Compris, mais peu naturel' };

const ENTRIES = [
  { id: 'figure-out', w: 'figure out', type: 'pv', cats: ['it', 'quotidien'], ipa: null, senses: [
    { id: 'figure-out', fr: 'comprendre, trouver la solution (après réflexion)', ar: 'يفهم / يجد الحل', reg: 'n', build: 'figure out + chose · figure out why / how…',
      ex: ['I figured out the issue.', "J'ai compris d'où venait le problème.", 'فهمتُ سبب المشكلة.'], also: 'I figured the issue out.|I figured out the problem.',
      col: [['figure out why', 'comprendre pourquoi'], ['figure out how to do it', 'trouver comment faire']] }] },
  { id: 'follow-up', w: 'follow up', type: 'pv', cats: ['reunion', 'it'], ipa: null, senses: [
    { id: 'follow-up', fr: 'relancer, faire un suivi', ar: 'يتابع / يستفسر عن المستجدات', reg: 'p', build: 'follow up with + personne · follow up on + sujet',
      ex: ["I'll follow up with the client tomorrow.", 'Je relancerai le client demain.', 'سأتابع مع العميل غدًا.'], also: 'I will follow up with the client tomorrow.|Tomorrow I will follow up with the client.',
      ko: [["I'll follow the client tomorrow.", 'm', 'follow seul veut dire « suivre » quelqu’un. Relancer = follow up with.']],
      col: [['follow up on a ticket', 'faire le suivi d’un ticket'], ['a follow-up email', 'un e-mail de relance']] }] },
  { id: 'actually', w: 'actually', type: 'mot', cats: ['quotidien', 'reunion'], ipa: ['ˈæktʃuəli', 'ˈæktʃuəli'], senses: [
    { id: 'actually', fr: 'en fait, à vrai dire', ar: 'في الواقع / في الحقيقة', reg: 'n',
      ex: ["Actually, I'm not sure.", 'En fait, je ne suis pas sûr.', 'في الواقع، لستُ متأكدًا.'], also: 'Actually, I am not sure.',
      fa: 'actuellement', trap: 'Faux ami : actually ne veut pas dire « actuellement ». Actuellement = currently, at the moment.' }] },
  { id: 'currently', w: 'currently', type: 'mot', cats: ['it', 'reunion'], ipa: ['ˈkɜːrəntli', 'ˈkʌrəntli'], senses: [
    { id: 'currently', fr: 'actuellement, en ce moment', ar: 'حاليًا', reg: 'p',
      ex: ["I'm currently working on the login page.", 'Je travaille actuellement sur la page de connexion.', 'أعمل حاليًا على صفحة تسجيل الدخول.'],
      also: "I am currently working on the login page.|I'm working on the login page at the moment.|I am working on the login page at the moment.",
      ko: [["I'm actually working on the login page.", 'm', 'actually = en fait. Pour « actuellement », dis currently ou at the moment.']] }] },
  { id: 'eventually', w: 'eventually', type: 'mot', cats: ['quotidien', 'it'], ipa: ['ɪˈventʃuəli', 'ɪˈventʃuəli'], senses: [
    { id: 'eventually', fr: 'finalement, au bout d’un moment', ar: 'في النهاية', reg: 'n',
      ex: ['We eventually found the cause.', 'Nous avons fini par trouver la cause.', 'وجدنا السبب في النهاية.'], also: 'Eventually, we found the cause.|We found the cause eventually.|Eventually we found the cause.',
      fa: 'éventuellement', trap: 'Faux ami : eventually ne veut pas dire « éventuellement ». Éventuellement = possibly, maybe.' }] },
  { id: 'look-for', w: 'look for', type: 'pv', cats: ['quotidien'], ipa: null, senses: [
    { id: 'look-for', fr: 'chercher (ce qu’on veut trouver)', ar: 'يبحث عن', reg: 'n', build: 'look for + chose ou personne',
      ex: ["I'm looking for my keys.", 'Je cherche mes clés.', 'أبحث عن مفاتيحي.'], also: 'I am looking for my keys.',
      ok2: [["I'm searching for my keys.", 'Correct, mais plus appuyé : on fouille partout. Au quotidien, on dit plutôt look for.'], ['I am searching for my keys.', 'Correct, mais plus appuyé. Au quotidien, on dit plutôt look for.']],
      ko: [["I'm searching my keys.", 'u', 'search + objet = fouiller cet objet. Pour chercher quelque chose : look for my keys.'], ['I search my keys.', 'u', 'search + objet = fouiller cet objet. Plus naturel : I’m looking for my keys.'], ["I'm looking my keys.", 'g', 'Il manque for : look for + ce qu’on cherche.']],
      col: [['look for a job', 'chercher un travail'], ['What are you looking for?', 'Tu cherches quoi ?']] }] },
  { id: 'search', w: 'search', type: 'mot', cats: ['it'], ipa: ['sɜːrtʃ', 'sɜːtʃ'], senses: [
    { id: 'search', fr: 'faire une recherche dans, fouiller', ar: 'يبحث في', reg: 'n', build: 'search + l’endroit · search for + ce qu’on cherche',
      ex: ['Search the database for this user.', 'Cherche cet utilisateur dans la base de données.', 'ابحث في قاعدة البيانات عن هذا المستخدم.'], also: 'Search for this user in the database.',
      col: [['search the logs', 'chercher dans les logs'], ['a search bar', 'une barre de recherche']] }] },
  { id: 'listen-to', w: 'listen to', type: 'pv', cats: ['quotidien', 'reunion'], ipa: null, senses: [
    { id: 'listen-to', fr: 'écouter', ar: 'يستمع إلى', reg: 'n', build: 'listen to + personne ou chose',
      ex: ['I listen to my colleague.', "J'écoute mon collègue.", 'أستمع إلى زميلي.'], also: "I'm listening to my colleague.|I am listening to my colleague.",
      ko: [['I listen my colleague.', 'g', 'Il manque to : on dit listen to someone, listen to music.'], ["I'm listening my colleague.", 'g', 'Il manque to : listen to someone.'], ['I hear my colleague.', 'm', 'hear = entendre (sans le vouloir). Écouter volontairement = listen to.']],
      col: [['listen to music', 'écouter de la musique'], ['Listen to me.', 'Écoute-moi.']] }] },
  { id: 'hear', w: 'hear', type: 'mot', cats: ['quotidien'], ipa: ['hɪr', 'hɪə'], senses: [
    { id: 'hear', fr: 'entendre', ar: 'يسمع', reg: 'n',
      ex: ['I heard a noise.', "J'ai entendu un bruit.", 'سمعتُ ضجيجًا.'], also: 'I heard a sound.',
      trap: 'hear = entendre, sans le vouloir. listen to = écouter, en faisant attention.', col: [["I can't hear you.", 'Je ne t’entends pas.']] }] },
  { id: 'take', w: 'take', type: 'mot', cats: ['quotidien', 'it', 'voyage'], ipa: ['teɪk', 'teɪk'], verb: 'take', senses: [
    { id: 'take.break', fr: 'faire (une pause)', ar: 'يأخذ استراحة', reg: 'n', build: 'take a break',
      ex: ["Let's take a break.", 'Faisons une pause.', 'لنأخذ استراحة.'], also: 'Let us take a break.',
      ok2: [["Let's have a break.", 'Correct aussi, surtout en anglais britannique.']], ko: [["Let's do a break.", 'u', 'En anglais on ne « fait » pas une pause : take a break.'], ["Let's make a break.", 'u', 'En anglais on ne « fait » pas une pause : take a break.']] },
    { id: 'take.screenshot', fr: 'faire (une capture d’écran, une photo)', ar: 'يأخذ لقطة شاشة', reg: 'n', build: 'take a screenshot · take a picture',
      ex: ['Can you take a screenshot?', 'Tu peux faire une capture d’écran ?', 'هل يمكنك أخذ لقطة شاشة؟'], also: 'Could you take a screenshot?|Can you take a screenshot, please?',
      ko: [['Can you do a screenshot?', 'u', 'On dit take a screenshot, comme take a picture.'], ['Can you make a screenshot?', 'u', 'On dit take a screenshot, comme take a picture.']] },
    { id: 'take.transport', fr: 'prendre (le train, le bus)', ar: 'يركب / يأخذ', reg: 'n', build: 'take the train · take a taxi',
      ex: ['I took the train yesterday.', "J'ai pris le train hier.", 'ركبتُ القطار أمس.'], also: 'Yesterday I took the train.|Yesterday, I took the train.',
      ko: [['I have taken the train yesterday.', 'g', 'Avec yesterday, le moment est terminé : past simple, I took.'], ['I taked the train yesterday.', 'g', 'take est irrégulier : take, took, taken.']] },
    { id: 'take.time', fr: 'prendre, durer (du temps)', ar: 'يستغرق', reg: 'n', build: 'it takes + durée',
      ex: ['It takes ten minutes.', 'Ça prend dix minutes.', 'يستغرق ذلك عشر دقائق.'], also: 'It takes 10 minutes.|That takes ten minutes.' }] },
  { id: 'run', w: 'run', type: 'mot', cats: ['it', 'quotidien'], ipa: ['rʌn', 'rʌn'], verb: 'run', senses: [
    { id: 'run.script', fr: 'lancer, exécuter (un script, un test)', ar: 'يشغّل / ينفّذ', reg: 'p', build: 'run a script · run the tests',
      ex: ['Run the script again.', 'Relance le script.', 'شغّل السكربت مرة أخرى.'], also: 'Run the script one more time.|Run the script once more.',
      ok2: [['Launch the script again.', 'Compris, mais pour un script ou un test, le mot habituel est run.'], ['Execute the script again.', 'Correct, plus formel. À l’oral on dit run.']] },
    { id: 'run.sport', fr: 'courir', ar: 'يركض', reg: 'n',
      ex: ['I run every morning.', 'Je cours tous les matins.', 'أركض كل صباح.'], also: 'I go running every morning.|Every morning, I run.',
      ko: [['I am running every morning.', 'g', 'Habitude (every morning) : présent simple, I run.']] },
    { id: 'run.work', fr: 'tourner, être en cours (programme)', ar: 'يعمل / قيد التشغيل', reg: 'p',
      ex: ['The tests are running.', 'Les tests sont en cours.', 'الاختبارات قيد التشغيل.'], also: 'The tests are still running.' }] },
  { id: 'work-on', w: 'work on', type: 'pv', cats: ['it', 'reunion'], ipa: null, senses: [
    { id: 'work-on', fr: 'travailler sur ; « je suis dessus »', ar: 'يعمل على', reg: 'n', build: 'work on + sujet',
      ex: ["I'm working on it.", 'Je suis dessus.', 'أنا أعمل على ذلك.'], also: 'I am working on it.|I’m on it.',
      ko: [['I am on it working.', 'g', 'Ordre des mots : I’m working on it.'], ['I work on it.', 'u', 'En ce moment même : présent continu, I’m working on it.']] }] },
  { id: 'keep-posted', w: 'keep someone posted', type: 'expr', cats: ['reunion', 'it'], ipa: null, senses: [
    { id: 'keep-posted', fr: 'tenir au courant', ar: 'يُبقي على اطلاع', reg: 'p',
      ex: ["I'll keep you posted.", 'Je te tiens au courant.', 'سأبقيك على اطلاع.'], also: "I will keep you posted.|I'll keep you updated.|I will keep you updated.|I'll let you know.|I will let you know.",
      ko: [['I keep you posted.', 'u', 'C’est une promesse pour la suite : I’ll keep you posted.']] }] },
  { id: 'take-a-look', w: 'take a look', type: 'expr', cats: ['it', 'reunion', 'quotidien'], ipa: null, verb: 'take', senses: [
    { id: 'take-a-look', fr: 'jeter un œil, regarder', ar: 'يلقي نظرة', reg: 'n', build: 'take a look (at + chose)',
      ex: ["I'll take a look.", 'Je vais regarder ça.', 'سألقي نظرة.'], also: "I will take a look.|I'll have a look.|I'll take a look at it.|I will take a look at it.|I'm going to take a look." }] },
  { id: 'look-into', w: 'look into', type: 'pv', cats: ['it', 'reunion'], ipa: null, senses: [
    { id: 'look-into', fr: 'se pencher sur, creuser (un problème)', ar: 'يتحقق من / يبحث في', reg: 'p', build: 'look into + problème',
      ex: ["I'll look into the issue.", 'Je vais creuser le problème.', 'سأتحقق من المشكلة.'], also: "I will look into the issue.|I'll look into the problem.|I will look into the problem.|I'll look into it.|I'm going to look into the issue.",
      trap: 'take a look = jeter un œil rapidement ; look into = chercher vraiment la cause.' }] },
  { id: 'issue', w: 'issue', type: 'mot', cats: ['it', 'reunion'], ipa: ['ˈɪʃuː', 'ˈɪʃuː'], senses: [
    { id: 'issue', fr: 'problème, souci', ar: 'مشكلة', reg: 'p',
      ex: ['There is an issue with the API.', 'Il y a un problème avec l’API.', 'هناك مشكلة في الـ API.'], also: "There's an issue with the API.|There is a problem with the API.|There's a problem with the API.",
      ko: [['There are an issue with the API.', 'g', 'Un seul problème : there is.'], ['It has an issue with the API.', 'g', '« Il y a » se dit there is / there are, pas it has.']],
      col: [['a known issue', 'un problème connu'], ['to raise an issue', 'signaler un problème']] }] },
  { id: 'fix', w: 'fix', type: 'mot', cats: ['it'], ipa: ['fɪks', 'fɪks'], senses: [
    { id: 'fix', fr: 'corriger, réparer', ar: 'يصلح', reg: 'n',
      ex: ['I fixed a bug yesterday.', "J'ai corrigé un bug hier.", 'أصلحتُ خطأً برمجيًا أمس.'], also: 'Yesterday I fixed a bug.|Yesterday, I fixed a bug.',
      ok2: [['I corrected a bug yesterday.', 'Compris, mais pour un bug le mot habituel est fix.']],
      ko: [['I have fixed a bug yesterday.', 'g', 'Avec yesterday, le moment est terminé : past simple, I fixed.'], ['I fix a bug yesterday.', 'g', 'Action passée et terminée : I fixed.']],
      col: [['a quick fix', 'une correction rapide'], ['The bug is fixed.', 'Le bug est corrigé.']] }] },
  { id: 'reproduce', w: 'reproduce', type: 'mot', cats: ['it'], ipa: ['ˌriːprəˈduːs', 'ˌriːprəˈdjuːs'], senses: [
    { id: 'reproduce', fr: 'reproduire (un bug)', ar: 'يعيد إنتاج (الخطأ)', reg: 'p',
      ex: ["I can't reproduce the bug.", "Je n'arrive pas à reproduire le bug.", 'لا أستطيع إعادة إنتاج الخطأ.'], also: "I cannot reproduce the bug.|I can't reproduce the issue.|I cannot reproduce the issue.|I'm not able to reproduce the bug.|I am not able to reproduce the bug.",
      ko: [["I don't arrive to reproduce the bug.", 'u', '« Je n’arrive pas à » se dit I can’t, pas I don’t arrive to.'], ["I can't to reproduce the bug.", 'g', 'Après can, pas de to : I can’t reproduce.']] }] },
  { id: 'deploy', w: 'deploy', type: 'mot', cats: ['it'], ipa: ['dɪˈplɔɪ', 'dɪˈplɔɪ'], senses: [
    { id: 'deploy', fr: 'déployer, mettre en ligne', ar: 'ينشر (تحديثًا)', reg: 'p',
      ex: ['We deploy on Thursdays.', 'Nous déployons le jeudi.', 'ننشر التحديثات كل يوم خميس.'], also: 'We deploy on Thursday.|We deploy every Thursday.',
      ko: [['We deploy the Thursday.', 'g', 'Devant un jour : on, sans article. On Thursdays = tous les jeudis.'], ['We deploy in Thursday.', 'g', 'Devant un jour : on Thursday.']] }] },
  { id: 'deadline', w: 'deadline', type: 'mot', cats: ['reunion', 'it'], ipa: ['ˈdedlaɪn', 'ˈdedlaɪn'], senses: [
    { id: 'deadline', fr: 'date limite, échéance', ar: 'الموعد النهائي', reg: 'p',
      ex: ['The deadline is Friday.', 'La date limite est vendredi.', 'الموعد النهائي هو يوم الجمعة.'], also: 'The deadline is on Friday.',
      col: [['meet the deadline', 'tenir le délai'], ['miss the deadline', 'dépasser le délai']] }] },
  { id: 'meeting', w: 'meeting', type: 'mot', cats: ['reunion'], ipa: ['ˈmiːtɪŋ', 'ˈmiːtɪŋ'], senses: [
    { id: 'meeting', fr: 'réunion', ar: 'اجتماع', reg: 'n',
      ex: ['I have a meeting at ten.', "J'ai une réunion à dix heures.", 'لديّ اجتماع في الساعة العاشرة.'], also: "I have a meeting at 10.|I've got a meeting at ten.|I have a meeting at ten o'clock.|I have a meeting at 10 o'clock.",
      ko: [['I have a meeting in ten.', 'm', 'in ten = dans dix minutes. À dix heures = at ten.'], ['I have a reunion at ten.', 'm', 'reunion = retrouvailles. Une réunion de travail = a meeting.']],
      col: [['a meeting with the client', 'une réunion avec le client'], ['a daily meeting', 'un point quotidien']] }] },
  { id: 'attend', w: 'attend', type: 'mot', cats: ['reunion'], ipa: ['əˈtend', 'əˈtend'], senses: [
    { id: 'attend', fr: 'assister à, participer à', ar: 'يحضر', reg: 'p', build: 'attend + événement (sans préposition)',
      ex: ["I can't attend the meeting.", 'Je ne peux pas assister à la réunion.', 'لا أستطيع حضور الاجتماع.'], also: "I cannot attend the meeting.|I can't come to the meeting.|I cannot come to the meeting.",
      ko: [["I can't assist the meeting.", 'm', 'assist = aider. Assister à une réunion = attend a meeting.'], ["I can't attend to the meeting.", 'g', 'Pas de to : attend the meeting.'], ["I can't assist to the meeting.", 'm', 'assist = aider. Assister à = attend, sans préposition.']],
      fa: 'attendre', trap: 'Faux ami : attend ne veut pas dire « attendre ». Attendre = wait for.' }] },
  { id: 'wait-for', w: 'wait for', type: 'pv', cats: ['quotidien', 'reunion'], ipa: null, senses: [
    { id: 'wait-for', fr: 'attendre', ar: 'ينتظر', reg: 'n', build: 'wait for + personne ou chose',
      ex: ["I'm waiting for your answer.", "J'attends ta réponse.", 'أنتظر جوابك.'], also: "I am waiting for your answer.|I'm waiting for your reply.|I am waiting for your reply.|I'm waiting for your response.",
      ko: [["I'm waiting your answer.", 'g', 'Il manque for : wait for something.'], ['I wait your answer.', 'g', 'Il manque for, et l’action est en cours : I’m waiting for your answer.'], ['I attend your answer.', 'm', 'attend = assister à. Attendre = wait for.']] }] },
  { id: 'schedule', w: 'schedule', type: 'mot', cats: ['reunion'], ipa: ['ˈskedʒuːl', 'ˈʃedjuːl'], senses: [
    { id: 'schedule', fr: 'planifier ; le planning', ar: 'يحدد موعدًا / جدول', reg: 'p',
      ex: ["Let's schedule a call.", 'Planifions un appel.', 'لنحدد موعدًا لمكالمة.'], also: "Let's set up a call.|Let's plan a call.|Let us schedule a call.",
      col: [['on schedule', 'dans les temps'], ['behind schedule', 'en retard sur le planning']] }] },
  { id: 'available', w: 'available', type: 'mot', cats: ['reunion', 'quotidien'], ipa: ['əˈveɪləbl', 'əˈveɪləbl'], senses: [
    { id: 'available', fr: 'disponible', ar: 'متاح / متفرغ', reg: 'n',
      ex: ['Are you available tomorrow?', 'Tu es disponible demain ?', 'هل أنت متفرغ غدًا؟'], also: 'Are you free tomorrow?',
      ko: [['You are available tomorrow?', 'u', 'À l’écrit, la question se construit en inversant : Are you available…?'], ['Do you are available tomorrow?', 'g', 'Avec be, pas de do : Are you available…?']] }] },
  { id: 'catch', w: 'catch', type: 'mot', cats: ['reunion', 'quotidien'], ipa: ['kætʃ', 'kætʃ'], senses: [
    { id: 'catch.hear', fr: 'saisir, bien entendre (ce qu’on vient de dire)', ar: 'يلتقط / يسمع جيدًا', reg: 'n',
      ex: ["Sorry, I didn't quite catch that.", "Désolé, je n'ai pas bien entendu.", 'عذرًا، لم أسمع ذلك جيدًا.'], also: "Sorry, I didn't catch that.|Sorry, I did not catch that.|Sorry, I didn't hear that.|Sorry, I didn't quite hear that.|Sorry, I did not quite catch that.",
      ko: [["Sorry, I didn't caught that.", 'g', 'Après did, base verbale : didn’t catch.'], ["Sorry, I don't have heard.", 'g', 'On dit I didn’t catch that, ou I didn’t hear that.']],
      col: [['Could you repeat that?', 'Tu peux répéter ?'], ['Sorry, what were you saying?', 'Pardon, tu disais ?']] }] },
  { id: 'feedback', w: 'feedback', type: 'mot', cats: ['reunion', 'it'], ipa: ['ˈfiːdbæk', 'ˈfiːdbæk'], senses: [
    { id: 'feedback', fr: 'retour, avis', ar: 'ملاحظات / رأي', reg: 'p', build: 'indénombrable : some feedback, pas a feedback',
      ex: ['Thanks for your feedback.', 'Merci pour ton retour.', 'شكرًا على ملاحظاتك.'], also: 'Thank you for your feedback.',
      ko: [['Thanks for your feedbacks.', 'g', 'feedback ne se met pas au pluriel.'], ['Thanks for your return.', 'm', 'return = retour (voyage, renvoi). Un avis = feedback.']] }] },
  { id: 'update', w: 'update', type: 'mot', cats: ['it', 'reunion'], ipa: ['ʌpˈdeɪt', 'ʌpˈdeɪt'], senses: [
    { id: 'update', fr: 'une nouvelle, du nouveau ; mettre à jour', ar: 'تحديث / مستجدات', reg: 'p',
      ex: ['Any updates on the ticket?', 'Du nouveau sur le ticket ?', 'هل من جديد بخصوص التذكرة؟'], also: 'Any update on the ticket?|Is there any update on the ticket?|Are there any updates on the ticket?|Any news on the ticket?',
      col: [['a status update', 'un point d’avancement'], ['update the app', 'mettre à jour l’appli']] }] },
  { id: 'book', w: 'book', type: 'mot', cats: ['voyage'], ipa: ['bʊk', 'bʊk'], senses: [
    { id: 'book.reserve', fr: 'réserver', ar: 'يحجز', reg: 'n', build: 'book a table · book a room · book a flight',
      ex: ["I'd like to book a table for two.", 'Je voudrais réserver une table pour deux.', 'أودّ حجز طاولة لشخصين.'], also: "I would like to book a table for two.|I'd like to reserve a table for two.|I would like to reserve a table for two.",
      ok2: [['I want to book a table for two.', 'Correct, mais I’d like est plus poli avec un inconnu.']] }] },
  { id: 'order', w: 'order', type: 'mot', cats: ['voyage'], ipa: ['ˈɔːrdər', 'ˈɔːdə'], senses: [
    { id: 'order', fr: 'commander', ar: 'يطلب', reg: 'n',
      ex: ['Are you ready to order?', 'Vous êtes prêts à commander ?', 'هل أنتم مستعدون للطلب؟'], also: 'Are you ready to order now?',
      ko: [['Are you ready to command?', 'm', 'command = donner un ordre. Au restaurant : order.'], ['Are you ready for order?', 'g', 'ready to + verbe : ready to order.']] }] },
  { id: 'bill', w: 'bill', type: 'mot', cats: ['voyage'], ipa: ['bɪl', 'bɪl'], senses: [
    { id: 'bill', fr: 'l’addition (au restaurant)', ar: 'الفاتورة / الحساب', reg: 'n', build: 'the bill (UK) · the check (US)',
      ex: ['Could we have the bill, please?', 'On peut avoir l’addition, s’il vous plaît ?', 'هل يمكننا الحصول على الحساب من فضلك؟'],
      also: 'Can we have the bill, please?|Could we have the check, please?|Can we have the check, please?|Could I have the bill, please?|Can I have the bill, please?|Could I have the check, please?|Can I have the check, please?|The bill, please.|The check, please.',
      ko: [['Could we have the addition, please?', 'm', 'addition = le calcul. Au restaurant : the bill (UK), the check (US).']] }] },
  { id: 'platform', w: 'platform', type: 'mot', cats: ['voyage'], ipa: ['ˈplætfɔːrm', 'ˈplætfɔːm'], senses: [
    { id: 'platform', fr: 'quai (de gare)', ar: 'رصيف', reg: 'n',
      ex: ['Which platform does the train leave from?', 'De quel quai part le train ?', 'من أي رصيف يغادر القطار؟'], also: 'What platform does the train leave from?|Which platform is the train leaving from?|From which platform does the train leave?',
      ko: [['Which platform the train leaves from?', 'g', 'Question au présent : il faut does, et le verbe reste à la base : does the train leave.']] }] },
  { id: 'ticket', w: 'ticket', type: 'mot', cats: ['voyage', 'it'], ipa: ['ˈtɪkɪt', 'ˈtɪkɪt'], senses: [
    { id: 'ticket.travel', fr: 'billet (train, avion)', ar: 'تذكرة', reg: 'n', build: 'a single ticket (aller simple) · a return ticket (aller-retour, UK) · a round-trip ticket (US)',
      ex: ['A return ticket to London, please.', 'Un aller-retour pour Londres, s’il vous plaît.', 'تذكرة ذهاب وعودة إلى لندن من فضلك.'], also: 'A round-trip ticket to London, please.|One return ticket to London, please.|A return to London, please.|One round-trip ticket to London, please.',
      ko: [['A go and return ticket to London, please.', 'u', 'Aller-retour = a return ticket (UK), a round-trip ticket (US).']] }] },
  { id: 'appointment', w: 'appointment', type: 'mot', cats: ['admin', 'quotidien'], ipa: ['əˈpɔɪntmənt', 'əˈpɔɪntmənt'], senses: [
    { id: 'appointment', fr: 'rendez-vous (médecin, administration, travail)', ar: 'موعد', reg: 'n', build: 'have an appointment · make an appointment',
      ex: ['I have an appointment at nine.', "J'ai rendez-vous à neuf heures.", 'لديّ موعد في الساعة التاسعة.'], also: "I have an appointment at 9.|I've got an appointment at nine.|I have an appointment at nine o'clock.|I have an appointment at 9 o'clock.",
      ko: [['I have a rendezvous at nine.', 'u', 'rendezvous est rare et littéraire. Chez le médecin ou à la mairie : an appointment.'], ['I have a date at nine.', 'm', 'a date = un rendez-vous amoureux.']] }] },
  { id: 'fill-in', w: 'fill in', type: 'pv', cats: ['admin'], ipa: null, senses: [
    { id: 'fill-in', fr: 'remplir (un formulaire)', ar: 'يملأ (استمارة)', reg: 'n', build: 'fill in a form (UK) · fill out a form (US)',
      ex: ['Please fill in this form.', 'Veuillez remplir ce formulaire.', 'من فضلك املأ هذه الاستمارة.'], also: 'Please fill out this form.|Fill in this form, please.|Fill out this form, please.|Please complete this form.',
      ko: [['Please fill this formula.', 'm', 'formula = formule. Un formulaire = a form.']] }] },
  { id: 'hang-out', w: 'hang out', type: 'pv', cats: ['amis'], ipa: null, senses: [
    { id: 'hang-out', fr: 'se voir, passer du temps ensemble', ar: 'يقضي الوقت مع الأصدقاء', reg: 'f',
      ex: ['Do you want to hang out tonight?', 'Tu veux qu’on se voie ce soir ?', 'هل تريد أن نقضي الوقت معًا الليلة؟'], also: 'Want to hang out tonight?|Do you wanna hang out tonight?|Would you like to hang out tonight?',
      trap: 'Familier : entre amis, pas avec un client ou un responsable.' }] },
  { id: 'busy', w: 'busy', type: 'mot', cats: ['quotidien', 'reunion'], ipa: ['ˈbɪzi', 'ˈbɪzi'], senses: [
    { id: 'busy', fr: 'occupé', ar: 'مشغول', reg: 'n',
      ex: ["Sorry, I'm busy right now.", 'Désolé, je suis occupé là.', 'عذرًا، أنا مشغول الآن.'], also: "Sorry, I am busy right now.|Sorry, I'm busy at the moment.|Sorry, I'm busy now.|Sorry, I am busy now.|Sorry, I am busy at the moment.",
      ko: [["Sorry, I'm occupied right now.", 'u', 'occupied se dit d’un lieu (toilettes, siège). Pour une personne : busy.']] }] },
  { id: 'library', w: 'library', type: 'mot', cats: ['it', 'quotidien'], ipa: ['ˈlaɪbreri', 'ˈlaɪbrəri'], senses: [
    { id: 'library', fr: 'bibliothèque (lieu, ou bibliothèque de code)', ar: 'مكتبة', reg: 'n',
      ex: ['We use an open-source library.', 'Nous utilisons une bibliothèque open source.', 'نستخدم مكتبة مفتوحة المصدر.'], also: "We use an open source library.|We are using an open-source library.|We're using an open-source library.|We're using an open source library.",
      fa: 'librairie', trap: 'Faux ami : library = bibliothèque. Une librairie = a bookshop (UK), a bookstore (US).' }] },
  { id: 'depend-on', w: 'depend on', type: 'pv', cats: ['quotidien', 'reunion'], ipa: null, senses: [
    { id: 'depend-on', fr: 'dépendre de', ar: 'يعتمد على', reg: 'n', build: 'depend on + chose ou personne',
      ex: ['It depends on the client.', 'Ça dépend du client.', 'يعتمد ذلك على العميل.'], also: 'That depends on the client.',
      ko: [['It depends of the client.', 'g', 'depend se construit avec on, jamais of.'], ['It depend on the client.', 'g', 'Avec it, le verbe prend -s : it depends.']] }] },
  { id: 'agree-with', w: 'agree with', type: 'pv', cats: ['reunion', 'quotidien'], ipa: null, senses: [
    { id: 'agree-with', fr: 'être d’accord avec', ar: 'يتفق مع', reg: 'n', build: 'agree with + personne · agree on + sujet',
      ex: ['I agree with you.', 'Je suis d’accord avec toi.', 'أتفق معك.'], also: 'I agree.',
      ko: [['I am agree with you.', 'g', 'agree est un verbe : I agree, sans am.'], ["I'm agree with you.", 'g', 'agree est un verbe : I agree, sans am.']] }] }
];

// Contrôle de forme : une entrée mal formée n'est jamais publiée (tests/content-v3.test.js).
function validate(e) {
  const errs = [], str = x => typeof x === 'string' && x.trim().length > 0;
  if (!e || !str(e.id) || !/^[a-z-]+$/.test(e.id)) errs.push('id');
  if (!e || !str(e.w)) errs.push('w');
  if (!e || !TYPES[e.type]) errs.push('type');
  if (!e || !Array.isArray(e.cats) || !e.cats.length || e.cats.some(c => !CATS[c])) errs.push('cats');
  if (e && e.ipa !== null && !(Array.isArray(e.ipa) && e.ipa.length === 2 && e.ipa.every(str))) errs.push('ipa');
  if (!e || !Array.isArray(e.senses) || !e.senses.length) return errs.concat('senses');
  for (const s of e.senses) {
    const k = (s && s.id) || '?';
    if (!s || !str(s.id) || !s.id.startsWith(e.id)) errs.push(k + ':id');
    if (!s || !str(s.fr) || !str(s.ar) || !/[؀-ۿ]/.test(s.ar)) errs.push(k + ':sens');
    if (!s || !REG[s.reg]) errs.push(k + ':reg');
    if (!s || !Array.isArray(s.ex) || s.ex.length !== 3 || !s.ex.every(str) || !/[؀-ۿ]/.test(s.ex[2]) || /[؀-ۿ]/.test(s.ex[0])) errs.push(k + ':ex');
    for (const o of (s && s.ok2) || []) if (!Array.isArray(o) || o.length !== 2 || !o.every(str)) errs.push(k + ':ok2');
    for (const o of (s && s.ko) || []) if (!Array.isArray(o) || o.length !== 3 || !o.every(str) || !KO[o[1]]) errs.push(k + ':ko');
    for (const o of (s && s.col) || []) if (!Array.isArray(o) || o.length !== 2 || !o.every(str)) errs.push(k + ':col');
  }
  return errs;
}
const SENSES = [];
for (const e of ENTRIES) for (const s of e.senses) SENSES.push(Object.assign({ entry: e }, s));
const sense = id => SENSES.find(s => s.id === id) || null;
const entry = id => ENTRIES.find(e => e.id === id) || null;
// Recherche : anglais, français ou arabe, sans tenir compte des accents ni des majuscules.
const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").trim();
function search(q, cat) {
  q = fold(q);
  return ENTRIES.filter(e => (!cat || cat === 'all' || e.cats.includes(cat)) && (!q || fold(e.w).includes(q) || e.senses.some(s => fold(s.fr).includes(q) || s.ar.includes(q) || fold(s.ex[0]).includes(q) || fold(s.trap).includes(q) || (s.col || []).some(c => fold(c[0]).includes(q)))))
    .sort((a, b) => q ? (fold(b.w).startsWith(q) - fold(a.w).startsWith(q)) || a.w.localeCompare(b.w) : 0);
}

const Lexicon = { EDITORIAL, CATS, TYPES, REG, KO, ENTRIES, SENSES, validate, sense, entry, search, fold };
if (typeof module !== 'undefined' && module.exports) module.exports = Lexicon;
else root.Lexicon = Lexicon;
})(typeof self !== 'undefined' ? self : this);
