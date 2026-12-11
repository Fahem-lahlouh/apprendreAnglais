/* Dictionnaire contextuel : pour un mot touché dans une phrase anglaise, retrouve sa forme de base, ses sens (français,
   arabe standard), sa forme (pluriel, -ing, prétérit…) et son rôle dans la phrase (past continuous, present perfect…).
   Pour une expression ou une phrase : les constructions repérées et, si elle est connue de l'appli, sa traduction.
   Tout est local et sans réseau. Rien n'est inventé : un mot absent du glossaire renvoie known:false.
   Sources, dans l'ordre : le glossaire ci-dessous, les 50 verbes de js/verbs.js, les fiches de js/lexicon.js.
   Statut du contenu : rédigé pour l'appli, non relu par un enseignant ni par un locuteur arabophone. */
(function (root) {
'use strict';
const need = (name, file) => (typeof module === 'object' && module.exports) ? require(file) : root[name];
const VB = need('Verbs', './verbs.js'), LX = need('Lexicon', './lexicon.js'), PR = need('Pron', './pron.js'), PX = need('Pictures', './pictures.js');

const POS = { n: 'Nom', v: 'Verbe', adj: 'Adjectif', adv: 'Adverbe', prep: 'Préposition', pron: 'Pronom', det: 'Déterminant', conj: 'Conjonction',
  num: 'Nombre', int: 'Formule', name: 'Nom propre', aux: 'Auxiliaire', part: 'Particule', pv: 'Verbe à particule', expr: 'Expression' };

// lemme|nature|français|arabe — plusieurs lignes pour un même mot = plusieurs sens.
const RAW = `
a|det|un, une|أداة نكرة (واحد)
an|det|un, une (devant une voyelle)|أداة نكرة قبل حرف علة
the|det|le, la, les|الـ (أداة التعريف)
and|conj|et|و
but|conj|mais|لكن
or|conj|ou|أو
so|conj|donc, alors|إذن، لذلك
so|adv|si, tellement|جدًّا، إلى هذا الحد
than|conj|que (dans une comparaison)|مِن (في المقارنة)
that|det|ce, cette … -là ; cela|ذلك، تلك
that|conj|que|أنّ
this|det|ce, cette … -ci ; ceci|هذا، هذه
there|adv|là, là-bas|هناك
here|adv|ici|هنا
i|pron|je|أنا
you|pron|tu, vous|أنتَ، أنتِ، أنتم
he|pron|il|هو
she|pron|elle|هي
it|pron|il, elle, ça (chose, animal)|هو، هي (لغير العاقل)
we|pron|nous|نحن
they|pron|ils, elles|هم، هنّ
me|pron|moi, me|ـني، لي
them|pron|les, eux, leur|ـهم
him|pron|le, lui|ـه
us|pron|nous|ـنا
her|det|son, sa, ses (à elle)|ـها (ملكها)
her|pron|la, lui, elle|ـها
his|det|son, sa, ses (à lui)|ـه (ملكه)
my|det|mon, ma, mes|ـي (ملكي)
your|det|ton, ta, tes ; votre, vos|ـك (ملكك)
their|det|leur, leurs|ـهم (ملكهم)
our|det|notre, nos|ـنا (ملكنا)
what|pron|quoi, que, quel|ماذا، ما
when|conj|quand|متى، عندما
where|adv|où|أين
which|det|quel, lequel|أيّ
who|pron|qui|مَن
why|adv|pourquoi|لماذا
how|adv|comment|كيف
not|adv|ne … pas|لا، ليس
no|adv|non ; aucun|لا
yes|adv|oui|نعم
of|prep|de|مِن (للإضافة)
to|prep|à, vers|إلى
to|part|marque de l’infinitif (to work = travailler)|أداة المصدر (to work = أن يعمل)
in|prep|dans, en|في
on|prep|sur ; le (avec un jour)|على ؛ في (مع يوم)
at|prep|à (lieu précis, heure)|في، عند
by|prep|par ; avant (une date limite)|بـ ؛ قبل (موعد)
for|prep|pour ; pendant, depuis (durée)|لـ ؛ لمدة
from|prep|de, depuis (origine)|مِن
with|prep|avec|مع
about|prep|à propos de ; environ|عن ؛ حوالي
around|prep|autour de ; vers, environ|حول ؛ حوالي
before|prep|avant|قبل
behind|prep|derrière ; en retard sur|خلف ؛ متأخر عن
into|prep|dans (avec mouvement)|إلى داخل
near|prep|près de|قرب
near|adj|proche|قريب
study|v|étudier|يدرس
ride|v|monter (à vélo, à cheval), rouler|يركب
park|v|garer|يركن
park|n|parc|حديقة عامة
bike|n|vélo|دراجة
small|adj|petit|صغير
garden|n|jardin|حديقة
desk|n|bureau (le meuble)|مكتب
borrow|v|emprunter|يستعير
interesting|adj|intéressant|ممتع
heavy|adj|lourd|ثقيل
put|v|mettre, poser|يضع
comfortable|adj|confortable|مريح
sit|v|s’asseoir, être assis|يجلس
four|num|quatre|أربعة
during|prep|pendant|أثناء
watch|v|regarder (un film, la télé)|يشاهد
key|n|clé|مفتاح
stop|v|arrêter, s’arrêter|يتوقف
under|prep|sous|تحت
since|prep|depuis (un moment précis)|منذ
past|prep|après (pour l’heure : ten past nine = neuf heures dix)|بعد (في الساعة)
past|n|le passé|الماضي
up|adv|vers le haut ; avec un verbe : jusqu’au bout|إلى الأعلى
out|adv|dehors ; avec un verbe : jusqu’au bout|خارجًا
away|adv|au loin, parti|بعيدًا
outside|adv|dehors, à l’extérieur|في الخارج
can|aux|pouvoir, savoir (faire)|يستطيع
could|aux|pourrais, pouvais (can au passé, ou plus poli)|استطاع ؛ هل يمكن (بأدب)
will|aux|marque du futur|أداة المستقبل (سـ / سوف)
would|aux|marque du conditionnel (I would like = je voudrais)|أداة الشرط والتمني
should|aux|devrais (conseil)|ينبغي
must|aux|devoir (obligation)|يجب
may|aux|pouvoir (permission, possibilité)|قد، يمكن
let|v|laisser (let’s = allons, faisons)|يدع (let’s = هيا بنا)
again|adv|encore, de nouveau|مرة أخرى
ago|adv|il y a (two days ago = il y a deux jours)|قبل، منذ (مضى)
already|adv|déjà|سابقًا، قد
always|adv|toujours|دائمًا
ever|adv|déjà, un jour (dans une question)|في أي وقت، من قبل
never|adv|jamais|أبدًا
just|adv|juste, à l’instant|للتوّ ؛ فقط
now|adv|maintenant|الآن
today|adv|aujourd’hui|اليوم
tomorrow|adv|demain|غدًا
tonight|adv|ce soir|الليلة
yesterday|adv|hier|أمس
usually|adv|d’habitude|عادةً
sometimes|adv|parfois|أحيانًا
only|adv|seulement|فقط
quite|adv|assez, tout à fait|تمامًا، إلى حدّ ما
really|adv|vraiment|حقًّا
very|adv|très|جدًّا
well|adv|bien|جيدًا
slowly|adv|lentement|ببطء
locally|adv|en local, sur sa machine|محليًّا
nearby|adv|tout près|بالقرب
late|adj|en retard, tard|متأخر
please|int|s’il vous plaît|من فضلك
sorry|int|désolé, pardon|آسف
hello|int|bonjour|مرحبًا
thanks|int|merci|شكرًا
thank|v|remercier (thank you = merci)|يشكر
ok|int|d’accord|حسنًا
excuse|v|excuser (excuse me = excusez-moi)|يعذر
else|adv|d’autre (anything else = autre chose)|آخر
more|adv|plus, davantage|أكثر
much|det|beaucoup de (ce qu’on ne compte pas)|كثير (لغير المعدود)
many|det|beaucoup de (ce qu’on compte)|كثير (للمعدود)
some|det|du, des, quelques|بعض
any|det|du, des (question, négation) ; n’importe quel|أيّ
other|adj|autre|آخر
another|det|un autre|واحد آخر
every|det|chaque, tous les|كلّ
lot|n|a lot (of) = beaucoup (de)|a lot = كثيرًا
anything|pron|quelque chose (question) ; rien (négation)|أي شيء
everything|pron|tout|كل شيء
one|num|un|واحد
two|num|deux|اثنان
three|num|trois|ثلاثة
five|num|cinq|خمسة
eight|num|huit|ثمانية
nine|num|neuf|تسعة
ten|num|dix|عشرة
forty|num|quarante|أربعون
first|adj|premier|أول
second|adj|deuxième|ثانٍ
second|n|seconde|ثانية
last|adj|dernier|الأخير، الماضي
next|adj|prochain, suivant|القادم، التالي
big|adj|grand, gros|كبير
black|adj|noir|أسود
cheap|adj|bon marché|رخيص
cold|adj|froid|بارد
fast|adj|rapide|سريع
good|adj|bon|جيد
great|adj|génial, super|رائع
hungry|adj|qui a faim (I am hungry = j’ai faim)|جائع
important|adj|important|مهم
large|adj|grand, vaste|واسع، كبير
long|adj|long|طويل
new|adj|nouveau, neuf|جديد
nice|adj|agréable, sympa|لطيف، جميل
old|adj|vieux, ancien ; âgé de|قديم ؛ عمره
open|adj|ouvert|مفتوح
open|v|ouvrir|يفتح
closed|adj|fermé|مغلق
close|v|fermer|يغلق
quick|adj|rapide|سريع
ready|adj|prêt|جاهز
right|adj|juste, correct ; droit (côté)|صحيح ؛ يمين
left|adj|gauche|يسار
sure|adj|sûr, certain|متأكد
tired|adj|fatigué|متعب
commit|v|valider (un changement) ; s’engager|يسجّل تغييرًا ؛ يلتزم
release|v|publier, livrer (une version) ; relâcher|يُصدر ؛ يُطلق
delay|v|retarder|يؤخّر
orange|adj|orange (couleur)|برتقالي
face|v|faire face à|يواجه
dress|v|s’habiller|يرتدي ملابسه
document|v|documenter|يوثّق
code|v|coder, programmer|يبرمج
hand|v|donner, passer (de la main à la main)|يناول
head|v|se diriger (vers)|يتّجه
map|v|faire correspondre ; cartographier|يطابق ؛ يرسم خريطة
calm|v|calmer|يهدّئ
door|n|porte|باب
window|n|fenêtre|نافذة
pillow|n|oreiller|وسادة
blanket|n|couverture|بطانية
mirror|n|miroir|مرآة
lamp|n|lampe|مصباح
ceiling|n|plafond|سقف
wall|n|mur|جدار
bathroom|n|salle de bains|حمّام
fridge|n|réfrigérateur|ثلاجة
oven|n|four|فرن
sink|n|évier|حوض
towel|n|serviette|منشفة
soap|n|savon|صابون
stairs|n|escaliers|درج
bread|n|pain|خبز
rice|n|riz|أرز
egg|n|œuf|بيضة
cheese|n|fromage|جبن
meat|n|viande|لحم
potato|n|pomme de terre|بطاطا
tomato|n|tomate|طماطم
onion|n|oignon|بصل
carrot|n|carotte|جزر
banana|n|banane|موز
orange|n|orange|برتقال
strawberry|n|fraise|فراولة
salt|n|sel|ملح
sugar|n|sucre|سكر
breakfast|n|petit-déjeuner|فطور
car|n|voiture|سيارة
road|n|route|طريق
bridge|n|pont|جسر
traffic|n|circulation|حركة المرور
driver|n|conducteur|سائق
passenger|n|passager|راكب
seat|n|siège|مقعد
delay|n|retard|تأخير
departure|n|départ|مغادرة
arrival|n|arrivée|وصول
map|n|carte|خريطة
manager|n|responsable|مدير
customer|n|client|عميل
team|n|équipe|فريق
task|n|tâche|مهمة
document|n|document|مستند
contract|n|contrat|عقد
priority|n|priorité|أولوية
decision|n|décision|قرار
solution|n|solution|حلّ
approval|n|approbation|موافقة
server|n|serveur|خادم
folder|n|dossier|مجلد
code|n|code|شفرة برمجية
branch|n|branche Git|فرع
commit|n|commit|تسجيل تغيير
deployment|n|déploiement|نشر
release|n|version livrée|إصدار
environment|n|environnement|بيئة
permission|n|autorisation|إذن
password|n|mot de passe|كلمة مرور
account|n|compte|حساب
endpoint|n|point de terminaison API|نقطة نهاية
response|n|réponse|استجابة
friend|n|ami|صديق
family|n|famille|عائلة
neighbor|n|voisin|جار
neighbour|n|voisin|جار
doctor|n|médecin|طبيب
hospital|n|hôpital|مستشفى
price|n|prix|سعر
money|n|argent|مال
wallet|n|portefeuille|محفظة
receipt|n|reçu|إيصال
weather|n|météo|طقس
sun|n|soleil|شمس
head|n|tête|رأس
eye|n|œil|عين
ear|n|oreille|أذن
nose|n|nez|أنف
mouth|n|bouche|فم
hand|n|main|يد
arm|n|bras|ذراع
leg|n|jambe|ساق
foot|n|pied|قدم
heart|n|cœur|قلب
hair|n|cheveux|شعر
face|n|visage|وجه
back|adv|en retour ; de retour|رجوعًا ؛ عائدًا
back|n|dos|ظهر
shoulder|n|épaule|كتف
finger|n|doigt|إصبع
shirt|n|chemise|قميص
trousers|n|pantalon|سروال
jeans|n|jean|جينز
jacket|n|veste|سترة
coat|n|manteau|معطف
dress|n|robe|فستان
hat|n|chapeau|قبعة
sock|n|chaussette|جورب
glove|n|gant|قفاز
scarf|n|écharpe|وشاح
belt|n|ceinture|حزام
mountain|n|montagne|جبل
river|n|rivière|نهر
village|n|village|قرية
country|n|pays|بلد
market|n|marché|سوق
streetlight|n|réverbère|مصباح شارع
happy|adj|heureux|سعيد
sad|adj|triste|حزين
angry|adj|en colère|غاضب
surprised|adj|surpris|متفاجئ
excited|adj|enthousiaste|متحمس
calm|adj|calme|هادئ
confused|adj|perdu / confus|مرتبك
confident|adj|confiant|واثق
proud|adj|fier|فخور
afraid|adj|effrayé|خائف
useful|adj|utile|مفيد
daily|adj|quotidien|يومي
english|adj|anglais|إنجليزي
german|adj|allemand|ألماني
spanish|adj|espagnol|إسباني
born|adj|né (I was born = je suis né)|مولود (I was born = وُلدتُ)
open-source|adj|à code ouvert, libre|مفتوح المصدر
accountant|n|comptable|محاسب
afternoon|n|après-midi|بعد الظهر
airport|n|aéroport|مطار
answer|n|réponse|جواب
answer|v|répondre|يجيب
api|n|API (interface de programmation)|واجهة برمجية
app|n|appli, application|تطبيق
apple|n|pomme|تفاحة
bag|n|sac|حقيبة
bank|n|banque|بنك
bank|n|rive (d’un fleuve)|ضفة (نهر)
bar|n|bar ; barre|حانة ؛ شريط
beach|n|plage|شاطئ
bed|n|lit|سرير
book|n|livre|كتاب
boss|n|chef, patron|مدير، رئيس
break|n|pause|استراحة
brother|n|frère|أخ
bug|n|bug, bogue|خطأ برمجي
bus|n|bus|حافلة
call|n|appel|اتصال، مكالمة
card|n|carte|بطاقة
cat|n|chat|قطة
cause|n|cause|سبب
check|n|vérification|فحص
chicken|n|poulet|دجاج
child|n|enfant|طفل
cinema|n|cinéma|سينما
city|n|ville|مدينة
client|n|client|عميل
cloud|n|nuage|سحابة
co-worker|n|collègue|زميل عمل
coworker|n|collègue|زميل عمل
coffee|n|café|قهوة
colleague|n|collègue|زميل
course|n|cours (of course = bien sûr)|دورة (of course = بالطبع)
credit|n|crédit (credit card = carte bancaire)|ائتمان (credit card = بطاقة ائتمان)
croissant|n|croissant|كرواسون
database|n|base de données|قاعدة بيانات
day|n|jour, journée|يوم
dinner|n|dîner|عشاء
drink|n|boisson|مشروب
email|n|e-mail|بريد إلكتروني
engineer|n|ingénieur|مهندس
error|n|erreur|خطأ
evening|n|soir, soirée|مساء
file|n|fichier|ملف
fish|n|poisson|سمك
fix|n|correctif|إصلاح
flight|n|vol (en avion)|رحلة جوية
floor|n|étage ; sol|طابق ؛ أرضية
football|n|football|كرة القدم
form|n|formulaire|استمارة
friday|n|vendredi|الجمعة
glass|n|verre|كأس
help|n|aide|مساعدة
holiday|n|vacances ; jour férié|عطلة
home|n|maison, chez soi|البيت
hotel|n|hôtel|فندق
hour|n|heure (durée)|ساعة
information|n|information, renseignements (toujours au singulier)|معلومات
job|n|travail, emploi|وظيفة
july|n|juillet|يوليو
kitchen|n|cuisine|مطبخ
laptop|n|ordinateur portable|حاسوب محمول
login|n|connexion, identifiant|تسجيل الدخول
log|n|journal (informatique)|سجل
luggage|n|bagages (toujours au singulier)|أمتعة
machine|n|machine, ordinateur|آلة، جهاز
menu|n|menu, carte|قائمة الطعام
metro|n|métro|مترو
milk|n|lait|حليب
minute|n|minute|دقيقة
moment|n|moment|لحظة
monday|n|lundi|الاثنين
month|n|mois|شهر
morning|n|matin|صباح
museum|n|musée|متحف
music|n|musique|موسيقى
name|n|nom|اسم
need|n|besoin|حاجة
night|n|nuit|ليلة
noise|n|bruit|ضجيج
nurse|n|infirmier, infirmière|ممرض
o'clock|adv|heure pile (nine o’clock = neuf heures)|تمام الساعة
office|n|bureau|مكتب
offer|n|offre|عرض
offer|v|proposer, offrir|يعرض
page|n|page|صفحة
parent|n|parent (père ou mère)|والد، والدة
passport|n|passeport|جواز سفر
payment|n|paiement|دفع
people|n|les gens, personnes|ناس
pharmacy|n|pharmacie|صيدلية
phone|n|téléphone|هاتف
piece|n|morceau|قطعة
plane|n|avion|طائرة
pound|n|livre (monnaie britannique)|جنيه
problem|n|problème|مشكلة
project|n|projet|مشروع
rain|n|pluie|مطر
rain|v|pleuvoir|تمطر
report|n|rapport|تقرير
report|v|signaler|يبلّغ
request|n|demande, requête|طلب
reservation|n|réservation|حجز
restaurant|n|restaurant|مطعم
return|v|revenir ; rendre|يعود ؛ يعيد
return|n|retour (a return ticket = un aller-retour)|عودة (تذكرة ذهاب وعودة)
room|n|chambre, pièce, salle|غرفة
saturday|n|samedi|السبت
school|n|école|مدرسة
screenshot|n|capture d’écran|لقطة شاشة
script|n|script|سكربت (برنامج صغير)
shop|n|magasin|متجر
sister|n|sœur|أخت
start|n|début|بداية
station|n|gare, station|محطة
status|n|statut, état|حالة
store|n|magasin|متجر
street|n|rue|شارع
subway|n|métro (américain)|مترو الأنفاق
suitcase|n|valise|حقيبة سفر
sunday|n|dimanche|الأحد
table|n|table|طاولة
tea|n|thé|شاي
teacher|n|professeur|معلم
test|n|test|اختبار
thursday|n|jeudi|الخميس
time|n|temps ; heure|وقت
tool|n|outil|أداة
town|n|ville (petite)|بلدة
train|n|train|قطار
tuesday|n|mardi|الثلاثاء
tv|n|télé|تلفاز
umbrella|n|parapluie|مظلة
underground|n|métro (britannique)|مترو الأنفاق
update|n|mise à jour ; nouvelles|تحديث ؛ مستجدات
user|n|utilisateur|مستخدم
vacation|n|vacances (américain)|عطلة
version|n|version|نسخة، إصدار
visit|v|visiter, rendre visite|يزور
visit|n|visite|زيارة
watch|n|montre|ساعة يد
water|n|eau|ماء
week|n|semaine|أسبوع
weekend|n|week-end|عطلة نهاية الأسبوع
wife|n|femme, épouse|زوجة
work|n|travail|عمل
year|n|an, année|سنة
like|prep|comme|مثل
follow-up|n|suivi, relance|متابعة
agree|v|être d’accord|يوافق
block|v|bloquer|يعيق، يحظر
arrive|v|arriver|يصل
cause|v|causer|يسبّب
choose|v|choisir|يختار
cook|v|cuisiner|يطبخ
cost|v|coûter|يكلّف
depend|v|dépendre|يعتمد
drive|v|conduire|يقود
explain|v|expliquer|يشرح
figure|v|figure out = comprendre, trouver la solution|figure out = يفهم، يجد الحل
fill|v|remplir (fill in = remplir un formulaire)|يملأ
fly|v|voler, prendre l’avion|يطير، يسافر جوًّا
follow|v|suivre (follow up = relancer)|يتبع (follow up = يتابع)
hang|v|accrocher (hang out = passer du temps ensemble)|يعلّق (hang out = يقضي وقتًا مع)
happen|v|arriver, se passer|يحدث
keep|v|garder ; continuer|يحتفظ ؛ يستمر
lose|v|perdre|يفقد
love|v|aimer, adorer|يحب
migrate|v|migrer (des données)|ينقل (بيانات)، يهاجر
miss|v|rater, manquer|يفوّت ؛ يشتاق
play|v|jouer|يلعب
post|v|publier (keep you posted = te tenir au courant)|ينشر (keep you posted = أُبقيك على اطلاع)
raise|v|lever ; soulever (un problème)|يرفع ؛ يثير (مشكلة)
receive|v|recevoir|يستلم
repeat|v|répéter|يكرّر
reserve|v|réserver|يحجز
ring|v|sonner|يرنّ
show|v|montrer|يُري، يعرض
suspect|v|soupçonner|يشكّ
talk|v|parler, discuter|يتحدث
travel|v|voyager|يسافر
worry|v|s’inquiéter|يقلق
anna|name|prénom|اسم علم
paul|name|prénom|اسم علم
sam|name|prénom|اسم علم
martin|name|nom de famille|اسم عائلة
smith|name|nom de famille|اسم عائلة
mrs|name|Mme (femme mariée)|السيدة
ms|name|Mme (sans préciser si elle est mariée)|السيدة
edinburgh|name|Édimbourg|إدنبرة
france|name|France|فرنسا
italy|name|Italie|إيطاليا
london|name|Londres|لندن
lyon|name|Lyon|ليون
morocco|name|Maroc|المغرب
paris|name|Paris|باريس
scotland|name|Écosse|اسكتلندا
spain|name|Espagne|إسبانيا
york|name|New York (ville)|نيويورك
renault|name|Renault (entreprise)|رونو (شركة)
half|n|moitié|نصف
dance|v|danser|يرقص
dance|n|danse|رقص
chance|n|chance, occasion|فرصة
bath|n|bain|حمّام (استحمام)
student|n|étudiant, élève|طالب
mobile|n|téléphone portable|هاتف محمول
garage|n|garage|مرأب
vitamin|n|vitamine|فيتامين
privacy|n|vie privée, confidentialité|خصوصية
leisure|n|loisirs, temps libre|وقت الفراغ
downtown|adv|en centre-ville|في وسط المدينة
hi|int|salut|مرحبًا
alex|name|Alex (prénom)|أليكس (اسم)
couldn't|aux|ne pouvait pas, n’a pas pu (could not)|لم يستطع
while|conj|pendant que|بينما
finally|adv|finalement, enfin|أخيرًا
sign|v|signer ; sign in = se connecter|يوقّع ؛ يسجّل الدخول
roll|v|rouler ; roll back = revenir en arrière|يتدحرج ؛ يتراجع عن
disappear|v|disparaître|يختفي
teammate|n|coéquipier, collègue d’équipe|زميل في الفريق
review|v|relire, vérifier|يراجع
review|n|relecture, revue|مراجعة
stand-up|n|point d’équipe quotidien (réunion debout)|اجتماع يومي قصير
others|pron|les autres, d’autres|الآخرون
application|n|application ; candidature|تطبيق ؛ طلب توظيف
notice|v|remarquer|يلاحظ
recent|adj|récent|حديث
confirm|v|confirmer|يؤكّد
prepare|v|préparer|يحضّر
message|n|message|رسالة
over|prep|au-dessus de ; plus de|فوق ؛ أكثر من
over|adv|là-bas (over there) ; terminé|هناك ؛ انتهى
someone|pron|quelqu’un|شخص ما
root|n|racine|جذر
trade-off|n|compromis, arbitrage|موازنة
between|prep|entre|بين
speed|n|vitesse|سرعة
quality|n|qualité|جودة
either|det|l’un ou l’autre ; non plus|أيّ من الاثنين ؛ أيضًا (في النفي)
neither|det|ni l’un ni l’autre|لا هذا ولا ذاك
after|prep|après|بعد
class|n|cours, classe|صف، درس
sport|n|sport|رياضة
number|n|numéro ; nombre|رقم ؛ عدد
idea|n|idée|فكرة
question|n|question|سؤال
photo|n|photo|صورة
film|n|film|فيلم
screen|n|écran|شاشة
short|adj|court|قصير
risk|n|risque|خطر
claim|n|affirmation ; réclamation|ادعاء ؛ مطالبة
data|n|données|بيانات
clearly|adv|clairement|بوضوح
investigate|v|examiner, enquêter sur|يفحص، يحقّق في
suggest|v|proposer, suggérer|يقترح
prioritize|v|traiter en priorité, hiérarchiser|يعطي الأولوية لـ
mitigate|v|atténuer, limiter (un risque)|يخفّف، يحدّ من
substantiate|v|étayer, justifier par des preuves|يدعم بالأدلة
articulate|v|formuler clairement, exprimer|يعبّر بوضوح عن
person|n|personne|شخص
easy|adj|facile|سهل
different|adj|différent|مختلف
reliable|adj|fiable|موثوق
complex|adj|complexe|معقّد
scalable|adj|évolutif, qui supporte la montée en charge|قابل للتوسّع
feasible|adj|réalisable, faisable|قابل للتنفيذ
ambiguous|adj|ambigu|ملتبس، غامض
nuanced|adj|nuancé|دقيق، متوازن
often|adv|souvent|كثيرًا، غالبًا
probably|adv|probablement|على الأرجح
consistently|adv|de façon constante, régulièrement|باستمرار، بانتظام
roughly|adv|à peu près, environ|تقريبًا
inadvertently|adv|par inadvertance, sans le vouloir|عن غير قصد
consequently|adv|par conséquent|وبالتالي
notwithstanding|prep|malgré, nonobstant|على الرغم من
because|conj|parce que|لأنّ
if|conj|si|إذا
however|conj|cependant, toutefois|ومع ذلك
although|conj|bien que, même si|رغم أنّ
nevertheless|conj|néanmoins|مع ذلك
`;

// ---------- base : glossaire, puis verbes, puis fiches de vocabulaire ----------
const BASE = {};
const addSense = (lemma, s) => { (BASE[lemma] = BASE[lemma] || []).push(s); };
for (const line of RAW.trim().split('\n')) { const [w, pos, fr, ar] = line.split('|'); addSense(w, { pos, fr, ar }); }
for (const v of VB.VERBS) { if (!(BASE[v.base] || []).some(s => s.pos === 'v')) (BASE[v.base] = BASE[v.base] || []).unshift({ pos: v.base === 'be' || v.base === 'have' || v.base === 'do' ? 'v' : 'v', fr: v.fr, ar: v.ar, verb: v.base }); }
const LXPOS = { actually: 'adv', currently: 'adv', eventually: 'adv', available: 'adj', busy: 'adj', issue: 'n', deadline: 'n', meeting: 'n', feedback: 'n', update: 'n', bill: 'n', platform: 'n', ticket: 'n', appointment: 'n', library: 'n' };
for (const e of LX.ENTRIES) {
  const key = e.w.toLowerCase();
  if (/\s/.test(key)) continue;
  const pos = LXPOS[key] || 'v';
  // La fiche de vocabulaire, plus précise, remplace le sens général de même nature.
  BASE[key] = (BASE[key] || []).filter(x => x.pos !== pos);
  e.senses.forEach(s => BASE[key].unshift({ pos, fr: s.fr, ar: s.ar, lex: s.id, entry: e.id }));
  BASE[key].sort((x, y) => (x.lex ? 0 : 1) - (y.lex ? 0 : 1));
  const lexed = BASE[key].filter(x => x.lex).sort((x, y) => e.senses.findIndex(z => z.id === x.lex) - e.senses.findIndex(z => z.id === y.lex));
  BASE[key] = lexed.concat(BASE[key].filter(x => !x.lex));
}
// Vocabulaire illustré : le nom montré en image porte sa fiche (watch = la montre ; le verbe « regarder » reste à part).
for (const p of PX.CARDS) {
  if (!PX.shown(p)) continue;
  const list = BASE[p.lemma] = BASE[p.lemma] || [];
  let n = list.find(x => x.pos === 'n' && !x.lex);
  if (!n) { n = { pos: 'n', fr: p.fr, ar: p.ar }; list.unshift(n); }
  if (p.lemma === p.en) { n.fr = p.fr; n.ar = p.ar; }
  n.pic = p.id;
}
// Les sens venus du vocabulaire (plus précis) passent devant un sens identique du glossaire.
const isVerb = l => (BASE[l] || []).some(s => s.pos === 'v');
const isNoun = l => (BASE[l] || []).some(s => s.pos === 'n');
const isAdj = l => (BASE[l] || []).some(s => s.pos === 'adj');

// ---------- formes ----------
const FORM = {
  base: ['', ''], s3: ['3ᵉ personne du présent (he, she, it : verbe + s)', 'المضارع مع he / she / it (فعل + s)'], pl: ['pluriel', 'جمع'],
  past: ['prétérit (passé simple)', 'الماضي البسيط'], pp: ['participe passé', 'اسم المفعول (التصريف الثالث)'], pastpp: ['prétérit ou participe passé (même forme)', 'الماضي أو التصريف الثالث (نفس الصيغة)'],
  ing: ['forme en -ing', 'صيغة ‎-ing'], comp: ['comparatif (plus …)', 'صيغة المقارنة (أكثر …)'], sup: ['superlatif (le plus …)', 'صيغة التفضيل (الأكثر …)'],
  pres: ['présent', 'المضارع'], wrong: ['forme incorrecte, mise exprès dans un exercice', 'صيغة خاطئة وُضعت عمدًا في تمرين']
};
const IRR = {}; // forme → [[lemme, étiquette]]
const irr = (form, lemma, tag) => { (IRR[form] = IRR[form] || []).push([lemma, tag]); };
for (const v of VB.VERBS) {
  const pasts = v.past.split(' / '), pps = v.pp.split(' / ');
  const reg = pasts.length === 1 && pps.length === 1 && pasts[0] === pps[0] && /ed$/.test(pasts[0]) && !v.irregular;
  if (reg) continue;
  for (const p of pasts) irr(p, v.base, pps.includes(p) ? 'pastpp' : 'past');
  for (const p of pps) if (!pasts.includes(p)) irr(p, v.base, 'pp');
}
[['am', 'be', 'pres'], ['is', 'be', 'pres'], ['are', 'be', 'pres'], ['has', 'have', 's3'], ['does', 'do', 's3'], ['goes', 'go', 's3'],
  ['children', 'child', 'pl'], ['feet', 'foot', 'pl'], ['committed', 'commit', 'pastpp'], ['committing', 'commit', 'ing'], ['mapped', 'map', 'pastpp'], ['mapping', 'map', 'ing'], ['people', 'people', 'base'], ['flew', 'fly', 'past'], ['flown', 'fly', 'pp'], ['rang', 'ring', 'past'], ['rung', 'ring', 'pp'],
  ['kept', 'keep', 'pastpp'], ['heard', 'hear', 'pastpp'], ['caught', 'catch', 'pastpp'], ['drove', 'drive', 'past'], ['driven', 'drive', 'pp'],
  ['chose', 'choose', 'past'], ['chosen', 'choose', 'pp'], ['lost', 'lose', 'pastpp'], ['cost', 'cost', 'pastpp'], ['gotten', 'get', 'pp'],
  ['better', 'good', 'comp'], ['better', 'well', 'comp'], ['best', 'good', 'sup'], ['bigger', 'big', 'comp'], ['cheaper', 'cheap', 'comp'], ['faster', 'fast', 'comp'],
  ['nearest', 'near', 'sup'], ['travelled', 'travel', 'pastpp'], ['cancelled', 'cancel', 'pastpp'], ['cancelling', 'cancel', 'ing'], ['canceling', 'cancel', 'ing'], ['winning', 'win', 'ing'], ['planning', 'plan', 'ing'], ['stopping', 'stop', 'ing'], ['cutting', 'cut', 'ing'], ['forgetting', 'forget', 'ing'], ['rode', 'ride', 'past'], ['ridden', 'ride', 'pp'], ['sat', 'sit', 'pastpp'], ['sitting', 'sit', 'ing'], ['putting', 'put', 'ing'], ['bigs', 'big', 'wrong'], ['buyed', 'buy', 'wrong'], ['wives', 'wife', 'pl'], ['travelling', 'travel', 'ing'], ['traveling', 'travel', 'ing']
].forEach(x => irr(x[0], x[1], x[2]));
const RIGHT = { bigs: 'big (un adjectif ne prend jamais de s)', buyed: 'bought (verbe irrégulier)' };

const CONTR = {
  "i'm": ['I am', 'je suis', 'أنا (أكون)', 'am'], "i'll": ['I will', 'je … (futur) : I’ll call = j’appellerai', 'سوف … (أنا)', 'will'], "i'd": ['I would', 'je …rais : I’d like = je voudrais', 'أودّ / كنتُ سـ…', 'would'],
  "i've": ['I have', 'j’ai … (present perfect)', 'لقد … (أنا)', 'have'], "it's": ['it is', 'c’est, il est', 'إنه، هو', 'is'], "that's": ['that is', 'c’est', 'ذلك هو', 'is'],
  "she's": ['she is', 'elle est', 'هي (تكون)', 'is'], "he's": ['he is', 'il est', 'هو (يكون)', 'is'], "you're": ['you are', 'tu es, vous êtes', 'أنتَ (تكون)', 'are'],
  "we're": ['we are', 'nous sommes', 'نحن (نكون)', 'are'], "they're": ['they are', 'ils sont', 'هم (يكونون)', 'are'], "we've": ['we have', 'nous avons … (present perfect)', 'لقد … (نحن)', 'have'],
  "there's": ['there is', 'il y a', 'يوجد', 'is'], "what's": ['what is', 'qu’est-ce que c’est, quel est', 'ما هو', 'is'],
  "don't": ['do not', 'ne … pas (présent)', 'لا (نفي المضارع)', 'do'], "doesn't": ['does not', 'ne … pas (présent, he / she / it)', 'لا (نفي المضارع مع he / she / it)', 'does'],
  "didn't": ['did not', 'ne … pas (passé)', 'لم (نفي الماضي)', 'did'], "can't": ['cannot', 'ne peut pas, ne peux pas', 'لا يستطيع', 'can'], "mustn't": ['must not', 'ne doit pas (interdit)', 'يجب ألّا', 'must'],
  "isn't": ['is not', 'n’est pas', 'ليس', 'is'], "aren't": ['are not', 'ne sont pas', 'ليسوا', 'are'], "wasn't": ['was not', 'n’était pas', 'لم يكن', 'was'], "won't": ['will not', 'ne … pas (futur)', 'لن', 'will'],
  "let's": ['let us', 'allons…, faisons… (pour proposer)', 'هيا بنا', 'let']
};
const NOTE = {
  read: ['Même écriture, deux sons : « rîd » au présent, « rèd » au passé.', 'نفس الكتابة ونطقان: «ريد» في المضارع و«رَد» في الماضي.'],
  live: ['Verbe (habiter) : « liv ». Adjectif (en direct) : « laïv ».', 'الفعل (يسكن): «لِڤ». الصفة (مباشر): «لايڤ».'],
  information: ['Jamais de s : some information, pas « informations ».', 'لا تُجمع أبدًا: some information.'],
  luggage: ['Jamais de s : my luggage, pas « luggages ».', 'لا تُجمع أبدًا: my luggage.'],
  people: ['Déjà pluriel : people are, pas « people is ».', 'هي جمع أصلًا: people are.']
};

const norm = w => String(w || '').toLowerCase().replace(/[‘’]/g, "'").replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
// Toutes les lectures possibles d'une forme : [{ lemma, tag }]
function analyse(word) {
  const w = norm(word), out = [], seen = new Set();
  const push = (lemma, tag) => { const k = lemma + '/' + tag; if (BASE[lemma] && !seen.has(k)) { seen.add(k); out.push({ lemma, tag }); } };
  if (!w) return out;
  for (const [l, t] of IRR[w] || []) push(l, t);
  if (BASE[w] && !(IRR[w] || []).some(x => x[1] === 'wrong')) push(w, 'base');
  const tryV = (c, tag) => { if (isVerb(c)) push(c, tag); };
  if (/ing$/.test(w) && w.length > 4) { const s = w.slice(0, -3); tryV(s, 'ing'); tryV(s + 'e', 'ing'); if (s.length > 2 && s[s.length - 1] === s[s.length - 2]) tryV(s.slice(0, -1), 'ing'); }
  if (/ed$/.test(w) && w.length > 3) { const s = w.slice(0, -2); tryV(s, 'pastpp'); tryV(w.slice(0, -1), 'pastpp'); if (/ied$/.test(w)) tryV(w.slice(0, -3) + 'y', 'pastpp'); if (s.length > 2 && s[s.length - 1] === s[s.length - 2]) tryV(s.slice(0, -1), 'pastpp'); }
  if (/s$/.test(w) && w.length > 2 && !/ss$/.test(w)) {
    const cands = [w.slice(0, -1)]; if (/es$/.test(w)) cands.push(w.slice(0, -2)); if (/ies$/.test(w)) cands.push(w.slice(0, -3) + 'y');
    for (const c of cands) { if (isNoun(c)) push(c, 'pl'); if (isVerb(c)) push(c, 's3'); }
  }
  return out;
}

// ---------- la phrase : mots et constructions ----------
const WORD = /[A-Za-z0-9]+(?:[’'-][A-Za-z0-9]+)*/g;
function tokens(text) { const out = []; let m; WORD.lastIndex = 0; while ((m = WORD.exec(String(text || '')))) out.push({ w: m[0], n: norm(m[0]), at: m.index }); return out; }
const BE_PRES = new Set(['am', 'is', 'are']), BE_PAST = new Set(['was', 'were']), BE = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been']);
const MODAL = new Set(['can', 'could', 'should', 'must', 'may', 'would', 'will', 'cannot']);
const SKIP = new Set(['not', 'already', 'just', 'never', 'ever', 'always', 'also', 'usually', 'really', 'still', 'only', 'currently', 'eventually', 'actually', 'sometimes']);
const SUBJ = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your', 'his', 'her', 'our', 'their', 'the', 'this', 'that', 'anything', 'everything']);
const C = {
  pastcont: ['Past continuous', 'was / were + verbe en -ing : une action en cours à un moment du passé.', 'الماضي المستمر (was / were + فعل ‎-ing): حدث كان جاريًا في لحظة من الماضي.'],
  prescont: ['Present continuous', 'am / is / are + verbe en -ing : une action en cours maintenant, ou prévue.', 'المضارع المستمر (am / is / are + فعل ‎-ing): حدث يجري الآن أو مخطط له.'],
  presperf: ['Present perfect', 'have / has + participe passé : un fait passé qui compte encore maintenant, sans date précise.', 'المضارع التام (have / has + التصريف الثالث): حدث مضى وما زال أثره قائمًا، بلا تاريخ محدد.'],
  pastperf: ['Past perfect', 'had + participe passé : une action terminée avant une autre action passée.', 'الماضي التام (had + التصريف الثالث): حدث انتهى قبل حدث ماضٍ آخر.'],
  will: ['Futur avec will', 'will + verbe à la base : une décision prise à l’instant, une promesse, une prévision.', 'المستقبل بـ will + الفعل المجرد: قرار لحظي أو وعد أو توقّع.'],
  going: ['Futur avec be going to', 'be going to + verbe : quelque chose de déjà prévu ou décidé.', 'be going to + فعل: أمر مقرَّر أو مخطط له مسبقًا.'],
  usedto: ['Used to', 'used to + verbe : une habitude du passé, qui n’existe plus.', 'used to + فعل: عادة في الماضي لم تعد موجودة.'],
  modal: ['Verbe modal', 'Après can, could, should, must, may, would : le verbe reste à la base, sans to et sans s.', 'بعد can / could / should / must / may / would يبقى الفعل مجردًا، بلا to وبلا s.'],
  doq: ['Auxiliaire do', 'do / does / did sert à poser la question ou à faire la négation ; le verbe qui suit reste à la base.', 'do / does / did يُستعمل للسؤال والنفي، والفعل بعده يبقى مجردًا.'],
  inf: ['Infinitif', 'to + verbe à la base : ici « to » ne veut pas dire « à », il annonce le verbe.', 'to + الفعل المجرد: هنا to لا تعني «إلى»، بل تسبق المصدر.'],
  thereis: ['There is / there are', 'there is (un seul) / there are (plusieurs) : il y a.', 'there is (للمفرد) / there are (للجمع): يوجد.'],
  past: ['Past simple', 'Une action terminée, à un moment précis du passé.', 'الماضي البسيط: حدث انتهى في وقت محدد من الماضي.'],
  s3: ['Présent, 3ᵉ personne', 'Avec he, she, it (ou un nom au singulier), le verbe prend un s au présent.', 'مع he / she / it (أو اسم مفرد) يأخذ الفعل s في المضارع.'],
  passive: ['Be + participe passé', 'be + participe passé : on dit ce qui est fait au sujet, ou son état (The bug is fixed = le bug est corrigé).', 'be + التصريف الثالث: ما وقع على الفاعل أو حالته (The bug is fixed = تم إصلاح الخطأ).'],
  havegot: ['Have got', 'have got = avoir (posséder). Ce n’est pas un passé : I have got a car = j’ai une voiture.', 'have got = يملك، عنده. ليست صيغة ماضٍ: I have got a car = عندي سيارة.'],
  haveto: ['Have to', 'have to + verbe : devoir, être obligé de.', 'have to + فعل: يجب، مضطر إلى.']
};
const hasTag = (n, tags) => analyse(n).some(a => tags.includes(a.tag));
const baseVerb = n => analyse(n).some(a => a.tag === 'base' && isVerb(a.lemma));
function constructions(text) {
  const T = tokens(text), N = [], question = /\?\s*$/.test(String(text).trim());
  T.forEach((t, i) => { const c = CONTR[t.n]; if (c) { const first = c[0].split(' ')[0].toLowerCase(); if (first !== c[3] && !/^(do|does|did|can|cannot|must|is|are|was|will)$/.test(first)) N.push({ n: first, i, hidden: true }); N.push({ n: c[3], i }); if (/n't$/.test(t.n) || t.n === "can't") N.push({ n: 'not', i, hidden: true }); } else N.push({ n: t.n, i }); });
  const out = [], used = new Set();
  const next = (j, invert) => { let k = j + 1, sub = 0; while (N[k] && (SKIP.has(N[k].n) || (invert && sub < 3 && !baseVerb(N[k].n) && !hasTag(N[k].n, ['ing', 'pp', 'pastpp']) ) && (sub++, true))) k++; return k; };
  const nextQ = j => { let k = j + 1; while (N[k] && SKIP.has(N[k].n)) k++; if (N[k] && SUBJ.has(N[k].n)) { k++; while (N[k] && !baseVerb(N[k].n) && !hasTag(N[k].n, ['ing', 'pp', 'pastpp']) && k - j < 5) k++; while (N[k] && SKIP.has(N[k].n)) k++; } return k; };
  const add = (id, idx) => { const span = [...new Set(idx.map(k => N[k].i))].sort((a, b) => a - b); const key = id + ':' + span.join(','); if (used.has(key)) return; used.add(key); out.push({ id, name: C[id][0], fr: C[id][1], ar: C[id][2], span, text: span.map(i => T[i].w).join(' ') }); };
  const follow = j => (question || j === 0 || (j === 1 && N[0].hidden)) ? nextQ(j) : next(j);
  for (let j = 0; j < N.length; j++) {
    const n = N[j].n, prev = j > 0 ? N[j - 1].n : '';
    if (BE.has(n)) {
      const k = follow(j), x = N[k] && N[k].n;
      if (prev === 'there') add('thereis', [j - 1, j]);
      if (x === 'going' && N[k + 1] && N[k + 1].n === 'to' && N[k + 2] && baseVerb(N[k + 2].n)) add('going', [j, k, k + 1, k + 2]);
      else if (x && hasTag(x, ['ing']) && !['morning', 'evening', 'meeting', 'nothing', 'something', 'anything', 'everything'].includes(x)) add(BE_PAST.has(n) ? 'pastcont' : 'prescont', [j, k]);
      else if (x && hasTag(x, ['pp', 'pastpp']) && !isAdj(x) && x !== 'born' && k === j + 1) add('passive', [j, k]);
    } else if (n === 'have' || n === 'has' || n === 'had') {
      const k = follow(j), x = N[k] && N[k].n;
      if (N[j + 1] && N[j + 1].n === 'to' && N[j + 2] && baseVerb(N[j + 2].n)) add('haveto', [j, j + 1, j + 2]);
      else if (x === 'got' && n !== 'had') add('havegot', [j, k]);
      else if (x && hasTag(x, ['pp', 'pastpp']) && k !== j) add(n === 'had' ? 'pastperf' : 'presperf', [j, k]);
    } else if (n === 'will') { const k = follow(j); if (N[k] && baseVerb(N[k].n)) add('will', [j, k]); }
    else if (MODAL.has(n)) { const k = follow(j); if (N[k] && baseVerb(N[k].n)) add('modal', [j, k]); }
    else if (n === 'do' || n === 'does' || n === 'did') { const k = follow(j); if (N[k] && baseVerb(N[k].n) && k !== j) add('doq', [j, k]); }
    else if (n === 'used' && N[j + 1] && N[j + 1].n === 'to' && N[j + 2] && baseVerb(N[j + 2].n) && !BE.has(prev)) add('usedto', [j, j + 1, j + 2]);
    else if (n === 'to' && N[j + 1] && baseVerb(N[j + 1].n) && prev !== 'going' && prev !== 'used' && !['have', 'has', 'had'].includes(prev) && !['work', 'school', 'bed'].includes(N[j + 1].n)) add('inf', [j, j + 1]);
  }
  // prétérit seul et -s de la 3ᵉ personne : seulement si le mot n'est pris dans aucune construction
  const taken = new Set(out.flatMap(c => c.span));
  T.forEach((t, i) => {
    if (taken.has(i) || CONTR[t.n]) return;
    const an = analyse(t.n), prev = i > 0 ? T[i - 1].n : '';
    if (t.n === 'left') { if (['i', 'you', 'he', 'she', 'it', 'we', 'they'].includes(prev)) add('past', [N.findIndex(x => x.i === i && !x.hidden)]); return; }
    if (BE_PAST.has(t.n) || an.some(a => (a.tag === 'past' || a.tag === 'pastpp') && !isAdj(t.n)) && !['a', 'an', 'the', 'my', 'your'].includes(prev) && !(an.some(a => a.tag === 'base') && !BE_PAST.has(t.n) && !an.some(a => a.tag === 'past') && !(t.n === 'left' && ['i', 'you', 'he', 'she', 'it', 'we', 'they'].includes(prev)))) add('past', [N.findIndex(x => x.i === i && !x.hidden)]);
    else if (an.length && an.every(a => a.tag === 's3' || a.tag === 'pl') && an.some(a => a.tag === 's3') && ['he', 'she', 'it'].includes(prev)) add('s3', [N.findIndex(x => x.i === i && !x.hidden)]);
    else if ((t.n === 'has' || t.n === 'does' || t.n === 'goes') && ['he', 'she', 'it'].includes(prev)) add('s3', [N.findIndex(x => x.i === i && !x.hidden)]);
  });
  return { tokens: T, list: out.sort((a, b) => a.span[0] - b.span[0]) };
}

// ---------- un mot dans son contexte ----------
const DET = new Set(['a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'that', 'some', 'any', 'no', 'every', 'another']);
function lookup(word, sentence, index) {
  const w = norm(word), res = { word: String(word || '').replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ''), key: w, known: false, senses: [], others: [], role: null, pron: PR.pronounce(w), ipa: null, note: null };
  if (!w) return res;
  if (/^\d+$/.test(w)) return Object.assign(res, { known: true, lemma: w, pos: 'num', posName: POS.num, senses: [{ pos: 'num', fr: 'nombre', ar: 'عدد' }], form: 'base', formFr: '', formAr: '' });
  const ctx = sentence ? constructions(sentence) : { tokens: [], list: [] };
  let at = typeof index === 'number' ? index : ctx.tokens.findIndex(t => t.n === w);
  if (at >= 0 && ctx.tokens[at] && ctx.tokens[at].n !== w) at = ctx.tokens.findIndex(t => t.n === w);
  res.role = at >= 0 ? ctx.list.find(c => c.span.includes(at)) || null : null;
  if (CONTR[w]) { const c = CONTR[w]; return Object.assign(res, { known: true, lemma: c[0], pos: 'expr', posName: 'Forme contractée', senses: [{ pos: 'expr', fr: c[1], ar: c[2] }], form: 'contr', formFr: 'forme courte de ' + c[0], formAr: 'الصيغة المختصرة لـ ' + c[0] }); }
  let an = analyse(w);
  if (!an.length) return res;
  // Le contexte choisit entre les lectures possibles (nom ou verbe, prétérit ou participe).
  const prev = at > 0 ? ctx.tokens[at - 1].n : '', role = res.role && res.role.id;
  const want = ['pastcont', 'prescont', 'going'].includes(role) && an.some(a => a.tag === 'ing') ? a => a.tag === 'ing'
    : ['presperf', 'pastperf', 'passive'].includes(role) && an.some(a => a.tag === 'pp' || a.tag === 'pastpp') ? a => a.tag === 'pp' || a.tag === 'pastpp'
      : role === 'past' && an.some(a => a.tag === 'past' || a.tag === 'pastpp') ? a => a.tag === 'past' || a.tag === 'pastpp'
        : role === 's3' ? a => a.tag === 's3'
          : ['will', 'modal', 'doq', 'inf', 'usedto', 'haveto'].includes(role) && an.some(a => a.tag === 'base' && isVerb(a.lemma)) ? a => a.tag === 'base' && isVerb(a.lemma)
            : null;
  let sure = an.length === 1, best = an.find(a => a.tag === 'base' && !an.some(x => x.tag === 'wrong')) || an[0];
  if (want && an.some(want)) { best = an.find(want); sure = true; }
  const posOf = a => a.tag === 'pl' ? 'n' : ['s3', 'ing', 'past', 'pp', 'pastpp', 'pres'].includes(a.tag) ? 'v' : ['comp', 'sup'].includes(a.tag) ? 'adj' : null;
  let pos = posOf(best), senses = BASE[best.lemma].slice();
  if (!pos && best.tag === 'base' && new Set(senses.map(s => s.pos)).size > 1 && at >= 0) {
    // même écriture, plusieurs natures : work (nom ou verbe), to (préposition ou particule)…
    const nxt = ctx.tokens[at + 1] ? ctx.tokens[at + 1].n : '';
    if (prev === 'to' && ['work', 'school', 'bed'].includes(w)) { pos = 'n'; sure = true; }
    else if (w === 'like' && BE.has(prev)) { pos = 'prep'; sure = true; }
    else if (w === 'to') { pos = nxt && baseVerb(nxt) && !['work', 'school', 'bed'].includes(nxt) ? 'part' : 'prep'; sure = true; }
    else if (DET.has(prev) || ['of', 'at', 'in', 'on', 'for', 'with'].includes(prev) && senses.some(s => s.pos === 'n')) { pos = senses.some(s => s.pos === 'n') ? 'n' : senses.some(s => s.pos === 'adj') ? 'adj' : null; sure = !!pos; }
    else if ((SUBJ.has(prev) && !DET.has(prev) || MODAL.has(prev) || prev === 'to' || ['do', 'does', 'did', "don't", "doesn't", "didn't", "can't", "i'll", "let's"].includes(prev)) && senses.some(s => s.pos === 'v')) { pos = 'v'; sure = true; }
    else sure = false;
  }
  if (pos) { const mine = senses.filter(s => s.pos === pos); if (mine.length) { res.others = senses.filter(s => s.pos !== pos); senses = mine; } }
  // Plusieurs sens de même nature (bank, take, run) : la phrase source d'une fiche de vocabulaire tranche, sinon on les montre tous.
  if (senses.length > 1 && sentence) {
    const hit = senses.find(s => s.lex && LX.sense(s.lex) && norm(LX.sense(s.lex).ex[0]) === norm(sentence));
    if (hit) { res.others = res.others.concat(senses.filter(s => s !== hit)); senses = [hit]; }
  }
  const tag = role === 'havegot' && w === 'got' ? 'pp' : best.tag;
  const lemma = best.lemma, v = VB.VERBS.find(x => x.base === lemma && senses.some(s => s.pos === 'v'));
  const lexS = senses.find(s => s.lex), entry = lexS ? LX.entry(lexS.entry) : null;
  Object.assign(res, { known: true, lemma, pos: senses[0].pos, posName: POS[senses[0].pos] || '', senses, sure: sure && senses.length === 1, ambiguous: senses.length > 1,
    form: tag, formFr: FORM[tag][0], formAr: FORM[tag][1], verb: v ? v.base : null, lex: entry ? entry.id : null, lexSense: senses.length === 1 && lexS ? lexS.lex : null,
    ipa: entry && entry.ipa && w === entry.w.toLowerCase() ? entry.ipa : null, note: NOTE[lemma] || null, wrong: tag === 'wrong' ? RIGHT[w] : null,
    readings: an.length > 1 && !sure ? an.map(a => ({ lemma: a.lemma, form: FORM[a.tag][0] })) : null });
  // identifiant de carte : une fiche existante (sens de vocabulaire, verbe) plutôt qu'un doublon
  res.pic = senses.length === 1 && senses[0].pic ? senses[0].pic : null;
  res.card = res.lexSense ? 'lex:' + res.lexSense : res.pic ? 'pic:' + res.pic : v ? 'verb:' + v.base : 'word:' + lemma;
  return res;
}

// ---------- traductions connues de l'appli ----------
const PAIRS = new Map();
const pkey = t => String(t || '').toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
function addPair(en, fr, ar) { const k = pkey(en); if (!k || !fr) return; const old = PAIRS.get(k); if (!old) PAIRS.set(k, { en, fr, ar: ar || '' }); else if (!old.ar && ar) old.ar = ar; }
for (const e of LX.ENTRIES) { for (const s of e.senses) { addPair(s.ex[0], s.ex[1], s.ex[2]); for (const c of s.col || []) addPair(c[0], c[1], ''); } if (/\s/.test(e.w) && e.senses.length === 1) addPair(e.w, e.senses[0].fr, e.senses[0].ar); }
const translate = text => PAIRS.get(pkey(text)) || null;

// Une expression ou une phrase : traduction si elle est connue, constructions, prononciation, mots.
function explain(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim(), ctx = constructions(t);
  const words = ctx.tokens.map((tok, i) => { const r = lookup(tok.w, t, i); return { w: tok.w, i, known: r.known, fr: r.known ? r.senses[0].fr : '', ar: r.known ? r.senses[0].ar : '' }; });
  // Une expression qui a déjà sa fiche de vocabulaire garde cette fiche : pas de doublon.
  const e = LX.ENTRIES.find(x => /\s/.test(x.w) && x.senses.length === 1 && pkey(x.w) === pkey(t));
  return { text: t, tr: translate(t), list: ctx.list, words, pron: PR.pronounce(t), count: ctx.tokens.length, id: e ? 'lex:' + e.senses[0].id : 'phr:' + hash(pkey(t)), lex: e ? e.id : null };
}
function hash(s) { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); }

// La phrase qui contient la position donnée, dans un texte de plusieurs phrases.
function sentenceAt(text, offset) {
  const s = String(text || ''); let a = 0, b = s.length;
  for (let i = offset - 1; i >= 0; i--) if (/[.!?]/.test(s[i]) && /\s/.test(s[i + 1] || ' ')) { a = i + 1; break; }
  for (let i = offset; i < s.length; i++) if (/[.!?]/.test(s[i])) { b = i + 1; break; }
  return s.slice(a, b).trim();
}

// Le mot placé à la position donnée d'un texte : sa phrase, son rang dans cette phrase, ses bornes dans le texte.
function locate(text, offset) {
  const s = String(text || ''); let a = 0, b = s.length;
  for (let i = Math.min(offset, s.length) - 1; i >= 0; i--) if (/[.!?…]/.test(s[i]) && /\s/.test(s[i + 1] || ' ')) { a = i + 1; break; }
  for (let i = offset; i < s.length; i++) if (/[.!?…]/.test(s[i]) && /\s|$/.test(s[i + 1] || '')) { b = i + 1; break; }
  const raw = s.slice(a, b), lead = raw.length - raw.replace(/^\s+/, '').length, sentence = raw.trim();
  const T = tokens(sentence), rel = offset - a - lead;
  const index = T.findIndex(t => rel >= t.at && rel <= t.at + t.w.length);
  if (index < 0) return null;
  return { sentence, index, word: T[index].w, start: a + lead + T[index].at, end: a + lead + T[index].at + T[index].w.length };
}

const API = { locate, hash, C, POS, FORM, CONTR, BASE, analyse, tokens, constructions, lookup, explain, translate, addPair, sentenceAt, norm, pkey, size: () => Object.keys(BASE).length };
if (typeof module === 'object' && module.exports) module.exports = API; else root.Dict = API;
})(typeof self !== 'undefined' ? self : this);
