/* Catalogue lexical transversal : UNE liste de mots classés par niveau (A0 à C1), nature et thème,
   construite à partir de ce que l'appli contient déjà (verbes, vocabulaire en contexte, cartes illustrées,
   dictionnaire). Rien n'est recopié : chaque entrée renvoie vers la carte existante du mot, donc vers le même
   favori, le même statut et la même révision qu'ailleurs dans l'appli.

   Niveaux : ce sont des PROPOSITIONS éditoriales (statut « proposé »), pas un classement CECRL officiel.
   Un mot n'apparaît ici que s'il a un niveau proposé, une traduction française et arabe, et un exemple traduit. */
(function (root) {
'use strict';
const need = (name, file) => (typeof module === 'object' && module.exports) ? require(file) : root[name];
const VB = need('Verbs', './verbs.js'), LX = need('Lexicon', './lexicon.js'), PX = need('Pictures', './pictures.js'), DC = need('Dict', './dict.js'),
  DATA = need('DATA', './data.js'), AR = need('AR', './ar.js'), EN = need('Engine', './engine.js');

const VERSION = 1;
const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
const LEVEL_NAME = { A0: 'Grand débutant', A1: 'Débutant', A2: 'Élémentaire', B1: 'Intermédiaire', B2: 'Intermédiaire avancé', C1: 'Avancé' };
const POS = { v: ['Verbes', 'Verbe'], n: ['Noms', 'Nom'], adj: ['Adjectifs', 'Adjectif'], adv: ['Adverbes', 'Adverbe'], prep: ['Prépositions', 'Préposition'], conj: ['Connecteurs', 'Connecteur'], expr: ['Expressions', 'Expression'] };
const TOPICS = { daily: 'Quotidien', travel: 'Voyage', it: 'Travail IT' };

// niveau | nature | mots (séparés par une espace ; « _ » pour une espace à l'intérieur d'une expression)
const LEVEL_RAW = `
A0|v|be have do go come get like want eat drink live work see know speak read write open close stop help need love play
A1|v|make take give say tell think buy pay find meet understand use try ask wait listen look call start finish answer walk cook clean stay visit watch study sit stand put bring run talk
A2|v|begin leave send build travel arrive drive ride wear win lose forget remember feel fall keep show spend teach catch cut hold grow throw change move plan save share add click copy download decide explain enjoy return turn search cancel agree choose book check fix hear order borrow park cost happen follow
B1|v|attend schedule deploy reproduce update report depend investigate suggest
B2|v|prioritize mitigate
C1|v|substantiate articulate
A0|n|name home house water coffee tea milk phone book bag bed table chair room kitchen morning night evening time year hour minute brother sister wife child cat people person apple fish dinner shop street city train bus monday tuesday thursday friday saturday sunday weekend tv
A1|n|job office work boss colleague email laptop key bike bicycle garden desk watch umbrella shoe backpack camera headphones glass menu restaurant hotel station airport passport holiday beach museum library pharmacy bank card bill ticket flight metro nurse engineer accountant noise moment page july floor problem answer call break
A2|n|meeting project report information reservation appointment offer return form file user login update test app screenshot script client credit platform cause cloud
B1|n|issue deadline feedback bug database api
A0|adj|good big small new old cold happy sad open closed first last right left black english
A1|adj|nice great long large cheap fast quick late next other ready tired hungry sure busy important interesting orange easy heavy near born angry calm second
A2|adj|comfortable useful daily afraid surprised excited proud german spanish available different confused
B1|adj|confident open-source reliable complex
B2|adj|scalable feasible
C1|adj|ambiguous nuanced
A0|adv|here there not no yes now today very well where how why
A1|adv|always never sometimes usually often tomorrow yesterday tonight again only really away outside more back so just
A2|adv|already ever ago quite slowly nearby
B1|adv|actually currently eventually locally probably
B2|adv|consistently roughly
C1|adv|inadvertently consequently
A0|prep|in on at to from with of for
A1|prep|about by near before behind under into around like
A2|prep|during since past
C1|prep|notwithstanding
A0|conj|and but or
A1|conj|because so when
A2|conj|if than that however
B1|conj|although
B2|conj|nevertheless
A2|expr|look-for listen-to wait-for fill-in hang-out take-a-look
B1|expr|figure-out follow-up work-on keep-posted look-into depend-on agree-with
B2|expr|root_cause
C1|expr|trade-off
`;
// Thèmes : tout mot est « quotidien » sauf ceux listés ici (un mot peut avoir plusieurs thèmes).
const TOPIC_RAW = {
  it: 'work office boss colleague email laptop desk job meeting project report file user login update test app screenshot script client cause issue deadline feedback bug database api build save share add click copy download search fix check attend schedule deploy reproduce report depend investigate suggest prioritize mitigate substantiate articulate available busy important useful daily open-source reliable complex scalable feasible ambiguous nuanced actually currently eventually locally consistently roughly inadvertently consequently however although nevertheless notwithstanding explain plan change cancel agree answer call engineer accountant information problem figure-out follow-up work-on keep-posted look-into depend-on agree-with take-a-look root_cause trade-off',
  travel: 'go come travel arrive leave drive ride book order pay cost park turn stay visit walk hotel station airport passport holiday beach museum train bus bike bicycle street city flight metro ticket bill menu restaurant reservation platform umbrella backpack camera pharmacy bank card credit near behind past during around late cheap nearby wait-for look-for fill-in'
};
// Exemples écrits pour ce catalogue quand l'appli n'avait pas déjà une phrase traduite : mot | nature | anglais | français | arabe
const EX_RAW = `
do|v|I do sport on Saturday.|Je fais du sport le samedi.|أمارس الرياضة يوم السبت.
get|v|I get a lot of emails.|Je reçois beaucoup d'e-mails.|أتلقى الكثير من الرسائل.
take|v|I take the bus every morning.|Je prends le bus tous les matins.|أركب الحافلة كل صباح.
look|v|Look at this photo.|Regarde cette photo.|انظر إلى هذه الصورة.
keep|v|Keep the ticket, please.|Garde le billet, s'il te plaît.|احتفظ بالتذكرة من فضلك.
catch|v|I catch the bus at eight.|Je prends le bus à huit heures.|أركب الحافلة في الثامنة.
library|n|I read at the library.|Je lis à la bibliothèque.|أقرأ في المكتبة.
right|adj|This is the right answer.|C'est la bonne réponse.|هذه هي الإجابة الصحيحة.
there|adv|My bag is over there.|Mon sac est là-bas.|حقيبتي هناك.
no|adv|No, thank you.|Non, merci.|لا، شكرًا.
how|adv|How are you?|Comment vas-tu ?|كيف حالك؟
on|prep|The book is on the table.|Le livre est sur la table.|الكتاب على الطاولة.
at|prep|I am at the airport.|Je suis à l'aéroport.|أنا في المطار.
for|prep|This is for you.|C'est pour toi.|هذا لك.
into|prep|He walks into the room.|Il entre dans la pièce.|يدخل إلى الغرفة.
study|v|I study English every day.|J'étudie l'anglais tous les jours.|أدرس الإنجليزية كل يوم.
watch|v|We watch a film on Friday.|Nous regardons un film le vendredi.|نشاهد فيلمًا يوم الجمعة.
stop|v|The bus stops here.|Le bus s'arrête ici.|تتوقف الحافلة هنا.
close|v|Please close the door.|Ferme la porte, s'il te plaît.|أغلق الباب من فضلك.
choose|v|You can choose a seat.|Tu peux choisir une place.|يمكنك اختيار مقعد.
drive|v|She drives to work.|Elle va au travail en voiture.|تذهب إلى العمل بالسيارة.
explain|v|Can you explain the problem?|Peux-tu expliquer le problème ?|هل يمكنك شرح المشكلة؟
travel|v|I travel by train.|Je voyage en train.|أسافر بالقطار.
make|v|I make coffee every morning.|Je fais du café tous les matins.|أحضّر القهوة كل صباح.
give|v|Give me your phone number.|Donne-moi ton numéro de téléphone.|أعطني رقم هاتفك.
see|v|I see my friends on Saturday.|Je vois mes amis le samedi.|أرى أصدقائي يوم السبت.
know|v|I know this city well.|Je connais bien cette ville.|أعرف هذه المدينة جيدًا.
think|v|I think it is a good idea.|Je pense que c'est une bonne idée.|أظن أنها فكرة جيدة.
say|v|What did he say?|Qu'est-ce qu'il a dit ?|ماذا قال؟
tell|v|Tell me your name.|Dis-moi ton nom.|قل لي اسمك.
write|v|I write an email to my boss.|J'écris un e-mail à mon chef.|أكتب بريدًا إلكترونيًا إلى مديري.
meet|v|We meet at the station.|On se retrouve à la gare.|نلتقي في المحطة.
begin|v|The meeting begins at nine.|La réunion commence à neuf heures.|يبدأ الاجتماع في التاسعة.
build|v|We build a new app.|Nous construisons une nouvelle appli.|نبني تطبيقًا جديدًا.
try|v|Try again tomorrow.|Réessaie demain.|حاول مرة أخرى غدًا.
ask|v|Can I ask a question?|Je peux poser une question ?|هل يمكنني طرح سؤال؟
bring|v|Bring your laptop to the meeting.|Apporte ton ordinateur à la réunion.|أحضر حاسوبك إلى الاجتماع.
fall|v|Prices fall in July.|Les prix baissent en juillet.|تنخفض الأسعار في يوليو.
feel|v|I feel tired today.|Je me sens fatigué aujourd'hui.|أشعر بالتعب اليوم.
forget|v|Don't forget your passport.|N'oublie pas ton passeport.|لا تنسَ جواز سفرك.
spend|v|I spend two hours on the train.|Je passe deux heures dans le train.|أقضي ساعتين في القطار.
teach|v|She teaches English.|Elle enseigne l'anglais.|هي تدرّس الإنجليزية.
wear|v|He wears a black coat.|Il porte un manteau noir.|يلبس معطفًا أسود.
win|v|Our team wins every week.|Notre équipe gagne chaque semaine.|يفوز فريقنا كل أسبوع.
cut|v|Cut the bread, please.|Coupe le pain, s'il te plaît.|اقطع الخبز من فضلك.
hold|v|Hold my bag, please.|Tiens mon sac, s'il te plaît.|أمسك حقيبتي من فضلك.
grow|v|The team grows every year.|L'équipe grandit chaque année.|يكبر الفريق كل سنة.
throw|v|Don't throw the ticket away.|Ne jette pas le billet.|لا ترمِ التذكرة.
stand|v|We stand near the door.|Nous sommes debout près de la porte.|نقف قرب الباب.
change|v|I need to change my password.|Je dois changer mon mot de passe.|أحتاج إلى تغيير كلمة المرور.
move|v|We move to a new office.|Nous déménageons dans un nouveau bureau.|ننتقل إلى مكتب جديد.
plan|v|We plan a meeting for Monday.|Nous prévoyons une réunion pour lundi.|نخطط لاجتماع يوم الاثنين.
stay|v|I stay at home tonight.|Je reste à la maison ce soir.|أبقى في البيت هذه الليلة.
walk|v|I walk to the office.|Je vais au bureau à pied.|أمشي إلى المكتب.
save|v|Save the file before you close it.|Enregistre le fichier avant de le fermer.|احفظ الملف قبل أن تغلقه.
share|v|Can you share your screen?|Peux-tu partager ton écran ?|هل يمكنك مشاركة شاشتك؟
add|v|Add your name to the document.|Ajoute ton nom au document.|أضف اسمك إلى المستند.
click|v|Click here to start.|Clique ici pour commencer.|انقر هنا للبدء.
copy|v|Copy the file to this folder.|Copie le fichier dans ce dossier.|انسخ الملف إلى هذا المجلد.
download|v|You can download the report here.|Tu peux télécharger le rapport ici.|يمكنك تنزيل التقرير هنا.
remember|v|I remember your name.|Je me souviens de ton nom.|أتذكر اسمك.
decide|v|We decide tomorrow.|Nous décidons demain.|نقرر غدًا.
clean|v|I clean the kitchen on Sunday.|Je nettoie la cuisine le dimanche.|أنظف المطبخ يوم الأحد.
enjoy|v|I enjoy my job.|J'aime mon travail.|أستمتع بعملي.
turn|v|Turn left at the bank.|Tourne à gauche à la banque.|انعطف يسارًا عند البنك.
cancel|v|I need to cancel my reservation.|Je dois annuler ma réservation.|أحتاج إلى إلغاء حجزي.
lose|v|I often lose my keys.|Je perds souvent mes clés.|كثيرًا ما أفقد مفاتيحي.
help|v|Can you help me?|Peux-tu m'aider ?|هل يمكنك مساعدتي؟
start|v|We start at nine.|Nous commençons à neuf heures.|نبدأ في التاسعة.
check|v|Please check your email.|Vérifie tes e-mails, s'il te plaît.|تحقق من بريدك من فضلك.
happen|v|What happened yesterday?|Que s'est-il passé hier ?|ماذا حدث أمس؟
talk|v|We talk every week.|Nous parlons chaque semaine.|نتحدث كل أسبوع.
play|v|The children play in the garden.|Les enfants jouent dans le jardin.|يلعب الأطفال في الحديقة.
love|v|I love this city.|J'adore cette ville.|أحب هذه المدينة.
follow|v|Follow me, please.|Suis-moi, s'il te plaît.|اتبعني من فضلك.
answer|v|Please answer my email.|Réponds à mon e-mail, s'il te plaît.|أجب عن بريدي من فضلك.
return|v|I return to the office on Monday.|Je retourne au bureau lundi.|أعود إلى المكتب يوم الاثنين.
update|v|Please update the document.|Mets le document à jour, s'il te plaît.|حدّث المستند من فضلك.
report|v|I report the bug to the team.|Je signale le bug à l'équipe.|أبلّغ الفريق عن الخلل.
investigate|v|We need to investigate this issue.|Nous devons examiner ce problème.|نحتاج إلى فحص هذه المشكلة.
suggest|v|I suggest a short meeting.|Je propose une courte réunion.|أقترح اجتماعًا قصيرًا.
prioritize|v|We need to prioritize this bug.|Nous devons traiter ce bug en priorité.|نحتاج إلى إعطاء الأولوية لهذا الخلل.
mitigate|v|This change mitigates the risk.|Ce changement atténue le risque.|هذا التغيير يخفف الخطر.
substantiate|v|Can you substantiate this claim with data?|Peux-tu étayer cette affirmation avec des données ?|هل يمكنك دعم هذا الادعاء بالبيانات؟
articulate|v|She articulated the problem clearly.|Elle a formulé le problème clairement.|عبّرت عن المشكلة بوضوح.
person|n|She is a nice person.|C'est une personne gentille.|هي شخص لطيف.
next|adj|The next train is at ten.|Le prochain train est à dix heures.|القطار القادم في العاشرة.
great|adj|It is a great idea.|C'est une super idée.|إنها فكرة رائعة.
large|adj|We have a large office.|Nous avons un grand bureau.|لدينا مكتب كبير.
open|adj|The shop is open today.|Le magasin est ouvert aujourd'hui.|المتجر مفتوح اليوم.
left|adj|My left hand is cold.|Ma main gauche est froide.|يدي اليسرى باردة.
quick|adj|I have a quick question.|J'ai une question rapide.|لدي سؤال سريع.
orange|adj|She has an orange bag.|Elle a un sac orange.|لديها حقيبة برتقالية.
calm|adj|Stay calm, please.|Reste calme, s'il te plaît.|ابقَ هادئًا من فضلك.
happy|adj|I am happy with my new job.|Je suis content de mon nouveau travail.|أنا سعيد بعملي الجديد.
sad|adj|He is sad today.|Il est triste aujourd'hui.|هو حزين اليوم.
angry|adj|The client is angry.|Le client est en colère.|العميل غاضب.
surprised|adj|I am surprised by the price.|Je suis surpris par le prix.|أنا متفاجئ من السعر.
excited|adj|We are excited about the project.|Ce projet nous enthousiasme.|نحن متحمسون للمشروع.
confused|adj|I am confused by this email.|Cet e-mail me laisse perplexe.|هذا البريد يربكني.
confident|adj|She is confident about the test.|Elle est confiante pour le test.|هي واثقة من الاختبار.
proud|adj|I am proud of my team.|Je suis fier de mon équipe.|أنا فخور بفريقي.
afraid|adj|I am afraid of the noise.|J'ai peur du bruit.|أخاف من الضجيج.
daily|adj|We have a daily meeting.|Nous avons une réunion quotidienne.|لدينا اجتماع يومي.
second|adj|It is my second day here.|C'est mon deuxième jour ici.|إنه يومي الثاني هنا.
easy|adj|This test is easy.|Ce test est facile.|هذا الاختبار سهل.
different|adj|We need a different solution.|Il nous faut une autre solution.|نحتاج إلى حل مختلف.
reliable|adj|This server is reliable.|Ce serveur est fiable.|هذا الخادم موثوق.
complex|adj|The problem is complex.|Le problème est complexe.|المشكلة معقدة.
scalable|adj|We need a scalable solution.|Il nous faut une solution évolutive.|نحتاج إلى حل قابل للتوسع.
feasible|adj|Is this plan feasible?|Ce plan est-il réalisable ?|هل هذه الخطة قابلة للتنفيذ؟
ambiguous|adj|The message is ambiguous.|Le message est ambigu.|الرسالة ملتبسة.
nuanced|adj|She gave a nuanced answer.|Elle a donné une réponse nuancée.|قدّمت إجابة دقيقة ومتوازنة.
why|adv|Why are you late?|Pourquoi es-tu en retard ?|لماذا أنت متأخر؟
yes|adv|Yes, I am ready.|Oui, je suis prêt.|نعم، أنا جاهز.
away|adv|He is away this week.|Il est absent cette semaine.|هو غائب هذا الأسبوع.
outside|adv|It is cold outside.|Il fait froid dehors.|الجو بارد في الخارج.
ago|adv|I arrived two days ago.|Je suis arrivé il y a deux jours.|وصلتُ قبل يومين.
sometimes|adv|I sometimes work at home.|Je travaille parfois à la maison.|أعمل أحيانًا في البيت.
only|adv|I only have ten minutes.|Je n'ai que dix minutes.|لدي عشر دقائق فقط.
really|adv|This is really important.|C'est vraiment important.|هذا مهم حقًا.
well|adv|She speaks English well.|Elle parle bien anglais.|هي تتحدث الإنجليزية جيدًا.
locally|adv|It works locally.|Ça marche en local.|يعمل محليًا.
nearby|adv|Is there a pharmacy nearby?|Y a-t-il une pharmacie près d'ici ?|هل توجد صيدلية قريبة؟
back|adv|I will call you back.|Je te rappelle.|سأعاود الاتصال بك.
so|adv|I am so tired.|Je suis tellement fatigué.|أنا متعب جدًا.
often|adv|I often take the bus.|Je prends souvent le bus.|كثيرًا ما أركب الحافلة.
probably|adv|He is probably at home.|Il est probablement à la maison.|هو على الأرجح في البيت.
consistently|adv|The app consistently works well.|L'appli fonctionne bien de façon constante.|يعمل التطبيق جيدًا باستمرار.
roughly|adv|It takes roughly two hours.|Ça prend à peu près deux heures.|يستغرق ذلك ساعتين تقريبًا.
inadvertently|adv|I inadvertently closed the file.|J'ai fermé le fichier par inadvertance.|أغلقتُ الملف عن غير قصد.
consequently|adv|The train was late; consequently, I missed the meeting.|Le train était en retard ; par conséquent, j'ai manqué la réunion.|تأخر القطار، وبالتالي فاتني الاجتماع.
around|prep|We walk around the city.|Nous nous promenons dans la ville.|نتجول في المدينة.
behind|prep|The car is behind the house.|La voiture est derrière la maison.|السيارة خلف البيت.
before|prep|Call me before the meeting.|Appelle-moi avant la réunion.|اتصل بي قبل الاجتماع.
under|prep|The cat is under the table.|Le chat est sous la table.|القطة تحت الطاولة.
since|prep|I have lived here since July.|J'habite ici depuis juillet.|أسكن هنا منذ يوليو.
past|prep|Walk past the bank.|Passe devant la banque.|امشِ متجاوزًا البنك.
like|prep|He works like his brother.|Il travaille comme son frère.|يعمل مثل أخيه.
notwithstanding|prep|Notwithstanding the delay, we finished the project.|Malgré le retard, nous avons terminé le projet.|على الرغم من التأخير، أنهينا المشروع.
but|conj|I am tired, but I am happy.|Je suis fatigué, mais je suis content.|أنا متعب، لكنني سعيد.
or|conj|Tea or coffee?|Thé ou café ?|شاي أم قهوة؟
so|conj|It is late, so I go home.|Il est tard, alors je rentre.|الوقت متأخر، لذلك أعود إلى البيت.
than|conj|The train is faster than the bus.|Le train est plus rapide que le bus.|القطار أسرع من الحافلة.
that|conj|I think that he is right.|Je pense qu'il a raison.|أظن أنه على حق.
when|conj|Call me when you arrive.|Appelle-moi quand tu arrives.|اتصل بي عندما تصل.
because|conj|I am late because the bus is late.|Je suis en retard parce que le bus est en retard.|أنا متأخر لأن الحافلة متأخرة.
if|conj|Call me if you need help.|Appelle-moi si tu as besoin d'aide.|اتصل بي إذا احتجت إلى مساعدة.
however|conj|The plan is good. However, we need more time.|Le plan est bon. Cependant, il nous faut plus de temps.|الخطة جيدة. ومع ذلك، نحتاج إلى وقت أكثر.
although|conj|Although it was late, we finished the report.|Bien qu'il soit tard, nous avons terminé le rapport.|رغم أن الوقت كان متأخرًا، أنهينا التقرير.
nevertheless|conj|It was late. Nevertheless, we finished the report.|Il était tard. Néanmoins, nous avons terminé le rapport.|كان الوقت متأخرًا. مع ذلك، أنهينا التقرير.
root cause|expr|We found the root cause of the bug.|Nous avons trouvé la cause principale du bug.|وجدنا السبب الجذري للخلل.
trade-off|expr|There is a trade-off between speed and quality.|Il y a un compromis entre la vitesse et la qualité.|هناك موازنة بين السرعة والجودة.
`;
// Expressions propres au catalogue (les autres viennent du vocabulaire en contexte).
const OWN = {
  'root cause': { fr: 'cause principale, cause première', ar: 'السبب الجذري' },
  'trade-off': { fr: 'compromis, arbitrage (on gagne d’un côté, on perd de l’autre)', ar: 'موازنة بين الخيارات' }
};
// Remarques de forme ou d'emploi (en français) : mot | nature | remarque
const NOTE_RAW = `
good|adj|Comparatif : better. Superlatif : the best. L’adverbe est well (She speaks well).
big|adj|Comparatif : bigger (on double le g). Superlatif : the biggest.
cheap|adj|Comparatif : cheaper. Pour les adjectifs longs on dit more : more expensive.
important|adj|Adjectif long : more important, the most important. Toujours avant le nom : an important meeting.
interesting|adj|Ne pas confondre : interesting (intéressant) et interested (intéressé) : I am interested in this job.
tired|adj|tired (fatigué) ≠ tiring (fatigant) : I am tired. The trip is tiring.
child|n|Pluriel irrégulier : children.
person|n|Pluriel courant : people (two people). « persons » est réservé aux textes officiels.
people|n|Toujours pluriel : people are (jamais « people is »).
fish|n|Pluriel le plus courant : fish (two fish).
information|n|Indénombrable : jamais de s, jamais « an information ». On dit some information, a piece of information.
feedback|n|Indénombrable : some feedback, jamais « a feedback » ni « feedbacks ».
work|n|Indénombrable dans ce sens : I have a lot of work. Pour « un travail, un emploi » : a job.
wait|v|wait for + personne ou chose : I wait for the bus. Jamais « I wait the bus ».
listen|v|listen to + chose ou personne : I listen to music.
depend|v|depend on (jamais « depend of ») : It depends on the price.
explain|v|explain something to someone : Can you explain it to me? Jamais « explain me ».
agree|v|agree with someone : I agree with you. Jamais « I am agree ».
suggest|v|suggest + nom, ou suggest that… : I suggest a meeting. Jamais « suggest to do ».
always|adv|Se place avant le verbe, mais après be : I always take the bus. She is always late.
never|adv|Se place avant le verbe, après be. Déjà négatif : I never drink coffee (sans don’t).
often|adv|Se place avant le verbe, après be : I often work late. He is often late.
usually|adv|Se place avant le verbe, après be, ou en début de phrase.
sometimes|adv|Avant le verbe, ou en début ou fin de phrase : Sometimes I work at home.
very|adv|Devant un adjectif ou un adverbe : very good, very well. Jamais devant un verbe (on dit I really like it).
ago|adv|Se place après la durée, avec le prétérit : two days ago.
already|adv|Souvent avec le present perfect : I have already finished.
however|conj|Registre soigné. En début de phrase, suivi d’une virgule : However, we need more time.
although|conj|although + sujet + verbe, sans virgule juste après : Although it was late, we finished.
because|conj|because + phrase : because it is late. Devant un nom : because of the rain.
nevertheless|conj|Registre soutenu, surtout à l’écrit. En début de phrase, suivi d’une virgule.
notwithstanding|prep|Très soutenu (textes juridiques, rapports). À l’oral on dit despite.
since|prep|since + point de départ (since July), avec le present perfect. Pour une durée : for (for two years).
during|prep|during + nom (during the meeting). Devant une durée chiffrée on dit for : for two hours.
consequently|adv|Registre soutenu. À l’oral on dit plutôt so.
`;

const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ْ]/g, '').replace(/[’']/g, "'").trim();
const lines = raw => raw.trim().split('\n').map(l => l.split('|'));
const EXW = {}, NOTE = {};
for (const [w, pos, en, fr, ar] of lines(EX_RAW)) EXW[w + '|' + pos] = { en, fr, ar, src: 'catalogue' };
for (const [w, pos, note] of lines(NOTE_RAW)) NOTE[w + '|' + pos] = note;
const TOPIC_OF = {};
for (const t of Object.keys(TOPIC_RAW)) for (const w of TOPIC_RAW[t].split(' ')) (TOPIC_OF[w] = TOPIC_OF[w] || []).push(t);

// Phrases déjà traduites dans l'appli (exercices, vocabulaire en contexte, cartes illustrées), rangées par mot et nature.
const FOUND = {}, USE = {};
(function index() {
  const T = [];
  for (const it of DATA.ITEMS) {
    if (!it.fr || !it.en) continue;
    const first = EN.answersOf(it.en)[0], en = it.k === 'gap' ? (it.s ? it.s.replace('___', first) : '') : first, ar = AR[it.fr];
    if (en && ar && /\s/.test(en)) T.push({ en, fr: it.fr, ar, src: 'exercices' });
  }
  for (const e of LX.ENTRIES) for (const s of e.senses) T.push({ en: s.ex[0], fr: s.ex[1], ar: s.ex[2], src: 'vocabulaire' });
  for (const c of PX.CARDS) for (const e of c.ex) T.push({ en: e.en, fr: e.fr, ar: e.ar, src: 'images' });
  for (const t of T) DC.tokens(t.en).forEach((k, i) => {
    const r = DC.lookup(k.w, t.en, i); if (!r.known) return;
    const key = r.lemma + '|' + r.pos;
    USE[key] = (USE[key] || 0) + 1;
    if (!FOUND[key] || t.en.length < FOUND[key].en.length) FOUND[key] = t;
  });
})();

const ENTRIES = [], BY_ID = {}, BY_CARD = {}, SKIPPED = [];
function push(e) {
  if (BY_ID[e.id]) { SKIPPED.push(e.id + ' : identifiant en double'); return; }
  const err = validate(e);
  if (err) { SKIPPED.push(e.id + ' : ' + err); return; }
  ENTRIES.push(e); BY_ID[e.id] = e; if (!BY_CARD[e.card]) BY_CARD[e.card] = e;
}
// Une entrée n'est publiée que complète.
function validate(e) {
  if (!e || !/^[a-z][a-z0-9'_ -]*\|[a-z]+$/.test(e.id || '')) return 'identifiant invalide';
  if (!POS[e.pos]) return 'nature inconnue';
  if (!LEVELS.includes(e.level)) return 'niveau absent';
  if (!e.fr || !e.ar) return 'traduction manquante';
  if (!e.ex || !e.ex.en || !e.ex.fr || !e.ex.ar) return 'exemple manquant';
  if (!e.card) return 'carte de révision manquante';
  if (!e.topics || !e.topics.length || e.topics.some(t => !TOPICS[t])) return 'thème inconnu';
  return null;
}
for (const [level, pos, words] of lines(LEVEL_RAW)) for (const raw of words.split(' ')) {
  const w = raw.replace(/_/g, ' '), id = w + '|' + pos, topics = TOPIC_OF[raw] || ['daily'];
  const base = { id, w, pos, level, levelSrc: 'proposition éditoriale', topics, status: 'relu', note: NOTE[id] || '' };
  if (pos === 'expr') {
    const le = LX.entry(raw);
    if (le) { const s = le.senses[0]; push(Object.assign(base, { w: le.w, fr: s.fr, ar: s.ar, ex: { en: s.ex[0], fr: s.ex[1], ar: s.ex[2], src: 'vocabulaire' }, card: 'lex:' + s.id, src: 'vocabulaire en contexte', lex: le.id, build: s.build || '' })); }
    else if (OWN[w]) push(Object.assign(base, OWN[w], { ex: EXW[id], card: 'word:' + w, src: 'catalogue' }));
    else SKIPPED.push(id + ' : expression inconnue');
    continue;
  }
  const senses = DC.BASE[w] || [], si = senses.findIndex(s => s.pos === pos), s = senses[si];
  if (!s) { SKIPPED.push(id + ' : absent du dictionnaire'); continue; }
  const verb = pos === 'v' ? VB.VERBS.find(v => v.base === w) : null;
  const card = verb ? 'verb:' + w : s.lexSense || s.lex ? 'lex:' + (s.lexSense || s.lex) : s.pic ? 'pic:' + s.pic : 'word:' + w + (si === 0 ? '' : '#' + pos);
  push(Object.assign(base, { fr: verb ? verb.fr : s.fr, ar: verb ? verb.ar : s.ar, ex: EXW[id] || FOUND[id] || null, card,
    src: verb ? 'verbes' : s.pic ? 'cartes illustrées' : s.lex ? 'vocabulaire en contexte' : 'dictionnaire', verb: verb ? w : '', lex: s.entry || s.lex || '', pic: s.pic || '' }));
}
for (const e of ENTRIES) e.use = USE[e.id] || 0;

const li = l => LEVELS.indexOf(l);
// Filtres : { q, level, pos, topic, only(entry) } ; tri : niveau, puis nombre de phrases de l'appli qui emploient le mot, puis alphabet.
function search(f = {}, list = ENTRIES) {
  const q = fold(f.q);
  return list.filter(e => (!f.level || f.level === 'all' || e.level === f.level) && (!f.pos || f.pos === 'all' || e.pos === f.pos)
    && (!f.topic || f.topic === 'all' || e.topics.includes(f.topic)) && (!f.only || f.only(e))
    && (!q || fold(e.w).includes(q) || fold(e.fr).includes(q) || fold(e.ar).includes(q)))
    .sort((a, b) => f.sort === 'az' ? a.w.localeCompare(b.w) : (li(a.level) - li(b.level)) || (b.use - a.use) || a.w.localeCompare(b.w));
}
const counts = (list = ENTRIES) => { const c = { level: {}, pos: {}, topic: {} }; for (const e of list) { c.level[e.level] = (c.level[e.level] || 0) + 1; c.pos[e.pos] = (c.pos[e.pos] || 0) + 1; for (const t of e.topics) c.topic[t] = (c.topic[t] || 0) + 1; } return c; };
const API = { VERSION, LEVELS, LEVEL_NAME, POS, TOPICS, ENTRIES, SKIPPED, get: id => BY_ID[id] || null, byCard: card => BY_CARD[card] || null, validate, search, counts, fold };
if (typeof module === 'object' && module.exports) module.exports = API; else root.Catalog = API;
})(typeof self !== 'undefined' ? self : this);
