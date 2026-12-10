/* Comprendre les temps en contexte : comparaisons de deux temps dans une même situation, puis phrases à construire.
   Complète js/verbs.js (qui donne les formes) : ici, on explique QUAND choisir l'un ou l'autre.
   Comparaison : { id, title, sub, a:[nom, rôle fr, rôle ar], b:[…], shape, story:{en, fr, ar, marks}, contrast, warn, more, quiz, make }
     shape  dessin de la frise : during | habit | result | plan
     marks  [fragment anglais, 'a' ou 'b'] : fragments colorés dans la phrase modèle
     quiz   { s (phrase avec ___ ou consigne), fr, o (choix), a (indice juste), why }
     make   phrase à écrire : { id, fr, ar, en (réponses justes séparées par |), ok2, ko } (mêmes formats que js/lexicon.js)
   Contenu NON RELU par un enseignant (EDITORIAL). */
(function (root) {
'use strict';
const EDITORIAL = 'à relire';
const LIST = [
  { id: 'past-cont-simple', title: 'Action en cours ou événement ?', sub: 'Past continuous et past simple dans la même histoire', verbTenses: ['pastc', 'past', 'used'], shape: 'during',
    a: ['Past continuous', 'L’action déjà en cours à ce moment-là', 'الفعل الذي كان جاريًا في تلك اللحظة'], b: ['Past simple', 'L’événement qui arrive pendant l’action', 'الحدث الذي وقع أثناء ذلك'],
    story: { en: 'I was working on a bug when my colleague called me.', fr: 'Je travaillais sur un bug quand mon collègue m’a appelé.', ar: 'كنتُ أعمل على خطأ برمجي عندما اتصل بي زميلي.', marks: [['was working', 'a'], ['called', 'b']] },
    contrast: [{ en: 'I used to work on that project.', fr: 'Avant, je travaillais sur ce projet.', ar: 'كنتُ أعمل على ذلك المشروع سابقًا.', why: 'used to : une habitude ou une situation d’autrefois, qui n’est plus vraie. Ce n’est pas une action en cours à un moment précis.' }],
    warn: ['L’imparfait français ne se traduit pas toujours par was + -ing. Pour un état ou une pensée, l’anglais garde le past simple : « Je soupçonnais qu’il y avait un bug » = I suspected there was a bug.', 'الماضي المستمر بالفرنسية لا يُترجم دائمًا بـ {was + -ing}. مع الحالة أو التفكير نستعمل الماضي البسيط: {I suspected there was a bug}.'],
    more: [['I was eating when my phone rang.', 'Je mangeais quand mon téléphone a sonné.', 'ab'], ['It was cold and I was waiting outside.', 'Il faisait froid et j’attendais dehors.', 'a'], ['I fixed a bug yesterday.', 'J’ai corrigé un bug hier.', 'b'], ['I suspected there was a bug.', 'Je soupçonnais qu’il y avait un bug.', 'b']],
    quiz: [
      { s: 'I ___ the logs when I found the error.', fr: 'Je vérifiais les logs quand j’ai trouvé l’erreur.', o: ['was checking', 'checked', 'used to check'], a: 0, why: 'La vérification était en cours quand l’erreur est apparue : was checking.' },
      { s: 'Yesterday I ___ the bug in ten minutes.', fr: 'Hier, j’ai corrigé le bug en dix minutes.', o: ['was fixing', 'fixed', 'used to fix'], a: 1, why: 'Une action terminée, à un moment précis : past simple, fixed.' },
      { s: 'I ___ at Renault. Now I work in a bank.', fr: 'Avant, je travaillais chez Renault. Maintenant je travaille dans une banque.', o: ['was working', 'used to work', 'am working'], a: 1, why: 'Une situation passée qui n’est plus vraie : used to work. I was working décrirait une action en cours à un moment précis.' },
      { s: 'It ___ cold and I was waiting outside.', fr: 'Il faisait froid et j’attendais dehors.', o: ['was being', 'was', 'used to be'], a: 1, why: 'Un état (faire froid) se dit au past simple de be : it was cold.' }],
    make: [
      { id: 'pcs.called', fr: 'Je travaillais quand il m’a appelé.', ar: 'كنتُ أعمل عندما اتصل بي.', en: 'I was working when he called me.|I was working when he called.|When he called me, I was working.',
        ko: [['I worked when he called me.', 'm', 'I worked = le travail est vu comme terminé. Ici il était en cours : I was working.'], ['I was working when he was calling me.', 'g', 'L’appel est l’événement qui arrive : past simple, he called.'], ['I used to work when he called me.', 'm', 'used to = une ancienne habitude. Ici, c’est une action en cours à un moment précis : I was working.']] },
      { id: 'pcs.rang', fr: 'Quand mon téléphone a sonné, je mangeais.', ar: 'عندما رنّ هاتفي، كنتُ آكل.', en: 'I was eating when my phone rang.|When my phone rang, I was eating.',
        ko: [['I ate when my phone rang.', 'm', 'I ate when… = j’ai mangé après la sonnerie (deux actions à la suite). En cours au moment de la sonnerie : I was eating.'], ['I was eating when my phone ringed.', 'g', 'ring est irrégulier : ring, rang, rung.']] },
      { id: 'pcs.saying', fr: 'Pardon, tu disais ?', ar: 'عذرًا، ماذا كنتَ تقول؟', en: 'Sorry, what were you saying?|Sorry, you were saying?|What were you saying?|Sorry, what were you saying',
        ok2: [['Sorry, what did you say?', 'Correct aussi, mais le sens est un peu différent : what did you say? fait répéter une phrase ; what were you saying? invite à reprendre une explication interrompue.'], ['What did you say?', 'Correct, mais plus direct : cela fait répéter une phrase. Pour reprendre une explication interrompue : what were you saying?']],
        ko: [['Sorry, what you were saying?', 'g', 'Dans une question, were passe avant le sujet : what were you saying?'], ['Sorry, what was you saying?', 'g', 'Avec you : were, pas was.']] },
      { id: 'pcs.bus', fr: 'Avant, je prenais le bus tous les matins.', ar: 'كنتُ أركب الحافلة كل صباح سابقًا.', en: 'I used to take the bus every morning.|Before, I used to take the bus every morning.',
        ok2: [['I took the bus every morning.', 'Correct si le contexte montre déjà qu’on parle du passé. used to dit plus clairement que ce n’est plus le cas.'], ['Before, I took the bus every morning.', 'Correct. used to dit plus clairement que ce n’est plus le cas.']],
        ko: [['I was taking the bus every morning.', 'u', 'Pour une ancienne habitude, on dit used to take (ou took), pas was taking.'], ['I use to take the bus every morning.', 'g', 'À l’affirmatif, toujours used to, avec -d.']] }] },
  { id: 'present-simple-cont', title: 'D’habitude ou en ce moment ?', sub: 'Present simple et present continuous', verbTenses: ['ps', 'pc'], shape: 'habit',
    a: ['Present simple', 'Ce qui est vrai d’habitude', 'ما هو صحيح في العادة'], b: ['Present continuous', 'Ce qui se passe maintenant, ou en ce moment', 'ما يحدث الآن أو في هذه الفترة'],
    story: { en: "I usually work from home, but today I'm working at the office.", fr: 'D’habitude je travaille de chez moi, mais aujourd’hui je travaille au bureau.', ar: 'أعمل عادةً من المنزل، لكنني اليوم أعمل في المكتب.', marks: [['work', 'a'], ["'m working", 'b']] },
    contrast: [{ en: 'What do you do? — What are you doing?', fr: 'Tu fais quoi dans la vie ? — Tu fais quoi, là ?', ar: 'ما هي مهنتك؟ — ماذا تفعل الآن؟', why: 'La même question française a deux sens. What do you do? demande le métier ; What are you doing? demande l’activité du moment.' }],
    warn: ['Le présent français sert pour les deux. En anglais, il faut choisir : habitude = present simple, action en cours = be + -ing.', 'المضارع بالفرنسية يصلح للحالتين. في الإنجليزية نختار: العادة = {present simple}، والفعل الجاري = {be + -ing}.'],
    more: [['She works on Saturdays.', 'Elle travaille le samedi.', 'a'], ["She's working on the payment page this week.", 'Elle travaille sur la page de paiement cette semaine.', 'b'], ['The tests run every night.', 'Les tests tournent chaque nuit.', 'a'], ['The tests are running.', 'Les tests sont en train de tourner.', 'b']],
    quiz: [
      { s: 'Sorry, I can’t talk. I ___ a client.', fr: 'Désolé, je ne peux pas parler. J’appelle un client.', o: ['call', 'am calling', 'called'], a: 1, why: 'L’action se passe maintenant : I am calling.' },
      { s: 'We ___ every Thursday.', fr: 'Nous déployons tous les jeudis.', o: ['deploy', 'are deploying', 'deploying'], a: 0, why: 'Une habitude (every Thursday) : present simple, we deploy.' },
      { s: 'He usually ___ the bus, but today he is driving.', fr: 'D’habitude il prend le bus, mais aujourd’hui il conduit.', o: ['is taking', 'take', 'takes'], a: 2, why: 'Habitude avec he : present simple et -s, takes.' }],
    make: [
      { id: 'psc.bug', fr: 'Je travaille sur un bug en ce moment.', ar: 'أعمل على خطأ برمجي في هذه اللحظة.', en: "I'm working on a bug at the moment.|I am working on a bug at the moment.|I'm working on a bug right now.|I am working on a bug right now.|I'm currently working on a bug.|I am currently working on a bug.|I'm working on a bug now.|At the moment, I'm working on a bug.",
        ko: [['I work on a bug at the moment.', 'g', 'En ce moment = action en cours : I’m working.'], ["I'm actually working on a bug.", 'm', 'actually = en fait. En ce moment = at the moment, currently.']] },
      { id: 'psc.sat', fr: 'Il travaille le samedi.', ar: 'يعمل يوم السبت.', en: 'He works on Saturdays.|He works on Saturday.|He works every Saturday.',
        ko: [['He work on Saturdays.', 'g', 'Avec he, le verbe prend -s : he works.'], ['He is working on Saturdays.', 'u', 'Une habitude se dit au present simple : he works on Saturdays.'], ['He works the Saturday.', 'g', 'Devant un jour : on, sans article.']] },
      { id: 'psc.doing', fr: 'Tu fais quoi, là ?', ar: 'ماذا تفعل الآن؟', en: 'What are you doing?|What are you doing right now?|What are you doing now?',
        ko: [['What do you do?', 'm', 'What do you do? demande le métier. Pour l’activité du moment : What are you doing?'], ['What you are doing?', 'g', 'Dans une question, are passe avant le sujet : What are you doing?'], ['What are you do?', 'g', 'be + verbe en -ing : What are you doing?']] }] },
  { id: 'past-perfect-present', title: 'C’est fait, ou c’était quand ?', sub: 'Present perfect et past simple', verbTenses: ['perf', 'past'], shape: 'result',
    a: ['Present perfect', 'Le résultat compte maintenant, sans date', 'النتيجة مهمة الآن، دون تحديد وقت'], b: ['Past simple', 'Un moment précis et terminé', 'وقت محدد وانتهى'],
    story: { en: "I've finished the report. I finished it last night.", fr: 'J’ai terminé le rapport. Je l’ai terminé hier soir.', ar: 'لقد أنهيتُ التقرير. أنهيتُه البارحة مساءً.', marks: [["'ve finished", 'a'], ['finished', 'b']] },
    contrast: [{ en: 'Have you ever been to London? — Yes, I went there in 2019.', fr: 'Tu es déjà allé à Londres ? — Oui, j’y suis allé en 2019.', ar: 'هل سبق أن زرتَ لندن؟ — نعم، ذهبتُ إليها سنة 2019.', why: 'La question porte sur l’expérience, sans date : present perfect. La réponse donne une date : past simple.' }],
    warn: ['Le passé composé français sert pour les deux. Dès qu’il y a un moment terminé (yesterday, last week, in 2019, two days ago), l’anglais prend le past simple.', 'الماضي المركب بالفرنسية يصلح للحالتين. إذا وُجد وقت منتهٍ مثل {yesterday} أو {last week} نستعمل {past simple}.'],
    more: [["I've lost my keys.", 'J’ai perdu mes clés (je ne les ai toujours pas).', 'a'], ['I lost my keys yesterday.', 'J’ai perdu mes clés hier.', 'b'], ["We've already deployed the fix.", 'Nous avons déjà déployé le correctif.', 'a'], ['We deployed it on Monday.', 'Nous l’avons déployé lundi.', 'b']],
    quiz: [
      { s: 'I ___ the client two days ago.', fr: 'J’ai appelé le client il y a deux jours.', o: ['have called', 'called', 'call'], a: 1, why: 'two days ago = moment terminé : past simple, called.' },
      { s: '___ you ever used this tool?', fr: 'Tu as déjà utilisé cet outil ?', o: ['Have', 'Did', 'Do'], a: 0, why: 'Une expérience, sans date : present perfect, Have you ever used…?' },
      { s: 'She ___ the email. You can read it now.', fr: 'Elle a envoyé l’e-mail. Tu peux le lire maintenant.', o: ['sends', 'has sent', 'was sending'], a: 1, why: 'Le résultat compte maintenant (tu peux le lire) : has sent.' }],
    make: [
      { id: 'ppp.already', fr: 'J’ai déjà testé cette version.', ar: 'لقد اختبرتُ هذه النسخة من قبل.', en: "I have already tested this version.|I've already tested this version.|I already tested this version.|I've tested this version already.|I have tested this version already.",
        ko: [['I have already test this version.', 'g', 'Après have : participe passé, tested.'], ['I am already tested this version.', 'g', 'Le present perfect se forme avec have, pas be : I have tested.']] },
      { id: 'ppp.yesterday', fr: 'Je l’ai testée hier.', ar: 'اختبرتُها أمس.', en: 'I tested it yesterday.|Yesterday I tested it.|Yesterday, I tested it.',
        ko: [['I have tested it yesterday.', 'g', 'Avec yesterday, le moment est terminé : past simple, I tested.'], ["I've tested it yesterday.", 'g', 'Avec yesterday, le moment est terminé : past simple, I tested.'], ['I test it yesterday.', 'g', 'Action passée : I tested.']] },
      { id: 'ppp.ever', fr: 'Tu es déjà allé à Londres ?', ar: 'هل سبق أن زرتَ لندن؟', en: 'Have you ever been to London?|Have you been to London?|Have you ever visited London?|Have you visited London?|Have you already been to London?',
        ok2: [['Did you ever go to London?', 'Possible, surtout en anglais américain. La forme la plus sûre : Have you ever been to London?']],
        ko: [['Did you ever went to London?', 'g', 'Après did, base verbale. Et pour une expérience : Have you ever been to London?'], ['Have you ever gone in London?', 'g', 'On dit been to London.'], ['Are you ever been to London?', 'g', 'Le present perfect se forme avec have : Have you ever been…?']] }] },
  { id: 'will-going-to', title: 'Déjà prévu, ou décidé à l’instant ?', sub: 'be going to et will', verbTenses: ['going', 'will'], shape: 'plan',
    a: ['be going to', 'Une intention déjà décidée', 'نية تمّ اتخاذها من قبل'], b: ['will', 'Une décision prise à l’instant, une promesse, une proposition', 'قرار في اللحظة، وعد أو عرض'],
    story: { en: "I'm going to deploy tonight. — OK, I'll help you.", fr: 'Je vais déployer ce soir. — D’accord, je t’aide.', ar: 'سأنشر التحديث الليلة. — حسنًا، سأساعدك.', marks: [["'m going to deploy", 'a'], ["'ll help", 'b']] },
    contrast: [{ en: "We're meeting the client on Monday.", fr: 'Nous voyons le client lundi.', ar: 'سنلتقي بالعميل يوم الاثنين.', why: 'Pour un rendez-vous déjà fixé, l’anglais utilise aussi le present continuous avec une date.' }],
    warn: ['Pour une promesse ou une proposition, le français emploie souvent le présent (« je t’appelle », « je t’aide »). En anglais, il faut will : I’ll call you, I’ll help you.', 'في الوعد أو العرض تستعمل الفرنسية المضارع غالبًا. في الإنجليزية نستعمل {will}: {I’ll call you}.'],
    more: [["I'll take a look.", 'Je vais regarder ça (je le décide maintenant).', 'b'], ["I'm going to look for a new job.", 'Je vais chercher un nouveau travail (c’est décidé).', 'a'], ["I'll keep you posted.", 'Je te tiens au courant.', 'b'], ["We're going to migrate the database next month.", 'Nous allons migrer la base le mois prochain.', 'a']],
    quiz: [
      { s: 'The phone is ringing. — I ___ it.', fr: 'Le téléphone sonne. — Je réponds.', o: ['am going to answer', 'will answer', 'answer'], a: 1, why: 'Décision prise à l’instant : I’ll answer it.' },
      { s: 'I ___ a new laptop. I’ve already chosen it.', fr: 'Je vais acheter un nouvel ordinateur. Je l’ai déjà choisi.', o: ['am going to buy', 'will buy', 'buy'], a: 0, why: 'L’intention est déjà décidée : I’m going to buy.' },
      { s: 'Don’t worry, I ___ you tomorrow.', fr: 'Ne t’inquiète pas, je t’appelle demain.', o: ['call', 'am calling', 'will call'], a: 2, why: 'Une promesse : I’ll call you.' }],
    make: [
      { id: 'wgt.call', fr: 'Je t’appelle dans cinq minutes.', ar: 'سأتصل بك بعد خمس دقائق.', en: "I'll call you in five minutes.|I will call you in five minutes.|I'll call you in 5 minutes.|I will call you in 5 minutes.|I'll call you back in five minutes.",
        ok2: [["I'm going to call you in five minutes.", 'Correct. Pour une promesse faite à l’instant, will est le plus naturel : I’ll call you.']],
        ko: [['I call you in five minutes.', 'g', 'Pour une promesse, pas de présent simple : I’ll call you.'], ["I'll call you after five minutes.", 'u', '« Dans cinq minutes » se dit in five minutes.']] },
      { id: 'wgt.migrate', fr: 'Nous allons migrer la base de données le mois prochain. (C’est prévu.)', ar: 'سننقل قاعدة البيانات الشهر القادم. (الأمر مُقرَّر.)', en: "We are going to migrate the database next month.|We're going to migrate the database next month.|We are migrating the database next month.|We're migrating the database next month.|Next month, we're going to migrate the database.|Next month we are going to migrate the database.",
        ok2: [['We will migrate the database next month.', 'Correct. going to montre mieux que c’est déjà décidé.'], ["We'll migrate the database next month.", 'Correct. going to montre mieux que c’est déjà décidé.']],
        ko: [['We go to migrate the database next month.', 'g', 'be going to : we are going to migrate.'], ['We are going to migrate the database the next month.', 'g', 'next month, sans article.']] },
      { id: 'wgt.help', fr: 'Attends, je t’aide.', ar: 'انتظر، سأساعدك.', en: "Wait, I'll help you.|Wait, I will help you.|Hold on, I'll help you.|Wait, let me help you.",
        ko: [['Wait, I help you.', 'g', 'Une proposition faite à l’instant : I’ll help you.'], ["Wait, I'm going to help you.", 'u', 'Pour une proposition spontanée, on dit I’ll help you.']] }] }
];
function validate(c) {
  const errs = [], str = x => typeof x === 'string' && x.trim().length > 0;
  if (!c || !str(c.id) || !str(c.title) || !str(c.sub)) return ['id/titre'];
  for (const k of ['a', 'b']) if (!Array.isArray(c[k]) || c[k].length !== 3 || !c[k].every(str)) errs.push(k);
  if (!['during', 'habit', 'result', 'plan'].includes(c.shape)) errs.push('shape');
  if (!c.story || !str(c.story.en) || !str(c.story.fr) || !/[؀-ۿ]/.test(c.story.ar || '') || !Array.isArray(c.story.marks) || c.story.marks.some(m => !c.story.en.includes(m[0]) || !['a', 'b'].includes(m[1]))) errs.push('story');
  for (const q of c.quiz || []) if (!str(q.s) || !str(q.fr) || !Array.isArray(q.o) || q.o.length < 2 || !(q.a >= 0 && q.a < q.o.length) || !str(q.why)) errs.push('quiz');
  for (const m of c.make || []) if (!str(m.id) || !str(m.fr) || !str(m.en) || !/[؀-ۿ]/.test(m.ar || '')) errs.push('make:' + m.id);
  if (!(c.quiz || []).length || !(c.make || []).length) errs.push('exercices');
  return errs;
}
const Tenses = { EDITORIAL, LIST, validate, get: id => LIST.find(c => c.id === id) || null };
if (typeof module !== 'undefined' && module.exports) module.exports = Tenses;
else root.Tenses = Tenses;
})(typeof self !== 'undefined' ? self : this);
