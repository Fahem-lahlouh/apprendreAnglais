# Vérification automatique des fichiers audio

Chaque fichier a été retranscrit par Whisper (faster-whisper, modèle `small.en`), sans lui donner le texte attendu, puis la retranscription a été comparée au texte. Un fichier mal reconnu a été régénéré avec d'autres réglages (jusqu'à 4 essais) et la version la mieux reconnue a été gardée.

| | Contrôlés | Retranscription identique | Écarts restants |
|---|---|---|---|
| Phrases (US + UK) | 1256 | 1239 (98.6 %) | 17 |
| Mots isolés (US + UK) | 1512 | 1338 (88.5 %) | 174 |

Fichiers corrigés par régénération : 542.

Un écart n'est pas forcément une erreur de prononciation : Whisper se trompe aussi, surtout sur les phrases très courtes, les noms propres et les mots isolés (le contrôle des mots est donc indicatif). Les écarts sont listés ci-dessous pour une écoute humaine.

## Phrases

| Fichier | Texte attendu | Retranscription | WER |
|---|---|---|---|
| us/09b1debd | on schedule | Unschedule. | 1.00 |
| us/505dc3e7 | Tea or coffee? | pure coffee | 0.67 |
| uk/261d90e9 | work on | Work One | 0.50 |
| uk/fee13031 | next to | Next 2 | 0.50 |
| us/2901a203 | sign in | Sign 10 | 0.50 |
| us/77c41b49 | roll back | Roll back, K. | 0.50 |
| us/80a34127 | listen to | Listen, Sunlei. | 0.50 |
| uk/b91a648a | Yesterday I fixed the login bug. | Yesterday I fixed the log in bug. | 0.33 |
| uk/172fc143 | I bought a camera. | I bought a cara. | 0.25 |
| us/ae149a6e | We eventually found the cause. | We eventually found the cars. | 0.20 |
| us/d1156627 | That's forty pounds, please. | That's 40 pounds, please. | 0.20 |
| uk/09e22d6b | I can't reproduce the bug. | I can't reproduce the bark. | 0.17 |
| uk/924f2d4a | We move to a new office. | We moved to a new office. | 0.17 |
| uk/b56bbfc0 | Their house has a small garden. | The house has a small garden. | 0.17 |
| uk/17d825e3 | We found the root cause of the bug. | We found the root cause of the bark. | 0.12 |
| uk/4513ed1a | The logs showed that the problem started after a recent update. | The log showed that the problem started after a recent update. | 0.09 |
| uk/cf5400fa | I was working on a bug when my colleague called me. | I was working on a buck when my colleague called me. | 0.09 |

## Mots isolés

| Fichier | Texte attendu | Retranscription | WER |
|---|---|---|---|
| uk/c8647fe5 | bread | So right, that's all. | 5.00 |
| uk/4b45564f | TV | I'll survive | 4.00 |
| uk/3b391274 | add | and spoiler alert | 3.00 |
| uk/e44f21fd | day | So was he. | 3.00 |
| us/0ca22853 | thrown | SUFF SNADUNUHUHUHUHUHUHUHUHUHUHUHUH | 3.00 |
| uk/0b2656e5 | added | I did. | 2.00 |
| uk/280f9474 | update | on it | 2.00 |
| uk/2db6483e | Could | questions ... | 2.00 |
| uk/31f6520f | over | Oh, for... | 2.00 |
| uk/50ae46ec | bed | Fire suit. | 2.00 |
| uk/5fc7021f | o'clock | A clock. | 2.00 |
| uk/7ab85066 | notwithstanding | Not Withstanding | 2.00 |
| uk/812716e3 | photo | Fuck. Tour. | 2.00 |
| uk/c5c23c2a | should | Sure. | 2.00 |
| uk/c8f069e0 | opened | Oh, Puntal. | 2.00 |
| uk/d762953e | Did | so | 2.00 |
| uk/f691d28a | days | So... away... | 2.00 |
| us/0127d517 | wears | Where's | 2.00 |
| us/0c5bcd9d | moment | Mob plans | 2.00 |
| us/3641595a | ago | I go | 2.00 |
| us/b13fb8c0 | written | Risses in | 2.00 |
| uk/00f0e6aa | your | Eww | 1.00 |
| uk/0127d517 | wears | WES | 1.00 |
| uk/01c3ac8d | How | Hell! | 1.00 |
| uk/02ff0734 | hours | Ours | 1.00 |
| uk/047458e1 | car | Huh... | 1.00 |
| uk/06987493 | couldn't | Sfudendol | 1.00 |
| uk/09784e5b | goes | Blues | 1.00 |
| uk/0c5bcd9d | moment | Mampan | 1.00 |
| uk/0f0cdded | showed | Shout! | 1.00 |
| uk/1040f89e | answered | Onset | 1.00 |
| uk/119f9d40 | heavy | Happy | 1.00 |
| uk/165985e3 | thank | S | 1.00 |
| uk/17860705 | updates | Idates | 1.00 |
| uk/1f6a832c | app | Fuck. | 1.00 |
| uk/20dc1db0 | does | Salsa | 1.00 |
| uk/2166e5bd | years | Yes. | 1.00 |
| uk/21f5b729 | door | DAW | 1.00 |
| uk/2451943b | luggage | Luckage | 1.00 |
| uk/30cb3740 | bath | Woof. | 1.00 |
| uk/3641595a | ago | Echo | 1.00 |
| uk/382ba080 | be | Bae | 1.00 |
| uk/386aaa87 | api | Okay | 1.00 |
| uk/3b952e97 | bank | BANG! | 1.00 |
| uk/40130561 | rode | VOTAL | 1.00 |
| uk/4024f153 | am | Aaand... | 1.00 |
| uk/4064c277 | We're | Where? | 1.00 |
| uk/406f344d | are | Aww. | 1.00 |
| uk/420372be | today | Zaytay | 1.00 |
| uk/43430b20 | up | Aww | 1.00 |
| uk/4cf5e017 | ambiguous | Ampicuous. | 1.00 |
| uk/506f6903 | We've | Weave | 1.00 |
| uk/53cacdb9 | big | Bape! | 1.00 |
| uk/540ca757 | get | DATES | 1.00 |
| uk/54f0dbc0 | called | Colt | 1.00 |
| uk/57251588 | at | Atsou | 1.00 |
| uk/5a45cc6a | seen | Scene. | 1.00 |
| uk/5d342984 | or | Oh! | 1.00 |
| uk/5fd56df9 | bus | Boss. | 1.00 |
| uk/6098da3f | worn | 1 | 1.00 |
| uk/63b75f31 | bag | THAIC | 1.00 |
| uk/65950d80 | borrow | BORREY | 1.00 |
| uk/66895c93 | Paul | pull | 1.00 |
| uk/6815c86c | key | He | 1.00 |
| uk/697299ee | put | What? | 1.00 |
| uk/6998e86a | wore | War | 1.00 |
| uk/6abdad0b | grows | Bruce | 1.00 |
| uk/6ef6e45e | bought | What? | 1.00 |
| uk/710abbef | ridden | Written | 1.00 |
| uk/73d58d75 | bug | Dop | 1.00 |
| uk/7a85edb9 | threw | Sorry. | 1.00 |
| uk/7ac4d962 | would | Whittle. | 1.00 |
| uk/7d7591b3 | spend | Spandor | 1.00 |
| uk/8827595f | card | CA- | 1.00 |
| uk/883db73a | begun | BECON | 1.00 |
| uk/88efc3c3 | chosen | Chisholm! | 1.00 |
| uk/8b030cb8 | desk | TAS! | 1.00 |
| uk/914bd27a | turn | 10 | 1.00 |
| uk/93f5d17b | croissant | Quasar | 1.00 |
| uk/9ad1bb62 | weekend | WICKEND | 1.00 |
| uk/9b47cc32 | shoe | shu | 1.00 |
| uk/a4761c07 | I'd | I'm into... | 1.00 |
| uk/a65b72c3 | been | In | 1.00 |
| uk/a6e857bf | studied | Sat | 1.00 |
| uk/a91a3339 | Our | Aww. | 1.00 |
| uk/ae7f4d1c | year | Yeah. | 1.00 |
| uk/ae9674b9 | booked | Mormont? | 1.00 |
| uk/afd8d0ec | banks | Thanks! | 1.00 |
| uk/b241f4fe | bigs | AIMS | 1.00 |
| uk/b3f184a9 | call | TOOL | 1.00 |
| uk/b401e629 | tea | T | 1.00 |
| uk/b40eb21c | the | So... | 1.00 |
| uk/b6032c0f | hour | Aww. | 1.00 |
| uk/c1948a38 | book | oof | 1.00 |
| uk/c7eb512c | were | wha | 1.00 |
| uk/c8aed220 | cause | course | 1.00 |
| uk/cf02b886 | logs | Locks | 1.00 |
| uk/d3ad6a29 | met | Matt | 1.00 |
| uk/dd1c9ddc | Sam | Some | 1.00 |
| uk/ddd42fdc | job | Joel | 1.00 |
| uk/e0aa7e6f | Lyon | Lion | 1.00 |
| uk/e234733b | lost | loss. | 1.00 |
| uk/e454184c | drives | Shrives | 1.00 |
| uk/e5185c1a | than | Then... | 1.00 |
| uk/e5671e2a | buyed | Blainty! | 1.00 |
| uk/e90b99b6 | wrote | RIFLET | 1.00 |
| uk/e954aefb | chairs | CHESS | 1.00 |
| uk/ec9842b9 | drove | Yes. | 1.00 |
| uk/f0dfd78b | bring | Ring | 1.00 |
| uk/f4b2c848 | beach | Please. | 1.00 |
| uk/f4b48d8c | her | Huh? | 1.00 |
| uk/f4c5f285 | piece | Peace. | 1.00 |
| uk/f85a0760 | fall | FOOL | 1.00 |
| uk/fa6031d8 | good | Third | 1.00 |
| uk/faf0de9a | idea | Adia | 1.00 |
| uk/feaa0cb3 | heard | Hahaha | 1.00 |
| us/00f0e6aa | your | Here. | 1.00 |
| us/02ff0734 | hours | Ours | 1.00 |
| us/0f29c2a6 | and | n | 1.00 |
| us/165985e3 | thank | thing | 1.00 |
| us/30cb3740 | bath | BASS | 1.00 |
| us/37fd327a | room | Fusilicinalae | 1.00 |
| us/382ba080 | be | B | 1.00 |
| us/4024f153 | am | him | 1.00 |
| us/4058c747 | form | Fawn | 1.00 |
| us/406f344d | are | EH | 1.00 |
| us/4124f2e6 | an | ...in. | 1.00 |
| us/45342fe5 | copied | Coppet | 1.00 |
| us/4cf5e017 | ambiguous | Abriculous! | 1.00 |
| us/53cacdb9 | big | Pity | 1.00 |
| us/57251588 | at | Yes. | 1.00 |
| us/581bb82d | got | . | 1.00 |
| us/5d342984 | or | Ugh. | 1.00 |
| us/5e227625 | caught | Court. | 1.00 |
| us/6098da3f | worn | 1. | 1.00 |
| us/6261af7f | sent | SEND | 1.00 |
| us/63b75f31 | bag | Bad | 1.00 |
| us/69343c68 | of | oi | 1.00 |
| us/6998e86a | wore | Why? | 1.00 |
| us/6ef6e45e | bought | But... | 1.00 |
| us/710abbef | ridden | Written | 1.00 |
| us/7a78762f | throw | Trill | 1.00 |
| us/7a85edb9 | threw | Tsuru | 1.00 |
| us/7ab85066 | notwithstanding | NAPOSTANDING | 1.00 |
| us/82eef0ad | bigger | Vega | 1.00 |
| us/883db73a | begun | BEGONE | 1.00 |
| us/89a3b5d3 | rain | PAIN! | 1.00 |
| us/934449e6 | 1990 | 1998-90 | 1.00 |
| us/93f5d17b | croissant | Qa'Tha | 1.00 |
| us/95cd8075 | from | Fun | 1.00 |
| us/9a6320f7 | often | AUSTHEN | 1.00 |
| us/9b47cc32 | shoe | Shoo! | 1.00 |
| us/9ebe984e | camera | Hammer | 1.00 |
| us/a65b72c3 | been | Than | 1.00 |
| us/aa8eba31 | office | Ossoffs | 1.00 |
| us/ae7f4d1c | year | YEAH | 1.00 |
| us/b241f4fe | bigs | BAKES | 1.00 |
| us/b2f18316 | calm | con | 1.00 |
| us/b3068a53 | shoes | Choose! | 1.00 |
| us/b39bd973 | built | Boats | 1.00 |
| us/b401e629 | tea | T | 1.00 |
| us/bc902964 | grew | GRILL | 1.00 |
| us/c487c2fe | born | button | 1.00 |
| us/c7eb512c | were | Where? | 1.00 |
| us/d71c946a | saw | Soil. | 1.00 |
| us/e0aa7e6f | Lyon | LION | 1.00 |
| us/e5185c1a | than | FEN | 1.00 |
| us/e5671e2a | buyed | bite | 1.00 |
| us/ecf057dc | gotten | Gostin | 1.00 |
| us/ed786bd6 | can't | Khant! | 1.00 |
| us/f32b96ea | risk | Whiskey | 1.00 |
| us/f4c5f285 | piece | Peace. | 1.00 |
| us/faf0de9a | idea | IKEA | 1.00 |
| uk/69b0596d | don't | Don't hold. | 0.50 |

