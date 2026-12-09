/* Traduction arabe (arabe standard) des consignes et des phrases françaises de l'appli.
   Clé : le texte français exact de js/data.js. Statut : rédigé par l'assistant, non relu par un
   locuteur arabophone ; à corriger librement. Un test vérifie que chaque phrase a sa traduction. */
(function (root) {
'use strict';
const RAW = `
Je suis en vacances.|أنا في عطلة.
Nous venons de France.|نحن من فرنسا.
J'ai 30 ans.|عمري ثلاثون سنة.
C'est mon chef.|هو مديري.
Tu es prêt(e) ?|هل أنت جاهز؟
Je ne suis pas au bureau aujourd'hui.|لست في المكتب اليوم.
Il fait froid aujourd'hui.|الجو بارد اليوم.
J'ai faim et j'ai froid.|أنا جائع وأشعر بالبرد.
Je suis infirmière.|أنا ممرضة.
J'ai besoin d'un parapluie.|أحتاج إلى مظلة.
J'aime le café.|أحب القهوة.
C'est à une heure d'ici.|هو على بعد ساعة من هنا.
Le train est en retard.|القطار متأخر.
C'est une application utile.|هذا تطبيق مفيد.
Elle est ingénieure.|هي مهندسة.
Il habite à Londres.|هو يسكن في لندن.
Elle travaille dans une banque.|هي تعمل في بنك.
Mon collègue parle espagnol.|زميلي يتكلم الإسبانية.
Ma sœur regarde la télé tous les soirs.|أختي تشاهد التلفاز كل مساء.
Le bus part à huit heures.|الحافلة تغادر في الساعة الثامنة.
Il a deux enfants.|لديه طفلان.
Elle commence le travail à neuf heures.|هي تبدأ العمل في الساعة التاسعة.
Le magasin ouvre à neuf heures.|المتجر يفتح في الساعة التاسعة.
Je voudrais un café, s'il vous plaît.|أريد قهوة من فضلك.
Est-ce que je peux payer par carte ?|هل يمكنني الدفع بالبطاقة؟
Je peux avoir l'addition, s'il vous plaît ?|هل يمكنني الحصول على الحساب من فضلك؟
Pourriez-vous répéter, s'il vous plaît ?|هل يمكنك أن تعيد من فضلك؟
Est-ce que je peux avoir un verre d'eau ?|هل يمكنني الحصول على كأس ماء؟
Je voudrais parler à Mme Smith.|أريد التحدث إلى السيدة سميث.
Au café : commande poliment un thé et un croissant.|في المقهى: اطلب بأدب شايًا وكرواسون.
Est-ce que je pourrais avoir le menu, s'il vous plaît ?|هل يمكنني الحصول على قائمة الطعام من فضلك؟
C'est mon passeport.|هذا جواز سفري.
Anna est avec son frère.|آنا مع أخيها.
Paul et sa femme travaillent ici.|بول وزوجته يعملان هنا.
L'hôtel est sympa. Il est près de la plage.|الفندق جميل. هو قريب من الشاطئ.
Leur bureau est au deuxième étage.|مكتبهم في الطابق الثاني.
Où est mon téléphone ? Je ne le trouve pas.|أين هاتفي؟ لا أجده.
C'est une grande ville.|هي مدينة كبيرة.
J'ai un chat noir.|لدي قط أسود.
J'aime beaucoup le thé.|أحب الشاي كثيرًا.
Nous avons deux grandes chambres.|لدينا غرفتان كبيرتان.
Je suis toujours en retard le lundi.|أنا دائمًا متأخر يوم الاثنين.
Elle va généralement au travail en bus.|هي تذهب عادةً إلى العمل بالحافلة.
Il ne boit jamais de café.|هو لا يشرب القهوة أبدًا.
Est-ce que tu aimes le thé ?|هل تحب الشاي؟
Je ne parle pas allemand.|لا أتكلم الألمانية.
Elle ne travaille pas le vendredi.|هي لا تعمل يوم الجمعة.
Est-ce qu'il parle anglais ?|هل يتكلم الإنجليزية؟
Il n'aime pas le poisson.|هو لا يحب السمك.
Est-ce que vous travaillez le samedi ?|هل تعملون يوم السبت؟
Je ne comprends pas. Pouvez-vous parler plus lentement ?|لا أفهم. هل يمكنك التحدث ببطء أكثر؟
Demande à quelqu'un où il travaille et s'il aime son travail.|اسأل شخصًا أين يعمل وهل يحب عمله.
Combien ça coûte ?|كم الثمن؟
Où est la gare ?|أين محطة القطار؟
Quelle heure est-il ?|كم الساعة؟
Comment tu t'appelles ?|ما اسمك؟
À quelle heure commence la réunion ?|في أي ساعة يبدأ الاجتماع؟
Combien coûte le billet ?|كم ثمن التذكرة؟
Combien de temps dure le vol ?|كم تستغرق الرحلة الجوية؟
À l'office de tourisme : demande où est le musée et à quelle heure il ouvre.|في مكتب السياحة: اسأل أين المتحف وفي أي ساعة يفتح.
Où est la pharmacie la plus proche ?|أين أقرب صيدلية؟
Dans la rue : demande ton chemin pour aller à la gare.|في الشارع: اسأل عن الطريق إلى محطة القطار.
J'ai une réunion à dix heures.|لدي اجتماع في الساعة العاشرة.
Le magasin est fermé le dimanche.|المتجر مغلق يوم الأحد.
Nous arrivons en juillet.|نصل في شهر يوليو (جويلية).
Je suis à l'aéroport.|أنا في المطار.
Je vais au travail en métro.|أذهب إلى العمل بالمترو.
Je travaille le lundi.|أعمل يوم الاثنين.
La réunion est mardi à quinze heures.|الاجتماع يوم الثلاثاء في الساعة الثالثة بعد الظهر.
Je suis né(e) en 1990.|وُلدت سنة 1990.
Il y a un problème avec ma chambre.|هناك مشكلة في غرفتي.
Il y a deux banques dans cette rue.|يوجد بنكان في هذا الشارع.
Est-ce qu'il y a un restaurant près d'ici ?|هل يوجد مطعم قريب من هنا؟
Il y a une salle de réunion au premier étage.|توجد قاعة اجتماعات في الطابق الأول.
Il n'y a pas de train le dimanche.|لا توجد قطارات يوم الأحد.
Il n'y a pas de lait.|لا يوجد حليب.
Regarde ! Il pleut.|انظر! إنها تمطر.
Elle travaille de chez elle aujourd'hui.|هي تعمل من البيت اليوم.
Nous attendons le bus.|نحن ننتظر الحافلة.
Qu'est-ce que tu fais ?|ماذا تفعل الآن؟
En ce moment, je travaille sur un nouveau projet.|حاليًا أعمل على مشروع جديد.
J'appelle au sujet de l'offre d'emploi.|أتصل بخصوص عرض العمل.
Actuellement, je cherche un travail.|حاليًا أبحث عن عمل.
Je suis allé(e) à Londres l'année dernière.|ذهبت إلى لندن السنة الماضية.
Hier, j'ai eu une longue réunion.|أمس كان لدي اجتماع طويل.
Nous avons visité le musée hier.|زرنا المتحف أمس.
Tu es allé(e) à la plage ?|هل ذهبت إلى الشاطئ؟
Je n'ai pas reçu ton e-mail.|لم أستلم بريدك الإلكتروني.
Elle a acheté un billet.|هي اشترت تذكرة.
Où es-tu allé(e) le week-end dernier ?|أين ذهبت في نهاية الأسبوع الماضي؟
Je t'ai envoyé le rapport ce matin.|أرسلت لك التقرير هذا الصباح.
Raconte en une ou deux phrases ce que tu as fait hier.|احكِ في جملة أو جملتين ماذا فعلت أمس.
J'ai réservé une chambre pour deux nuits.|حجزت غرفة لليلتين.
Je t'appellerai demain.|سأتصل بك غدًا.
Nous allons visiter Édimbourg.|سنزور إدنبرة.
J'enverrai le fichier ce soir.|سأرسل الملف هذا المساء.
Regarde les nuages ! Il va pleuvoir.|انظر إلى الغيوم! ستمطر.
Ton collègue te demande quand tu finiras le rapport. Réponds : vendredi.|زميلك يسألك متى ستنهي التقرير. أجب: يوم الجمعة.
Je prendrai le train de dix heures.|سآخذ قطار الساعة العاشرة.
Écris un court message pour prévenir que tu seras en retard à la réunion.|اكتب رسالة قصيرة تخبر فيها أنك ستتأخر عن الاجتماع.
Combien de personnes viennent ?|كم شخصًا سيأتي؟
Je n'ai pas beaucoup de temps.|ليس لدي وقت كثير.
J'ai besoin d'une information.|أحتاج إلى معلومة.
Il y a des pommes dans la cuisine.|يوجد تفاح في المطبخ.
Nous n'avons aucune réunion aujourd'hui.|ليس لدينا أي اجتماع اليوم.
Combien de bagages avez-vous ?|كم حقيبة لديكم؟
Cet hôtel est moins cher que l'autre.|هذا الفندق أرخص من الآخر.
Londres est plus grande que Paris.|لندن أكبر من باريس.
Ce projet est plus important que le précédent.|هذا المشروع أهم من السابق.
C'est le meilleur restaurant de la ville.|هذا أفضل مطعم في المدينة.
Le train est plus rapide que le bus.|القطار أسرع من الحافلة.
Je dois partir à cinq heures.|يجب أن أغادر في الساعة الخامسة.
Vous devez montrer votre passeport.|يجب أن تُظهروا جواز سفركم.
Tu as l'air fatigué(e). Tu devrais aller te coucher.|تبدو متعبًا. عليك أن تذهب إلى النوم.
Tu n'es pas obligé(e) de venir demain.|لست مضطرًا للمجيء غدًا.
Je suis déjà allé(e) à New York.|سبق لي أن ذهبت إلى نيويورك.
Je travaille ici depuis 2020.|أعمل هنا منذ سنة 2020.
Je travaille ici depuis trois ans.|أعمل هنا منذ ثلاث سنوات.
Tu as déjà visité l'Écosse ?|هل سبق لك أن زرت اسكتلندا؟
Nous venons de finir la réunion.|لقد أنهينا الاجتماع للتو.
J'habite ici depuis dix ans.|أسكن هنا منذ عشر سنوات.
Raconte une expérience de voyage : où es-tu déjà allé(e) ?|احكِ تجربة سفر: إلى أين سبق لك أن ذهبت؟
Présente-toi : ton prénom, ton âge et la ville où tu habites.|عرّف بنفسك: اسمك، عمرك والمدينة التي تسكن فيها.
Présente ton travail : ton métier et l'endroit où tu travailles.|تحدث عن عملك: مهنتك والمكان الذي تعمل فيه.
À l'hôtel : dis que tu as une réservation au nom de Martin.|في الفندق: قل إن لديك حجزًا باسم مارتن.
Dis ce que tu aimes faire le week-end (deux choses).|قل ماذا تحب أن تفعل في نهاية الأسبوع (شيئين).
Elle travaille à Londres.|هي تعمل في لندن.
Est-ce que tu parles anglais ?|هل تتكلم الإنجليزية؟
Il y a deux chambres.|توجد غرفتان.
Je partirai demain.|سأغادر غدًا.
Je n'ai jamais pris l'avion.|لم أركب الطائرة أبدًا.
Je suis fatigué(e).|أنا متعب.
Elle a 25 ans.|عمرها خمس وعشرون سنة.
Tu as faim ?|هل أنت جائع؟
J'adore la musique.|أحب الموسيقى كثيرًا.
L'hôtel est près de la plage.|الفندق قريب من الشاطئ.
Mon chef parle espagnol.|مديري يتكلم الإسبانية.
Je pourrais avoir l'addition ?|هل يمكنني الحصول على الحساب؟
Je voudrais un café.|أريد قهوة.
Pourriez-vous répéter ?|هل يمكنك أن تعيد؟
Tu parles anglais ?|هل تتكلم الإنجليزية؟
Où est-ce qu’il travaille ?|أين يعمل؟
Je ne comprends pas.|لا أفهم.
Il y a une pharmacie près d'ici ?|هل توجد صيدلية قريبة من هنا؟
Tu devrais aller te coucher.|عليك أن تذهب إلى النوم.
`;
const AR = {};
for (const line of RAW.trim().split('\n')) { const i = line.indexOf('|'); AR[line.slice(0, i)] = line.slice(i + 1); }
if (typeof module === 'object' && module.exports) module.exports = AR; else root.AR = AR;
})(typeof self !== 'undefined' ? self : this);
