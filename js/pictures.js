/* Vocabulaire illustré : des objets en image, avec leur mot anglais, le français, l'arabe et deux phrases.
   Modèle : une carte = un SENS concret d'un mot (watch = la montre, pas le verbe « regarder »), relié à UNE image.
   CARDS : id stable, lemme, nature, pluriel, sens, thème, niveau proposé, image (fichier, texte alternatif, origine),
           exemples traduits, remarque, état de relecture.
   Images : illustrations générées fournies avec le pack V4 (img/vocab/*.webp, 512 × 512), aucune image tierce.
   Relecture : fiches relues une à une pour cette appli, mais par aucun locuteur natif arabophone ou anglophone. */
(function (root) {
'use strict';
const THEMES = {
  food: ['Alimentation', 'الطعام'], home: ['Maison', 'المنزل'], transport: ['Transports', 'النقل'], travel: ['Voyage', 'السفر'],
  clothing: ['Vêtements', 'الملابس'], it: ['Informatique', 'المعلوماتية'], daily: ['Quotidien', 'الحياة اليومية']
};
const STATUS = { brouillon: 'Brouillon', relu: 'Relue, sans locuteur natif', valide: 'Validée par un locuteur natif' };
// Seules ces fiches peuvent être montrées : un brouillon ne sort jamais.
const SHOWN = new Set(['relu', 'valide']);
const POS = { n: 'Nom', v: 'Verbe', adj: 'Adjectif', expr: 'Expression' };

// id | mot affiché | lemme | pluriel ou remarque de nombre | français | arabe | thème | niveau proposé | image
const RAW = `
apple|apple|apple|apples|pomme|تفاحة|food|A0|apple.webp
bicycle|bicycle|bicycle|bicycles|vélo|دراجة هوائية|transport|A1|bicycle.webp
house|house|house|houses|maison|منزل|home|A0|house.webp
laptop|laptop|laptop|laptops|ordinateur portable|حاسوب محمول|it|A1|laptop.webp
coffee|coffee|coffee||café|قهوة|food|A0|coffee.webp
keys|keys|key|a key, two keys|clés|مفاتيح|home|A1|keys.webp
phone|phone|phone|phones|téléphone|هاتف|daily|A0|phone.webp
book|book|book|books|livre|كتاب|daily|A0|book.webp
train|train|train|trains|train|قطار|transport|A1|train.webp
backpack|backpack|backpack|backpacks|sac à dos|حقيبة ظهر|travel|A1|backpack.webp
umbrella|umbrella|umbrella|umbrellas|parapluie|مظلة|daily|A1|umbrella.webp
shoe|shoe|shoe|shoes|chaussure|حذاء|clothing|A0|shoe.webp
chair|chair|chair|chairs|chaise|كرسي|home|A0|chair.webp
watch|watch|watch|watches|montre|ساعة يد|daily|A1|watch.webp
headphones|headphones|headphones||casque audio|سماعات رأس|it|A2|headphones.webp
camera|camera|camera|cameras|appareil photo|كاميرا|daily|A1|camera.webp
`;
// Deux phrases par carte : [anglais, français, arabe].
const EX = {
  apple: [['I eat an apple.', 'Je mange une pomme.', 'آكل تفاحة.'], ['Would you like an apple?', 'Tu veux une pomme ?', 'هل تريد تفاحة؟']],
  bicycle: [['I ride my bicycle.', 'Je fais du vélo.', 'أركب دراجتي.'], ['Where can I park my bike?', 'Où puis-je garer mon vélo ?', 'أين يمكنني أن أركن دراجتي؟']],
  house: [['This is my house.', 'C’est ma maison.', 'هذا منزلي.'], ['Their house has a small garden.', 'Leur maison a un petit jardin.', 'لمنزلهم حديقة صغيرة.']],
  laptop: [['My laptop is on the desk.', 'Mon ordinateur portable est sur le bureau.', 'حاسوبي المحمول على المكتب.'], ['Can I borrow your laptop?', 'Je peux emprunter ton ordinateur portable ?', 'هل يمكنني استعارة حاسوبك المحمول؟']],
  coffee: [['I drink coffee in the morning.', 'Je bois du café le matin.', 'أشرب القهوة صباحًا.'], ['Two coffees, please.', 'Deux cafés, s’il vous plaît.', 'قهوتان من فضلك.']],
  keys: [['I can’t find my keys.', 'Je ne trouve pas mes clés.', 'لا أجد مفاتيحي.'], ['Where is the key?', 'Où est la clé ?', 'أين المفتاح؟']],
  phone: [['My phone is ringing.', 'Mon téléphone sonne.', 'هاتفي يرنّ.'], ['Can I use your phone?', 'Je peux utiliser ton téléphone ?', 'هل يمكنني استعمال هاتفك؟']],
  book: [['I am reading a book.', 'Je lis un livre.', 'أقرأ كتابًا.'], ['This book is very interesting.', 'Ce livre est très intéressant.', 'هذا الكتاب ممتع جدًا.']],
  train: [['I am waiting for the train.', 'J’attends le train.', 'أنتظر القطار.'], ['The train leaves at nine.', 'Le train part à neuf heures.', 'يغادر القطار في التاسعة.']],
  backpack: [['My backpack is heavy.', 'Mon sac à dos est lourd.', 'حقيبة ظهري ثقيلة.'], ['I put my laptop in my backpack.', 'Je mets mon ordinateur portable dans mon sac à dos.', 'أضع حاسوبي المحمول في حقيبة ظهري.']],
  umbrella: [['I need an umbrella.', 'J’ai besoin d’un parapluie.', 'أحتاج إلى مظلة.'], ['Take an umbrella, it is raining.', 'Prends un parapluie, il pleut.', 'خذ مظلة، إنها تمطر.']],
  shoe: [['This shoe is comfortable.', 'Cette chaussure est confortable.', 'هذا الحذاء مريح.'], ['I need new shoes.', 'J’ai besoin de nouvelles chaussures.', 'أحتاج إلى حذاء جديد.']],
  chair: [['Please sit on the chair.', 'Assieds-toi sur la chaise, s’il te plaît.', 'اجلس على الكرسي من فضلك.'], ['There are four chairs in the kitchen.', 'Il y a quatre chaises dans la cuisine.', 'يوجد أربعة كراسٍ في المطبخ.']],
  watch: [['My watch is broken.', 'Ma montre est cassée.', 'ساعتي معطلة.'], ['I look at my watch.', 'Je regarde ma montre.', 'أنظر إلى ساعتي.']],
  headphones: [['I use headphones during meetings.', 'J’utilise un casque pendant les réunions.', 'أستخدم سماعات الرأس أثناء الاجتماعات.'], ['Where are my headphones?', 'Où est mon casque ?', 'أين سماعاتي؟']],
  camera: [['I bought a camera.', 'J’ai acheté un appareil photo.', 'اشتريت كاميرا.'], ['The camera on my phone is good.', 'L’appareil photo de mon téléphone est bon.', 'كاميرا هاتفي جيدة.']]
};
// Remarques utiles : [français, arabe].
const NOTE = {
  apple: ['On dit an apple (et pas a apple) : le mot commence par un son voyelle.', 'نقول an apple لأن الكلمة تبدأ بصوت متحرك.'],
  bicycle: ['Dans la vie courante, on dit surtout bike.', 'في الحياة اليومية تُستعمل كلمة bike أكثر.'],
  house: ['house = le bâtiment. Pour « chez moi », on dit home : I am at home.', 'house هو المبنى. أما «في بيتي» فنقول home: I am at home.'],
  coffee: ['Sans s quand on parle de la boisson en général ; a coffee = une tasse de café.', 'بدون s عند الحديث عن المشروب عمومًا؛ a coffee = فنجان قهوة.'],
  keys: ['Au singulier : a key.', 'المفرد: a key.'],
  book: ['Attention : to book est aussi un verbe, « réserver » (I booked a table).', 'انتبه: to book فعل أيضًا بمعنى «يحجز» (I booked a table).'],
  backpack: ['En anglais britannique, on entend aussi rucksack.', 'في الإنجليزية البريطانية تُسمع أيضًا كلمة rucksack.'],
  umbrella: ['an umbrella : son voyelle au début.', 'an umbrella لأن الكلمة تبدأ بصوت متحرك.'],
  shoe: ['On en parle presque toujours au pluriel : my shoes.', 'تُستعمل غالبًا في الجمع: my shoes.'],
  watch: ['Ici, c’est l’objet. Le verbe to watch veut dire « regarder » (I watch a film) : même mot, autre sens.', 'هنا المقصود الشيء. أما الفعل to watch فمعناه «يشاهد» (I watch a film): الكلمة نفسها بمعنى آخر.'],
  headphones: ['Toujours au pluriel en anglais : my headphones are… (jamais « a headphone »).', 'دائمًا في الجمع: my headphones are… (ولا نقول a headphone).'],
  camera: ['Faux ami : a camera, c’est d’abord un appareil photo (et aussi une caméra).', 'كلمة خادعة للفرنكوفون: a camera هي أولًا آلة تصوير (وكذلك كاميرا فيديو).']
};
const CARDS = RAW.trim().split('\n').map(l => {
  const [id, en, lemma, plural, fr, ar, theme, level, img] = l.split('|');
  return { id, en, lemma, pos: 'n', plural, fr, ar, theme, level, img: 'img/vocab/' + img, imgKind: 'illustration générée (pack V4)', alt: { fr: 'Image : ' + fr, ar: 'صورة: ' + ar },
    ex: EX[id].map(([e, f, a]) => ({ en: e, fr: f, ar: a })), note: NOTE[id] || null, status: 'relu', source: 'pack V4' };
});
const BY = Object.fromEntries(CARDS.map(c => [c.id, c]));
const get = id => BY[id] || null;

// Une fiche incomplète ne peut pas être montrée : la raison est renvoyée (null = fiche correcte).
function validate(c, ids) {
  const txt = v => typeof v === 'string' && v.trim() && !/^(a_|à )(reviser|completer|rediger|valider|determiner|creer)/i.test(v.trim());
  if (!c || typeof c !== 'object') return 'fiche illisible';
  if (!/^[a-z][a-z0-9-]*$/.test(c.id || '')) return 'identifiant invalide';
  if (ids && ids.has(c.id)) return 'identifiant en double : ' + c.id;
  for (const k of ['en', 'lemma', 'fr', 'ar']) if (!txt(c[k])) return 'champ vide ou non rempli : ' + k;
  if (!POS[c.pos]) return 'nature inconnue';
  if (!THEMES[c.theme]) return 'thème inconnu : ' + c.theme;
  if (!/^(A0|A1|A2|B1|B2|C1)$/.test(c.level || '')) return 'niveau proposé absent';
  if (!txt(c.img) || !/\.(webp|avif|png|jpg)$/.test(c.img)) return 'image absente';
  if (!c.alt || !txt(c.alt.fr) || /^image \d+$/i.test(c.alt.fr.trim())) return 'texte alternatif absent ou vide de sens';
  if (!Array.isArray(c.ex) || !c.ex.length || c.ex.some(e => !txt(e.en) || !txt(e.fr) || !txt(e.ar))) return 'exemple incomplet';
  if (!c.ex.some(e => new RegExp('\\b' + c.lemma.slice(0, Math.max(3, c.lemma.length - 1)), 'i').test(e.en))) return 'aucun exemple ne contient le mot';
  if (!SHOWN.has(c.status)) return 'fiche non relue (statut : ' + c.status + ')';
  return null;
}
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ْ]/g, '').replace(/[’']/g, "'").trim();
// Recherche en anglais, français ou arabe, avec filtres. list : fiches ; f : { q, theme, level, only(id) }.
function search(list, f = {}) {
  const q = fold(f.q);
  return list.filter(c => (!f.theme || f.theme === 'all' || c.theme === f.theme) && (!f.level || f.level === 'all' || c.level === f.level) && (!f.only || f.only(c.id))
    && (!q || fold(c.en).includes(q) || fold(c.lemma).includes(q) || fold(c.fr).includes(q) || fold(c.ar).includes(q)));
}
const API = { CARDS, THEMES, STATUS, POS, get, validate, search, fold, shown: c => SHOWN.has(c.status) };
if (typeof module === 'object' && module.exports) module.exports = API; else root.Pictures = API;
})(typeof self !== 'undefined' ? self : this);
