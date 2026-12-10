/* Parcours et leçons : chaque point de grammaire (TAGS de data.js) devient une leçon en 5 étapes.
   PATH    : niveaux → modules → leçons (dans l'ordre conseillé).
   LESSONS : objectif, règles courtes et synthèse, en français et en arabe.
   Dans les textes, {…} entoure un fragment anglais : il est affiché de gauche à droite,
   isolé du texte arabe, pour que les mots ne se mélangent pas.
   Arabe standard, non relu par un locuteur natif (voir docs/DESIGN.md). */
(function (root) {
'use strict';

const PATH = [
  { level: 0, modules: [
    { title: 'Les bases de la phrase', goal: 'Faire une phrase simple et correcte.', lessons: ['be', 'art', 'poss', 'ord'] },
    { title: 'Premiers échanges', goal: 'Parler de ses habitudes, demander et poser une question.', lessons: ['ps', 'polite', 'wh'] }
  ] },
  { level: 1, modules: [
    { title: 'Questions, lieux et moments', goal: 'Interroger, nier, situer dans le temps et dans l’espace.', lessons: ['do', 'prep', 'there', 'cont'] }
  ] },
  { level: 2, modules: [
    { title: 'Raconter et prévoir', goal: 'Parler du passé et du futur.', lessons: ['past', 'fut'] },
    { title: 'Préciser et nuancer', goal: 'Quantifier, comparer, conseiller.', lessons: ['qty', 'comp', 'mod'] }
  ] },
  { level: 3, modules: [
    { title: 'Relier le passé au présent', goal: 'Parler de son expérience et de ce qui dure encore.', lessons: ['perf'] }
  ] }
];
// Niveaux affichés dans le parcours. B2 et C1 n'ont pas encore de contenu : ils sont annoncés comme tels.
const CEFR = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];

const LESSONS = {
  be: {
    goal: ['Dire qui tu es, ton âge et comment tu te sens.', 'أن تقول من أنت، وكم عمرك، وكيف تشعر.'],
    rules: [
      ['{I am}, {you are}, {he / she / it is}, {we are}, {they are}.', '{I am}، {you are}، {he / she / it is}، {we are}، {they are}.'],
      ['Question et négation sans {do} : {Are you ready?} · {I am not ready.}', 'السؤال والنفي بدون {do}: {Are you ready?} · {I am not ready.}'],
      ['Là où le français dit « avoir », l’anglais dit souvent {be} : {be hungry} (avoir faim), {be cold} (avoir froid), {be 30} (avoir 30 ans).', 'للتعبير عن الجوع أو البرد أو العمر نستعمل {be}: {be hungry} (جائع)، {be cold} (يشعر بالبرد)، {be 30} (عمره 30 سنة).']
    ],
    keep: ['{be} change avec le sujet : {am}, {is}, {are}. L’âge et les sensations se disent avec {be}.', 'يتغيّر {be} حسب الفاعل: {am}، {is}، {are}. العمر والأحاسيس تُقال بـ {be}.']
  },
  art: {
    goal: ['Choisir entre {a}, {an}, {the} ou pas d’article.', 'أن تختار بين {a} و {an} و {the} أو بدون أداة.'],
    rules: [
      ['{a} devant un son consonne ({a car}), {an} devant un son voyelle ({an apple}, {an hour}).', '{a} قبل صوت ساكن ({a car})، و {an} قبل صوت متحرك ({an apple}، {an hour}).'],
      ['Un métier prend toujours {a} ou {an} : {I am a nurse.}', 'المهنة تأخذ دائماً {a} أو {an}: {I am a nurse.}'],
      ['Pas d’article pour parler en général : {I like coffee.}', 'بدون أداة عند الكلام بشكل عام: {I like coffee.}'],
      ['{the} pour une chose précise, connue ou unique : {The train is late.}', '{the} لشيء محدّد أو معروف أو وحيد: {The train is late.}']
    ],
    keep: ['{a / an} = un, une (non précisé) ; {the} = le, la, les (précis) ; rien = en général.', '{a / an} لغير المحدّد، {the} للمحدّد، وبدون أداة للعموم.']
  },
  ps: {
    goal: ['Parler de ses habitudes et de faits généraux.', 'أن تتكلّم عن عاداتك وعن الحقائق العامة.'],
    rules: [
      ['Pour une habitude ou une vérité, on utilise la base du verbe : {I work}, {you work}.', 'للعادة أو الحقيقة نستعمل أصل الفعل: {I work}، {you work}.'],
      ['Avec {he}, {she}, {it} ou un nom singulier, on ajoute {-s} : {she works}, {it costs}.', 'مع {he} و {she} و {it} أو اسم مفرد نضيف {-s}: {she works}، {it costs}.'],
      ['{-es} après {s}, {sh}, {ch}, {x}, {o} : {watches}, {goes}. Consonne + {y} → {-ies} : {study} → {studies}.', 'نضيف {-es} بعد {s} و {sh} و {ch} و {x} و {o}: {watches}، {goes}. حرف ساكن + {y} تصبح {-ies}: {study} ← {studies}.'],
      ['Exception : {have} → {has}.', 'استثناء: {have} ← {has}.']
    ],
    keep: ['Au présent, seul {he / she / it} change le verbe : il prend {-s}.', 'في المضارع يتغيّر الفعل فقط مع {he / she / it}: نضيف {-s}.']
  },
  polite: {
    goal: ['Demander quelque chose ou commander poliment.', 'أن تطلب شيئاً بأدب.'],
    rules: [
      ['Demander pour soi : {Can I…?} Plus poli : {Could I…?}', 'لتطلب لنفسك: {Can I…?} وبأدب أكثر: {Could I…?}'],
      ['Demander un service à quelqu’un : {Could you…?}', 'لتطلب خدمة من شخص: {Could you…?}'],
      ['Commander : {I would like} ({I’d like}) = je voudrais. C’est plus poli que {I want}.', 'عند الطلب: {I would like} ({I’d like}) تعني «أودّ»، وهي ألطف من {I want}.'],
      ['Pas de {to} après {can} et {could}. Mais {would like to} + verbe : {I’d like to book a room.}', 'لا نضع {to} بعد {can} و {could}. لكن {would like to} + فعل: {I’d like to book a room.}']
    ],
    keep: ['{Could I…?}, {Could you…?}, {I’d like…} et toujours {please}.', '{Could I…?}، {Could you…?}، {I’d like…} ودائماً {please}.']
  },
  poss: {
    goal: ['Dire à qui appartient quelque chose.', 'أن تقول لمن ينتمي الشيء.'],
    rules: [
      ['Le possessif dépend du possesseur, pas de l’objet : {his} = à lui, {her} = à elle, {their} = à eux.', 'ضمير الملكية يتبع المالك لا الشيء: {his} له، {her} لها، {their} لهم.'],
      ['{Paul and his wife}, {Anna and her brother}.', '{Paul and his wife}، {Anna and her brother}.'],
      ['Pour un objet, un lieu ou un animal : {it} et {its}.', 'للشيء أو المكان أو الحيوان: {it} و {its}.'],
      ['Ne confonds pas {their} (leur) et {there} (là).', 'لا تخلط بين {their} (ملكهم) و {there} (هناك).']
    ],
    keep: ['Regarde le possesseur : un homme → {his}, une femme → {her}, plusieurs → {their}.', 'انظر إلى المالك: رجل ← {his}، امرأة ← {her}، جماعة ← {their}.']
  },
  ord: {
    goal: ['Mettre les mots dans le bon ordre.', 'أن تضع الكلمات في الترتيب الصحيح.'],
    rules: [
      ['Toujours : sujet + verbe + complément.', 'دائماً: فاعل + فعل + مفعول.'],
      ['L’adjectif se place avant le nom et ne prend jamais de {-s} : {two big rooms}.', 'الصفة تأتي قبل الاسم ولا تأخذ {-s} أبداً: {two big rooms}.'],
      ['{always}, {usually}, {often}, {never} se placent avant le verbe, mais après {be} : {I usually take the bus} · {I am always late}.', '{always} و {usually} و {often} و {never} تأتي قبل الفعل، لكن بعد {be}: {I usually take the bus} · {I am always late}.'],
      ['{very much} se met à la fin : {I like tea very much.}', '{very much} تأتي في آخر الجملة: {I like tea very much.}']
    ],
    keep: ['Sujet, verbe, complément. Adjectif avant le nom.', 'فاعل ثم فعل ثم مفعول. والصفة قبل الاسم.']
  },
  wh: {
    goal: ['Poser une question pour obtenir une information.', 'أن تطرح سؤالاً للحصول على معلومة.'],
    rules: [
      ['Ordre : mot interrogatif + auxiliaire + sujet + verbe : {Where do you live?}', 'الترتيب: أداة الاستفهام + فعل مساعد + فاعل + فعل: {Where do you live?}'],
      ['Avec {be}, pas de {do} : {Where is the station?}', 'مع {be} لا نستعمل {do}: {Where is the station?}'],
      ['Un prix : {How much is it?} Un nombre : {How many…?}', 'للسعر: {How much is it?} وللعدد: {How many…?}'],
      ['Une durée : {How long…?} Une heure : {What time…?}', 'للمدّة: {How long…?} وللساعة: {What time…?}']
    ],
    keep: ['Mot interrogatif, puis auxiliaire, puis sujet : {What time does it start?}', 'أداة الاستفهام ثم الفعل المساعد ثم الفاعل: {What time does it start?}']
  },
  do: {
    goal: ['Poser une question et dire non au présent.', 'أن تسأل وتنفي في المضارع.'],
    rules: [
      ['Question : {do} + sujet + base du verbe : {Do you like tea?}', 'السؤال: {do} + فاعل + أصل الفعل: {Do you like tea?}'],
      ['Négation : {don’t} + base du verbe : {I don’t understand.}', 'النفي: {don’t} + أصل الفعل: {I don’t understand.}'],
      ['Avec {he / she / it} : {does} et {doesn’t}. Le {-s} passe sur {does} : {he doesn’t like}.', 'مع {he / she / it}: {does} و {doesn’t}. ينتقل {-s} إلى {does}: {he doesn’t like}.'],
      ['Pas de {do} avec {be} ni avec {can}, {will}, {must} : {Are you ready?} · {Can you help me?}', 'لا نستعمل {do} مع {be} ولا مع {can} و {will} و {must}: {Are you ready?} · {Can you help me?}']
    ],
    keep: ['{do / does} + base du verbe. Après {does}, plus de {-s} sur le verbe.', '{do / does} + أصل الفعل. بعد {does} لا نضيف {-s} إلى الفعل.']
  },
  prep: {
    goal: ['Situer un moment et un lieu avec {in}, {on}, {at}.', 'أن تحدّد الزمان والمكان بـ {in} و {on} و {at}.'],
    rules: [
      ['{at} : une heure, un lieu précis : {at 8}, {at the airport}, {at work}, {at home}.', '{at}: للساعة أو لمكان محدّد: {at 8}، {at the airport}، {at work}، {at home}.'],
      ['{on} : un jour, une date, un étage : {on Monday}, {on 5 May}, {on the second floor}.', '{on}: ليوم أو تاريخ أو طابق: {on Monday}، {on 5 May}، {on the second floor}.'],
      ['{in} : un mois, une année, une ville, un pays, une partie de la journée : {in July}, {in 2020}, {in London}, {in the morning}.', '{in}: لشهر أو سنة أو مدينة أو بلد أو جزء من اليوم: {in July}، {in 2020}، {in London}، {in the morning}.'],
      ['Transport : {by bus}, {by train}. Aller à : {go to work}, {go to London}.', 'وسائل النقل: {by bus}، {by train}. الذهاب إلى: {go to work}، {go to London}.']
    ],
    keep: ['{at} = précis · {on} = jour, date · {in} = période longue ou lieu large.', '{at} للمحدّد · {on} لليوم والتاريخ · {in} للفترة الطويلة أو المكان الواسع.']
  },
  there: {
    goal: ['Dire ce qu’il y a quelque part.', 'أن تقول ما يوجد في مكان ما.'],
    rules: [
      ['{There is} + un nom singulier : {There is a bank.}', '{There is} + اسم مفرد: {There is a bank.}'],
      ['{There are} + un nom pluriel : {There are two banks.}', '{There are} + اسم جمع: {There are two banks.}'],
      ['Question : {Is there…?} · {Are there…?} Négation : {There isn’t…} · {There is no…}', 'السؤال: {Is there…?} · {Are there…?} النفي: {There isn’t…} · {There is no…}'],
      ['Ne traduis pas « il y a » par {it has} : {it has} veut dire « il possède ».', 'لا تترجم «يوجد» بـ {it has}: {it has} تعني «يملك».']
    ],
    keep: ['Un seul → {there is}. Plusieurs → {there are}.', 'واحد ← {there is}. أكثر من واحد ← {there are}.']
  },
  cont: {
    goal: ['Dire ce qui se passe en ce moment.', 'أن تقول ما يحدث الآن.'],
    rules: [
      ['{be} + verbe en {-ing} pour une action en cours : {I am working}, {it is raining}.', '{be} + فعل ينتهي بـ {-ing} لحدث جارٍ الآن: {I am working}، {it is raining}.'],
      ['Sans {be}, la phrase est fausse : on ne dit pas {I working}.', 'بدون {be} تكون الجملة خاطئة: لا نقول {I working}.'],
      ['Pour une habitude, on garde le présent simple : {I work every day.}', 'للعادة نستعمل المضارع البسيط: {I work every day.}'],
      ['Faux ami : {actually} = en fait. « Actuellement » = {currently}, {at the moment}.', 'انتبه: {actually} تعني «في الواقع». أمّا «حالياً» فهي {currently} أو {at the moment}.']
    ],
    keep: ['Maintenant → {be} + {-ing}. D’habitude → présent simple.', 'الآن ← {be} + {-ing}. عادةً ← المضارع البسيط.']
  },
  past: {
    goal: ['Raconter une action terminée.', 'أن تحكي عن حدث انتهى.'],
    rules: [
      ['Action terminée à un moment passé ({yesterday}, {last week}, {in 2019}, {ago}) : prétérit.', 'حدث انتهى في وقت مضى ({yesterday}، {last week}، {in 2019}، {ago}): نستعمل الماضي البسيط.'],
      ['Verbes réguliers : {-ed} : {worked}, {visited}.', 'الأفعال القياسية: نضيف {-ed}: {worked}، {visited}.'],
      ['Verbes irréguliers à apprendre : {go} → {went}, {have} → {had}, {buy} → {bought}.', 'الأفعال الشاذّة تُحفظ: {go} ← {went}، {have} ← {had}، {buy} ← {bought}.'],
      ['Question et négation : {did} + base du verbe : {Did you go?} · {I didn’t see it.}', 'السؤال والنفي: {did} + أصل الفعل: {Did you go?} · {I didn’t see it.}']
    ],
    keep: ['Après {did}, le verbe revient à sa base : {Did you go?}, jamais {did you went}.', 'بعد {did} يعود الفعل إلى أصله: {Did you go?} ولا نقول {did you went}.']
  },
  fut: {
    goal: ['Parler de ce qui va arriver.', 'أن تتكلّم عمّا سيحدث.'],
    rules: [
      ['{will} + base du verbe pour une décision, une promesse, une prévision : {I’ll call you tomorrow.}', '{will} + أصل الفعل لقرار أو وعد أو توقّع: {I’ll call you tomorrow.}'],
      ['{be going to} + verbe pour un projet déjà décidé : {We’re going to visit Edinburgh.}', '{be going to} + فعل لمشروع مقرَّر من قبل: {We’re going to visit Edinburgh.}'],
      ['{be going to} aussi quand c’est évident : {It’s going to rain.}', '{be going to} أيضاً عندما يكون الأمر واضحاً: {It’s going to rain.}'],
      ['Jamais de {to} après {will}.', 'لا نضع {to} بعد {will} أبداً.']
    ],
    keep: ['Décision sur le moment → {will}. Projet déjà prévu → {be going to}.', 'قرار في اللحظة ← {will}. مشروع مقرَّر ← {be going to}.']
  },
  qty: {
    goal: ['Parler des quantités.', 'أن تتكلّم عن الكميات.'],
    rules: [
      ['{much} + indénombrable : {much time}, {much money}. {many} + pluriel : {many people}.', '{much} مع غير المعدود: {much time}، {much money}. و {many} مع الجمع: {many people}.'],
      ['{a lot of} marche avec les deux.', '{a lot of} تصلح مع الاثنين.'],
      ['{some} dans les phrases affirmatives, {any} dans les questions et les négations.', '{some} في الجمل المثبتة، و {any} في الأسئلة والنفي.'],
      ['Jamais de {a / an} ni de {-s} avec {information}, {advice}, {luggage}, {news}, {work}.', 'لا نضع {a / an} ولا {-s} مع {information} و {advice} و {luggage} و {news} و {work}.']
    ],
    keep: ['{many} se compte, {much} ne se compte pas. {any} pour demander et nier.', '{many} للمعدود و {much} لغير المعدود. و {any} للسؤال والنفي.']
  },
  comp: {
    goal: ['Comparer deux choses et dire laquelle est la meilleure.', 'أن تقارن بين شيئين وتقول أيّهما الأفضل.'],
    rules: [
      ['Adjectif court : {-er than} : {cheaper than}, {bigger than}.', 'الصفة القصيرة: {-er than}: {cheaper than}، {bigger than}.'],
      ['Adjectif long : {more} + adjectif + {than} : {more important than}.', 'الصفة الطويلة: {more} + صفة + {than}: {more important than}.'],
      ['Superlatif : {the} + {-est} ou {the most} : {the best restaurant}.', 'صيغة التفضيل العليا: {the} + {-est} أو {the most}: {the best restaurant}.'],
      ['Irréguliers : {good} → {better} → {the best} ; {bad} → {worse} → {the worst}.', 'الشاذّة: {good} ← {better} ← {the best} ؛ {bad} ← {worse} ← {the worst}.']
    ],
    keep: ['« que » se dit {than}. Jamais {more bigger}.', 'نستعمل {than} للمقارنة. ولا نقول {more bigger} أبداً.']
  },
  mod: {
    goal: ['Exprimer une obligation ou donner un conseil.', 'أن تعبّر عن الواجب أو تقدّم نصيحة.'],
    rules: [
      ['{must} : obligation forte, souvent une règle : {You must show your passport.}', '{must}: واجب قوي، غالباً قاعدة: {You must show your passport.}'],
      ['{have to} : obligation qui vient de l’extérieur.', '{have to}: واجب مفروض من الخارج.'],
      ['{should} : conseil : {You should go to bed.}', '{should}: نصيحة: {You should go to bed.}'],
      ['{don’t have to} = pas obligé ; {mustn’t} = interdit.', '{don’t have to} تعني «غير مُلزَم» ؛ {mustn’t} تعني «ممنوع».']
    ],
    keep: ['Après {must}, {should} et {can} : pas de {to}.', 'بعد {must} و {should} و {can}: لا نضع {to}.']
  },
  perf: {
    goal: ['Parler de son expérience et de ce qui dure encore.', 'أن تتكلّم عن تجربتك وعمّا ما زال مستمراً.'],
    rules: [
      ['{have / has} + participe passé relie le passé au présent.', '{have / has} + اسم المفعول يربط الماضي بالحاضر.'],
      ['Une expérience : {I have been to New York.}', 'تجربة: {I have been to New York.}'],
      ['Une action qui dure encore : {I have lived here for ten years.}', 'حدث ما زال مستمراً: {I have lived here for ten years.}'],
      ['{for} + durée, {since} + point de départ. Avec un moment précis ({yesterday}, {in 2019}) : prétérit.', '{for} + مدّة، {since} + نقطة البداية. ومع وقت محدّد ({yesterday}، {in 2019}): الماضي البسيط.']
    ],
    keep: ['Lien avec maintenant → {have} + participe. Date précise → prétérit.', 'ارتباط بالحاضر ← {have} + اسم المفعول. تاريخ محدّد ← الماضي البسيط.']
  }
};

const api = { PATH, CEFR, LESSONS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Lessons = api;
})(typeof window !== 'undefined' ? window : globalThis);
