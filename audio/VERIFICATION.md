# Vérification automatique des fichiers audio

Chaque fichier a été retranscrit par Whisper (faster-whisper, modèle `small.en`), sans lui donner le texte attendu, puis la retranscription a été comparée au texte. Un fichier mal reconnu a été régénéré avec d'autres réglages (jusqu'à 4 essais) et la version la mieux reconnue a été gardée.

| | Contrôlés | Retranscription identique | Écarts restants |
|---|---|---|---|
| Phrases (US + UK) | 488 | 488 (100.0 %) | 0 |
| Mots isolés (US + UK) | 670 | 523 (78.1 %) | 147 |

Fichiers corrigés par régénération : 146.

Un écart n'est pas forcément une erreur de prononciation : Whisper se trompe aussi, surtout sur les phrases très courtes, les noms propres et les mots isolés (le contrôle des mots est donc indicatif). Les écarts sont listés ci-dessous pour une écoute humaine.

## Mots isolés

| Fichier | Texte attendu | Retranscription | WER |
|---|---|---|---|
| us/97487236 | restaurant | Listen, it's true, listen and say | 7.00 |
| us/aa8eba31 | office | T-T-T-T-T-T price | 7.00 |
| us/4bd02db4 | large | Los ejos, ay es elle | 5.00 |
| us/50ae46ec | bed | But, it's the... | 4.00 |
| us/581bb82d | got | Castellan with the hair | 4.00 |
| us/6ef6e45e | bought | Bohe c'est l'ére | 4.00 |
| us/ddd42fdc | job | To do this little | 4.00 |
| uk/4b45564f | TV | I'll survive | 3.00 |
| uk/9ad1bb62 | weekend | We can't | 3.00 |
| us/0c5bcd9d | moment | Mob, I essence. | 3.00 |
| us/5fc7021f | o'clock | Class of 2003 | 3.00 |
| us/9918f4ae | really | Reason is lay. | 3.00 |
| uk/20dc1db0 | does | So hands! | 2.00 |
| uk/2451943b | luggage | Look each | 2.00 |
| uk/5fc7021f | o'clock | A clock. | 2.00 |
| uk/b40eb21c | the | Aww, hell. | 2.00 |
| uk/c5c23c2a | should | shui teo | 2.00 |
| us/4c807253 | Fridays | Friday is… | 2.00 |
| us/540ca757 | get | Get to the... | 2.00 |
| us/87f05176 | 30 | For Civivate | 2.00 |
| us/95cd8075 | from | frozen alone | 2.00 |
| us/c1d9c9dd | offer | All's fair. | 2.00 |
| uk/00f0e6aa | your | Eww | 1.00 |
| uk/01c3ac8d | How | Hell! | 1.00 |
| uk/09784e5b | goes | Blues | 1.00 |
| uk/0c4afe69 | with | Wait. | 1.00 |
| uk/0c5bcd9d | moment | Mampan | 1.00 |
| uk/0f29c2a6 | and | Wubububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububububub | 1.00 |
| uk/1f6a832c | app | Fuck. | 1.00 |
| uk/2166e5bd | years | Yes. | 1.00 |
| uk/2db6483e | Could | tsssssssss... | 1.00 |
| uk/382ba080 | be | Bye! | 1.00 |
| uk/3b952e97 | bank | BANG! | 1.00 |
| uk/4024f153 | am | Aaand... | 1.00 |
| uk/4064c277 | We're | Where? | 1.00 |
| uk/406f344d | are | Aww. | 1.00 |
| uk/420372be | today | Zaytay | 1.00 |
| uk/4220774b | go | Duh | 1.00 |
| uk/47388410 | It | 8 | 1.00 |
| uk/49f57491 | lived | Lint | 1.00 |
| uk/4e388f15 | is | Eh. | 1.00 |
| uk/506f6903 | We've | Weave | 1.00 |
| uk/50ae46ec | bed | just | 1.00 |
| uk/53cacdb9 | big | Bape! | 1.00 |
| uk/540ca757 | get | DATES | 1.00 |
| uk/57251588 | at | Atsou | 1.00 |
| uk/5c3ae3b6 | He | P. | 1.00 |
| uk/5fd56df9 | bus | Boss. | 1.00 |
| uk/66895c93 | Paul | pull | 1.00 |
| uk/69b0596d | don't | So, So, | 1.00 |
| uk/6ef6e45e | bought | What? | 1.00 |
| uk/7261c8af | send | scene | 1.00 |
| uk/72ea8bed | need | Neat. | 1.00 |
| uk/7ac4d962 | would | Whittle. | 1.00 |
| uk/8827595f | card | CA- | 1.00 |
| uk/93f5d17b | croissant | Quasar | 1.00 |
| uk/9f519cc9 | school | spool | 1.00 |
| uk/a4761c07 | I'd | I'm into... | 1.00 |
| uk/a65b72c3 | been | In | 1.00 |
| uk/ade176a3 | finished | Finish | 1.00 |
| uk/ae7f4d1c | year | Yeah. | 1.00 |
| uk/ae9674b9 | booked | Mormont? | 1.00 |
| uk/afd8d0ec | banks | Thanks! | 1.00 |
| uk/b241f4fe | bigs | AIMS | 1.00 |
| uk/b3f184a9 | call | TOOL | 1.00 |
| uk/b401e629 | tea | T | 1.00 |
| uk/b6032c0f | hour | Aww. | 1.00 |
| uk/bdf0855a | find | Fian | 1.00 |
| uk/c508c328 | must | Maas | 1.00 |
| uk/d762953e | Did | so | 1.00 |
| uk/dd1c9ddc | Sam | Some | 1.00 |
| uk/ddd42fdc | job | Joel | 1.00 |
| uk/e0aa7e6f | Lyon | Lion | 1.00 |
| uk/e2befe92 | had | Hat | 1.00 |
| uk/e5185c1a | than | Then... | 1.00 |
| uk/e5671e2a | buyed | Blainty! | 1.00 |
| uk/f203a92b | glass | class | 1.00 |
| uk/f4b2c848 | beach | Please. | 1.00 |
| uk/f4b48d8c | her | Huh? | 1.00 |
| uk/f4c5f285 | piece | Peace. | 1.00 |
| uk/fd42bc61 | come | COM | 1.00 |
| us/00f0e6aa | your | Here. | 1.00 |
| us/0661579a | France | FRANZ | 1.00 |
| us/0be7cf36 | like | light | 1.00 |
| us/0f29c2a6 | and | n | 1.00 |
| us/1f6a832c | app | F | 1.00 |
| us/2451943b | luggage | LODDEDICILILILILILI | 1.00 |
| us/27cb3b23 | close | Plews | 1.00 |
| us/29b19c8a | not | Non- | 1.00 |
| us/2a6fcf2d | accountant | ACCOUNTED | 1.00 |
| us/2c95c42b | rooms | Ousilans | 1.00 |
| us/3044938a | parents | Parachins | 1.00 |
| us/37fd327a | room | Fusilicinalae | 1.00 |
| us/382ba080 | be | B | 1.00 |
| us/4024f153 | am | him | 1.00 |
| us/406f344d | are | EH | 1.00 |
| us/4124f2e6 | an | ...in. | 1.00 |
| us/44f1708a | Sorry | Sophie | 1.00 |
| us/47388410 | It | Ist. | 1.00 |
| us/49f57491 | lived | Later. | 1.00 |
| us/4c5165c8 | lot | Lassen... | 1.00 |
| us/53cacdb9 | big | Pity | 1.00 |
| us/57251588 | at | Yes. | 1.00 |
| us/57f20f90 | Smith | SMANSSSSSSSSSSS | 1.00 |
| us/59167492 | finish | Fizenhesh | 1.00 |
| us/5b155444 | colleague | Khaledi | 1.00 |
| us/5cb7f3a1 | mustn't | mustn | 1.00 |
| us/621cd814 | Do | 2 | 1.00 |
| us/6261af7f | sent | SEND | 1.00 |
| us/69343c68 | of | oi | 1.00 |
| us/720c3fd5 | tired | HIDE! | 1.00 |
| us/76c55440 | cooked | Cutie | 1.00 |
| us/82eef0ad | bigger | Vega | 1.00 |
| us/888603c3 | three | Be | 1.00 |
| us/89a3b5d3 | rain | PAIN! | 1.00 |
| us/8b2c112f | want | 1. | 1.00 |
| us/934449e6 | 1990 | 1998-90 | 1.00 |
| us/93f5d17b | croissant | Hwatha. | 1.00 |
| us/9a3d08ff | July | T | 1.00 |
| us/9cd71404 | doing | Zooling | 1.00 |
| us/a3ce4d61 | worked | Werti | 1.00 |
| us/a4761c07 | I'd | and | 1.00 |
| us/a65b72c3 | been | Than | 1.00 |
| us/adbcc5ee | minutes | Metists | 1.00 |
| us/ae7f4d1c | year | YEAH | 1.00 |
| us/ae9674b9 | booked | BOTTA | 1.00 |
| us/aeb44395 | five | Farsiv | 1.00 |
| us/afad8963 | fish | Phonization | 1.00 |
| us/b241f4fe | bigs | BAKES | 1.00 |
| us/b3711c47 | check | Chatty | 1.00 |
| us/b401e629 | tea | T | 1.00 |
| us/b5ce175e | arrive | Adderahasiv | 1.00 |
| us/bb4ecf1c | bill | Betel | 1.00 |
| us/c2ecdf53 | long | lon | 1.00 |
| us/c487c2fe | born | button | 1.00 |
| us/c7e7bc2e | store | STOY | 1.00 |
| us/cafafb13 | German | Cheers! | 1.00 |
| us/d4b5cafd | reserved | Resurrected | 1.00 |
| us/d762953e | Did | Zetulule | 1.00 |
| us/e0aa7e6f | Lyon | LION | 1.00 |
| us/e5185c1a | than | FEN | 1.00 |
| us/e5671e2a | buyed | bite | 1.00 |
| us/e6ef5696 | Look | literally | 1.00 |
| us/ed786bd6 | can't | Khant! | 1.00 |
| us/f4c5f285 | piece | Peace. | 1.00 |
| us/f79f39aa | nurse | Nisses | 1.00 |
| uk/50d9a1b9 | I'll | I am. | 0.50 |

