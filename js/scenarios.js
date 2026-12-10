/* Conversations guidées : une situation, un interlocuteur, cinq répliques à écrire soi-même (jamais un QCM).
   Scénario : { id, title, cat, level, ctx:[fr, ar], who, lex:[sens du lexique à réutiliser], turns }
   Tour : { en, fr, ar (ce que dit l'interlocuteur), task:[fr, ar] (ce que tu dois répondre), models (réponses possibles, séparées par |), ok2, ko }
   Sans Claude, la réponse est comparée aux modèles ; si elle n'y ressemble pas, l'appli le dit et montre un modèle, sans inventer de note.
   Aucun vrai nom de client, de projet, d'adresse ou de journal technique : tout est fictif. Contenu NON RELU (EDITORIAL). */
(function (root) {
'use strict';
const EDITORIAL = 'à relire';
const CATS = { it: 'Travail IT', quotidien: 'Quotidien', voyage: 'Voyage' };
const LIST = [
  { id: 'api-bug', title: 'Expliquer un bug à un collègue', cat: 'it', level: 'A2 – B1', who: 'Ton collègue',
    ctx: ['Tu es développeur. Une erreur est apparue sur l’API de test. Ton collègue veut comprendre ce qui se passe.', 'أنت مطوّر. ظهر خطأ في الـ API التجريبية، وزميلك يريد أن يفهم ما الذي يحدث.'],
    lex: ['reproduce', 'look-into', 'keep-posted', 'update'],
    turns: [
      { en: 'Can you explain what happened with the API?', fr: 'Tu peux m’expliquer ce qui s’est passé avec l’API ?', ar: 'هل يمكنك أن تشرح لي ما الذي حدث مع الـ API؟',
        task: ['Dis que tu vérifiais les logs quand tu as trouvé une autre erreur.', 'قل إنك كنت تتحقق من السجلات عندما وجدت خطأً آخر.'],
        models: 'I was checking the logs when I found another error.|I was looking through the logs when I found another error.|I was looking at the logs when I found another error.|I was reading the logs when I found another error.',
        ko: [['I checked the logs when I found another error.', 'm', 'I checked = la vérification est terminée. Elle était en cours quand l’erreur est apparue : I was checking.'], ['I was checking the logs when I was finding another error.', 'g', 'La découverte est l’événement : past simple, I found.'], ['I was checking the logs when I find another error.', 'g', 'L’événement est passé : I found.']] },
      { en: 'Does it happen every time, or only sometimes?', fr: 'Ça arrive à chaque fois, ou seulement de temps en temps ?', ar: 'هل يحدث ذلك في كل مرة، أم أحيانًا فقط؟',
        task: ['Dis que ça arrive à chaque fois que tu envoies la requête.', 'قل إنه يحدث في كل مرة ترسل فيها الطلب.'],
        models: 'It happens every time I send the request.|It happens every time I submit the request.|Every time I send the request.|It happens each time I send the request.|It happens every time.|Every time.',
        ko: [['It happen every time I send the request.', 'g', 'Avec it, le verbe prend -s : it happens.'], ['It is happening every time I send the request.', 'u', 'Quelque chose qui se répète : present simple, it happens.'], ['It arrives every time I send the request.', 'm', 'arrive = arriver quelque part. Se produire = happen.']] },
      { en: 'Can you reproduce it on your machine?', fr: 'Tu arrives à le reproduire sur ta machine ?', ar: 'هل تستطيع إعادة إنتاجه على جهازك؟',
        task: ['Dis que non, tu n’arrives pas à le reproduire en local.', 'قل لا، لا تستطيع إعادة إنتاجه محليًا.'],
        models: "No, I can't reproduce it locally.|No, I cannot reproduce it locally.|No, I can't reproduce it on my machine.|No, I cannot reproduce it on my machine.|No, I can't.|No, I can't reproduce it.|No, I'm not able to reproduce it locally.",
        ko: [["No, I don't arrive to reproduce it locally.", 'u', '« Je n’arrive pas à » se dit I can’t.'], ["No, I can't to reproduce it locally.", 'g', 'Après can, pas de to.'], ["No, I can't reproduce it in local.", 'u', '« En local » se dit locally, ou on my machine.']] },
      { en: 'OK. What are you going to do next?', fr: 'D’accord. Tu vas faire quoi maintenant ?', ar: 'حسنًا. ماذا ستفعل بعد ذلك؟',
        task: ['Dis que tu vas creuser le problème et que tu le tiens au courant.', 'قل إنك ستتحقق من المشكلة وستبقيه على اطلاع.'],
        models: "I'll look into the issue and keep you posted.|I'll look into it and keep you posted.|I'm going to look into the issue and I'll keep you posted.|I'll look into the issue and I'll keep you posted.|I'm going to look into it and keep you posted.|I'll look into it and I'll keep you posted.|I'm going to look into the issue and keep you posted.|I'm going to look into it and I'll keep you posted.|I will look into the issue and keep you posted.|I'll look into the problem and keep you posted.",
        ko: [['I look into the issue and keep you posted.', 'g', 'Ce que tu vas faire : I’ll look into… ou I’m going to look into…']] },
      { en: 'Great. When can you give me an update?', fr: 'Parfait. Quand est-ce que tu peux me faire un point ?', ar: 'ممتاز. متى يمكنك أن تعطيني المستجدات؟',
        task: ['Dis que tu lui fais un point demain matin.', 'قل إنك ستعطيه المستجدات غدًا صباحًا.'],
        models: "I'll give you an update tomorrow morning.|I will give you an update tomorrow morning.|Tomorrow morning.|I'll update you tomorrow morning.|I can give you an update tomorrow morning.|I'll give you an update tomorrow in the morning.|I will update you tomorrow morning.",
        ko: [['I give you an update tomorrow morning.', 'g', 'Une promesse : I’ll give you an update.'], ["I'll give you an update tomorrow at the morning.", 'g', 'On dit tomorrow morning, sans préposition.']] }] },
  { id: 'daily', title: 'Le point du matin avec ton responsable', cat: 'it', level: 'A2', who: 'Ton responsable',
    ctx: ['C’est le point quotidien de l’équipe. Ton responsable te demande où tu en es.', 'إنه الاجتماع اليومي للفريق. مديرك يسألك عن تقدّم عملك.'],
    lex: ['fix', 'work-on', 'wait-for', 'follow-up', 'keep-posted'],
    turns: [
      { en: 'Good morning! What did you work on yesterday?', fr: 'Bonjour ! Tu as travaillé sur quoi hier ?', ar: 'صباح الخير! على ماذا عملتَ أمس؟',
        task: ['Dis qu’hier tu as corrigé le bug de connexion.', 'قل إنك أصلحت أمس خطأ تسجيل الدخول.'],
        models: 'Yesterday I fixed the login bug.|Yesterday, I fixed the login bug.|I fixed the login bug yesterday.|I fixed the login bug.|Good morning! Yesterday I fixed the login bug.|Good morning. Yesterday I fixed the login bug.',
        ko: [['Yesterday I have fixed the login bug.', 'g', 'Avec yesterday : past simple, I fixed.'], ['Yesterday I fix the login bug.', 'g', 'Action passée : I fixed.'], ['Yesterday I was fixing the login bug.', 'u', 'Le bug est corrigé, c’est terminé : I fixed. I was fixing laisserait attendre une suite (« …when… »).']] },
      { en: 'Nice. And what are you working on today?', fr: 'Bien. Et tu travailles sur quoi aujourd’hui ?', ar: 'جيد. وعلى ماذا تعمل اليوم؟',
        task: ['Dis qu’aujourd’hui tu travailles sur la page de paiement.', 'قل إنك تعمل اليوم على صفحة الدفع.'],
        models: "Today I'm working on the payment page.|Today, I'm working on the payment page.|I'm working on the payment page today.|Today I am working on the payment page.|I am working on the payment page today.|I'm working on the payment page.|I am working on the payment page.",
        ko: [['Today I work on the payment page.', 'u', 'Ce que tu fais aujourd’hui, en ce moment : I’m working on.'], ['Today I working on the payment page.', 'g', 'Il manque be : I’m working.']] },
      { en: 'Is anything blocking you?', fr: 'Quelque chose te bloque ?', ar: 'هل هناك ما يعيق عملك؟',
        task: ['Dis que tu attends une réponse du client.', 'قل إنك تنتظر جوابًا من العميل.'],
        models: "I'm waiting for an answer from the client.|I am waiting for an answer from the client.|I'm waiting for a reply from the client.|I'm waiting for the client's answer.|Yes, I'm waiting for an answer from the client.|I'm waiting for a response from the client.|I'm waiting for the client's reply.|Yes, I'm waiting for a reply from the client.|Yes, I am waiting for an answer from the client.|I'm waiting for the client's response.",
        ko: [["I'm waiting an answer from the client.", 'g', 'Il manque for : wait for something.'], ['I wait an answer from the client.', 'g', 'Il manque for, et l’attente est en cours : I’m waiting for.'], ['I attend an answer from the client.', 'm', 'attend = assister à. Attendre = wait for.']] },
      { en: 'OK. Can you follow up with them today?', fr: 'D’accord. Tu peux les relancer aujourd’hui ?', ar: 'حسنًا. هل يمكنك متابعتهم اليوم؟',
        task: ['Dis que oui, tu les relances cet après-midi.', 'قل نعم، ستتابع معهم بعد ظهر اليوم.'],
        models: "Yes, I'll follow up with them this afternoon.|Yes, I will follow up with them this afternoon.|Sure, I'll follow up with them this afternoon.|Yes, I'll follow up this afternoon.|Sure, I'll follow up this afternoon.|Yes, I'm going to follow up with them this afternoon.|Sure. I'll follow up with them this afternoon.",
        ko: [["Yes, I'll follow them this afternoon.", 'm', 'follow = suivre. Relancer = follow up with.'], ['Yes, I follow up with them this afternoon.', 'g', 'Une promesse : I’ll follow up.']] },
      { en: 'Thanks. Will the page be ready by Friday?', fr: 'Merci. La page sera prête pour vendredi ?', ar: 'شكرًا. هل ستكون الصفحة جاهزة قبل يوم الجمعة؟',
        task: ['Dis que tu penses que oui, et que tu le tiens au courant.', 'قل إنك تظن ذلك، وإنك ستبقيه على اطلاع.'],
        models: "I think so. I'll keep you posted.|I think so, I'll keep you posted.|I think so, and I'll keep you posted.|Yes, I think so. I'll keep you posted.|I think so. I will keep you posted.|I think so. I'll keep you updated.|I think so. I'll let you know.|Yes, I think so, and I'll keep you posted.",
        ko: [["I think yes. I'll keep you posted.", 'u', '« Je pense que oui » se dit I think so.'], ['I think so. I keep you posted.', 'g', 'Une promesse : I’ll keep you posted.']] }] },
  { id: 'restaurant', title: 'Au restaurant', cat: 'quotidien', level: 'A1 – A2', who: 'Le serveur',
    ctx: ['Tu arrives dans un restaurant avec un ami. Le serveur vous accueille.', 'تصل إلى مطعم مع صديق، والنادل يستقبلكما.'],
    lex: ['book.reserve', 'order', 'bill'],
    turns: [
      { en: 'Good evening. Do you have a reservation?', fr: 'Bonsoir. Vous avez une réservation ?', ar: 'مساء الخير. هل لديكم حجز؟',
        task: ['Dis que non, et demande une table pour deux.', 'قل لا، واطلب طاولة لشخصين.'],
        models: "No, a table for two, please.|No. A table for two, please.|No, I don't. A table for two, please.|No, we don't. A table for two, please.|No, could we have a table for two, please?|No, can we have a table for two, please?|No. Could we have a table for two?|No, we don't. Could we have a table for two, please?|No. Can we have a table for two, please?|No, but we'd like a table for two, please.",
        ko: [['No, a table for two persons, please.', 'u', 'On dit simplement a table for two.']] },
      { en: 'Of course. Are you ready to order?', fr: 'Bien sûr. Vous êtes prêts à commander ?', ar: 'بالطبع. هل أنتم مستعدون للطلب؟',
        task: ['Dis que tu voudrais le poulet, s’il vous plaît.', 'قل إنك تودّ الدجاج من فضلك.'],
        models: "I'd like the chicken, please.|I would like the chicken, please.|Yes, I'd like the chicken, please.|Yes, I would like the chicken, please.|I'll have the chicken, please.|Yes, I'll have the chicken, please.|Yes. I'd like the chicken, please.",
        ko: [['I want the chicken, please.', 'r', 'Compris, mais un peu direct avec un serveur. Plus poli : I’d like the chicken, please.'], ['Yes, I want the chicken.', 'r', 'Compris, mais un peu direct. Plus poli : I’d like the chicken, please.'], ["I'd like to the chicken, please.", 'g', 'I’d like + nom, sans to.']] },
      { en: 'And what would you like to drink?', fr: 'Et que voulez-vous boire ?', ar: 'وماذا تودّون أن تشربوا؟',
        task: ['Demande de l’eau, s’il vous plaît.', 'اطلب ماءً من فضلك.'],
        models: "Some water, please.|Water, please.|I'd like some water, please.|I would like some water, please.|Just water, please.|I'll have some water, please.|A bottle of water, please.|Just some water, please.|I'd like water, please.",
        ko: [['A water, please.', 'u', 'water ne se compte pas : some water, ou a bottle of water.']] },
      { en: 'Here you are. Is everything OK?', fr: 'Voilà. Tout va bien ?', ar: 'تفضّلوا. هل كل شيء على ما يرام؟',
        task: ['Dis que oui, c’est très bon, merci.', 'قل نعم، إنه لذيذ جدًا، شكرًا.'],
        models: "Yes, it's very good, thank you.|Yes, it is very good, thank you.|Yes, it's very good, thanks.|Yes, it's delicious, thank you.|Yes, everything is very good, thank you.|Yes, very good, thank you.|Yes, it's great, thank you.|Yes, it's really good, thank you.|Yes, it's delicious, thanks.",
        ko: [['Yes, it is very well, thank you.', 'u', 'well est un adverbe. Pour un plat : it’s very good.'], ['Yes, is very good, thank you.', 'g', 'Le sujet est obligatoire : it is very good.']] },
      { en: 'Would you like anything else?', fr: 'Vous désirez autre chose ?', ar: 'هل تودّون شيئًا آخر؟',
        task: ['Dis non merci, et demande l’addition.', 'قل لا شكرًا، واطلب الحساب.'],
        models: 'No, thank you. Could we have the bill, please?|No, thanks. Could we have the bill, please?|No, thank you. Can we have the bill, please?|No, thank you. The bill, please.|No, thank you. Could I have the bill, please?|No, thank you. Could we have the check, please?|No, thanks. The bill, please.|No, thank you. Can I have the bill, please?|No, thank you. Just the bill, please.|No, thanks. Can we have the bill, please?|No, thanks. Could we have the check, please?',
        ko: [['No, thank you. Could we have the addition, please?', 'm', 'addition = le calcul. Au restaurant : the bill (UK), the check (US).'], ['No, thank you. I want the bill.', 'r', 'Compris, mais sec. Plus poli : Could we have the bill, please?']] }] },
  { id: 'station', title: 'Acheter un billet à la gare', cat: 'voyage', level: 'A1 – A2', who: 'L’agent au guichet',
    ctx: ['Tu es au guichet d’une gare anglaise. Tu veux aller à Londres et revenir.', 'أنت أمام شباك التذاكر في محطة قطار إنجليزية، وتريد الذهاب إلى لندن والعودة.'],
    lex: ['ticket.travel', 'platform'],
    turns: [
      { en: 'Hello. Can I help you?', fr: 'Bonjour. Je peux vous aider ?', ar: 'مرحبًا. هل يمكنني مساعدتك؟',
        task: ['Demande un aller-retour pour Londres.', 'اطلب تذكرة ذهاب وعودة إلى لندن.'],
        models: "A return ticket to London, please.|I'd like a return ticket to London, please.|I would like a return ticket to London, please.|A round-trip ticket to London, please.|I'd like a round-trip ticket to London, please.|Yes, a return ticket to London, please.|Yes, I'd like a return ticket to London, please.|Hello. A return ticket to London, please.|Hello, I'd like a return ticket to London, please.|A return to London, please.|Yes, I would like a return ticket to London, please.",
        ko: [['I want a return ticket to London.', 'r', 'Compris, mais un peu direct. Plus poli : I’d like a return ticket to London, please.'], ['A return ticket for London, please.', 'u', 'La destination se dit avec to : a ticket to London.']] },
      { en: 'Sure. When are you travelling?', fr: 'Bien sûr. Vous voyagez quand ?', ar: 'بالتأكيد. متى ستسافر؟',
        task: ['Dis que tu pars demain matin.', 'قل إنك ستسافر غدًا صباحًا.'],
        models: "Tomorrow morning.|I'm leaving tomorrow morning.|I am leaving tomorrow morning.|I'm travelling tomorrow morning.|I'm traveling tomorrow morning.|I leave tomorrow morning.|I'm going tomorrow morning.|I am travelling tomorrow morning.",
        ko: [['Tomorrow at the morning.', 'g', 'On dit tomorrow morning, sans préposition.'], ['I leaving tomorrow morning.', 'g', 'Il manque be : I’m leaving.']] },
      { en: "That's forty pounds, please.", fr: 'Ça fait quarante livres, s’il vous plaît.', ar: 'المبلغ أربعون جنيهًا من فضلك.',
        task: ['Demande si tu peux payer par carte.', 'اسأل إن كان بإمكانك الدفع بالبطاقة.'],
        models: 'Can I pay by card?|Could I pay by card?|Can I pay by card, please?|Can I pay with a card?|Can I pay by credit card?|Do you take cards?|Could I pay by card, please?|Can I pay with my card?|Can I pay by card',
        ko: [['I can pay by card?', 'u', 'À l’écrit, la question se construit en inversant : Can I pay by card?'], ['Can I pay with card?', 'g', 'by card, ou with a card.']] },
      { en: 'Yes, of course. Here is your ticket.', fr: 'Oui, bien sûr. Voici votre billet.', ar: 'نعم بالطبع. تفضّل تذكرتك.',
        task: ['Demande de quel quai part le train.', 'اسأل من أي رصيف يغادر القطار.'],
        models: 'Which platform does the train leave from?|What platform does the train leave from?|Which platform is it?|Which platform is the train leaving from?|Thank you. Which platform does the train leave from?|Thanks. Which platform does the train leave from?|Thank you. Which platform is it?|From which platform does the train leave?|Which platform does it leave from?|Thank you. Which platform does it leave from?',
        ko: [['Which platform the train leaves from?', 'g', 'Dans une question : does the train leave.'], ['From which quay does the train leave?', 'm', 'quay = quai d’un port. Dans une gare : platform.']] },
      { en: 'Platform three. It leaves at ten past nine.', fr: 'Quai trois. Il part à neuf heures dix.', ar: 'الرصيف رقم ثلاثة. يغادر في التاسعة وعشر دقائق.',
        task: ['Remercie et souhaite une bonne journée.', 'اشكره وتمنَّ له يومًا سعيدًا.'],
        models: 'Thank you. Have a nice day!|Thank you, have a nice day.|Thanks. Have a nice day!|Thank you very much. Have a nice day!|Thanks, have a good day.|Thank you. Have a good day!|Thank you, have a good day.|Thanks a lot. Have a nice day!|Thank you very much. Have a good day!|Thanks, have a nice day.',
        ko: [['Thank you. Good day!', 'u', 'Good day sert plutôt à saluer. Pour souhaiter une bonne journée : Have a nice day.']] }] }
];
function validate(s) {
  const errs = [], str = x => typeof x === 'string' && x.trim().length > 0, ar = x => /[؀-ۿ]/.test(x || '');
  if (!s || !str(s.id) || !str(s.title) || !CATS[s.cat] || !str(s.who)) return ['id/titre'];
  if (!Array.isArray(s.ctx) || !str(s.ctx[0]) || !ar(s.ctx[1])) errs.push('ctx');
  if (!Array.isArray(s.turns) || s.turns.length !== 5) return errs.concat('5 tours attendus');
  s.turns.forEach((t, i) => {
    if (!str(t.en) || !str(t.fr) || !ar(t.ar) || ar(t.en)) errs.push(`tour ${i + 1} : réplique`);
    if (!Array.isArray(t.task) || !str(t.task[0]) || !ar(t.task[1])) errs.push(`tour ${i + 1} : consigne`);
    if (!str(t.models) || t.models.split('|').length < 3) errs.push(`tour ${i + 1} : au moins 3 réponses modèles`);
    for (const o of t.ko || []) if (!Array.isArray(o) || o.length !== 3 || !'gmru'.includes(o[1])) errs.push(`tour ${i + 1} : ko`);
  });
  return errs;
}
const Scenarios = { EDITORIAL, CATS, LIST, validate, get: id => LIST.find(s => s.id === id) || null };
if (typeof module !== 'undefined' && module.exports) module.exports = Scenarios;
else root.Scenarios = Scenarios;
})(typeof self !== 'undefined' ? self : this);
