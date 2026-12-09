# Vérification automatique des fichiers audio

Chaque phrase a été retranscrite par Whisper (faster-whisper, modèle small.en) puis comparée au texte attendu.

- Phrases contrôlées : 486 (US + UK)
- Retranscription identique : 445 (91.6 %)
- Écarts : 41

Un écart n'est pas forcément une erreur de prononciation : Whisper peut aussi se tromper, surtout sur des phrases très courtes. Les écarts sont listés pour écoute humaine.

| Accent | Fichier | Texte attendu | Retranscription | WER |
|---|---|---|---|---|
| us | 6363a098 | My coworker speaks Spanish. | My co-workers speak Spanish. | 0.75 |
| us | e1965d73 | My colleague speaks Spanish. | My colleagues speak Spanish. | 0.50 |
| uk | 6363a098 | My coworker speaks Spanish. | My co-worker speaks Spanish. | 0.50 |
| uk | b89ccf86 | Can I have a tea and a croissant, please? | And I have a tea in the croissant piece. | 0.44 |
| us | 9d51cec7 | My co-worker speaks Spanish. | My co-workers speak Spanish. | 0.40 |
| us | 0c287282 | I was born in 1990. | I was born in 1980-90. | 0.40 |
| uk | 4698726c | I like tea very much. | I liked you very much. | 0.40 |
| uk | d39b8a3d | He does not like fish. | It is not like fish. | 0.40 |
| us | aad26c82 | Is there a pharmacy near here? | Is there a pharma singer here? | 0.33 |
| uk | 262a328f | I did not get your email. | I did not get your e-mail. | 0.33 |
| uk | 1d7d9988 | I have not got your email. | I have not got your e-mail. | 0.33 |
| uk | a888835c | I will send the file tonight. | I will send the file to lite | 0.33 |
| uk | e5ff213d | I'd like a coffee, please. | It's like a coffee, please. | 0.33 |
| uk | 79b9b081 | Hello, I have a reservation for Martin. | Hello, I have a reservation from Artin. | 0.29 |
| uk | d7ed30f7 | It is cold today. | It is called today. | 0.25 |
| uk | ba33fdeb | I would like to speak to Ms Smith. | I would like to speak to M.S. Smith. | 0.25 |
| uk | fadf33b2 | Does he speak English? | Thus he speak English. | 0.25 |
| uk | 06d9cd92 | I work on Monday. | A work on Monday | 0.25 |
| uk | 5e3b4945 | There are two rooms. | There are two runes. | 0.25 |
| uk | 87ca518e | Where does he work? | Why does he work? | 0.25 |
| us | 36894a56 | I have a black cat. | I have a black hat. | 0.20 |
| us | 661a8d48 | How much is the ticket? | How much is a ticket? | 0.20 |
| us | 40ff4435 | Can I pay by credit card? | Can I pay by credit code? | 0.17 |
| us | 3be3858c | I have got a black cat. | I have got a black hat. | 0.17 |
| us | 6408fad0 | What time does the meeting start? | What time does a meeting start? | 0.17 |
| us | 30cc451c | How many bags do you have? | How many beds do you have? | 0.17 |
| us | 44c7a475 | I'll send the file tonight. | I'll send a file tonight. | 0.17 |
| uk | 1866b50b | I would like a coffee, please. | I would like a puffy, please. | 0.17 |
| uk | c1e88e5f | Can I have the bill, please? | Can I have the bell, please? | 0.17 |
| uk | 27f202ba | Paul and his wife work here. | Hall and his wife work here. | 0.17 |
| uk | 30cc451c | How many bags do you have? | How many banks do you have? | 0.17 |
| uk | f3b50f16 | I have never taken a plane. | I have never taken a pain. | 0.17 |
| us | f20788b2 | Currently I am looking for a job. | Currently I am looking for job | 0.14 |
| us | e04ecd67 | I will send the file this evening. | I will send a file this evening. | 0.14 |
| uk | 9a0a23d6 | Can I have a glass of water, please? | and I have a glass of water, please." | 0.12 |
| uk | 5a1a0275 | At the weekend I like reading and cooking. | At the weekend I like weeding and cooking. | 0.12 |
| us | 606708c1 | Could I have a tea and a croissant, please? | Could I have a tea and a kwasa, please? | 0.11 |
| us | bd044e94 | Where do you work? Do you like your job? | What do you work? Do you like your job? | 0.11 |
| uk | 1a763989 | I don't understand. Can you speak more slowly? | I don't understand, and you speak more slowly. | 0.11 |
| uk | f3f81812 | I am a teacher and I work in a school. | I am a teacher and I work in school. | 0.10 |
| uk | 98f662ba | I am sorry, I will be ten minutes late for the meeting. | I'm sorry, I will be 10 minutes late for meeting. | 0.08 |
