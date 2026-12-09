"""Contrôle automatique des fichiers audio : chaque MP3 est retranscrit par Whisper
(faster-whisper, hors ligne) et comparé au texte attendu.

Usage :
    node tools/audio-texts.js > /tmp/texts.json
    python -I tools/verify_audio.py /tmp/texts.json [--voices DOSSIER_DES_VOIX] [--model small.en] [--all]

- Sans option, seuls les fichiers nouveaux ou modifiés sont contrôlés (état gardé dans audio/verification.json).
- Avec --voices, un fichier dont la retranscription diffère est régénéré avec d'autres réglages
  (débit plus lent, moins de variation), jusqu'à 4 essais ; on garde la version la mieux reconnue.
- Écrit audio/VERIFICATION.md : bilan et liste des fichiers encore différents, pour écoute humaine.

Limites : la retranscription vérifie que la phrase est intelligible et complète ; elle ne juge pas
finement l'accent ni l'intonation. Sur un mot isolé, Whisper se trompe souvent (homophones, mots
très courts) : le contrôle des mots est indicatif.
"""
import argparse
import json
import os
import re
import subprocess
import tempfile
import wave

import numpy as np
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE = os.path.join(ROOT, "audio", "verification.json")
MODELS = {"us": "en_US-kristin-medium", "uk": "en_GB-cori-high"}
# (length_scale, noise_scale, noise_w_scale) essayés dans l'ordre quand un fichier est mal reconnu.
VARIANTS = [(1.12, 0.5, 0.6), (1.2, 0.35, 0.5), (1.0, 0.667, 0.8), (1.15, 0.6, 0.9)]

NUM = {"0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven",
       "8": "eight", "9": "nine", "10": "ten", "11": "eleven", "12": "twelve", "15": "fifteen", "20": "twenty",
       "25": "twenty five", "30": "thirty", "50": "fifty", "100": "one hundred", "1990": "nineteen ninety",
       "2019": "twenty nineteen", "1st": "first", "2nd": "second", "3rd": "third"}
CONTR = {"i'm": "i am", "you're": "you are", "he's": "he is", "she's": "she is", "it's": "it is", "we're": "we are",
         "they're": "they are", "isn't": "is not", "aren't": "are not", "don't": "do not", "doesn't": "does not",
         "didn't": "did not", "can't": "can not", "cannot": "can not", "won't": "will not", "i'll": "i will",
         "i've": "i have", "i'd": "i would", "haven't": "have not", "hasn't": "has not", "there's": "there is",
         "what's": "what is", "that's": "that is", "let's": "let us", "wasn't": "was not", "weren't": "were not",
         "couldn't": "could not", "shouldn't": "should not", "wouldn't": "would not", "you'll": "you will",
         "we'll": "we will", "it'll": "it will", "where's": "where is", "how's": "how is", "o'clock": "",
         "mustn't": "must not", "you've": "you have", "we've": "we have", "they've": "they have"}
SPELL = {"colour": "color", "favourite": "favorite", "centre": "center", "travelling": "traveling",
         "organise": "organize", "realise": "realize", "theatre": "theater", "mum": "mom", "ok": "okay",
         "programme": "program", "cancelled": "canceled", "neighbour": "neighbor", "mrs": "missus", "mr": "mister"}
# Mots isolés : formes que l'oreille (et Whisper) ne peut pas distinguer.
HOMO = [{"to", "two", "too"}, {"there", "their"}, {"here", "hear"}, {"for", "four"}, {"no", "know"},
        {"our", "hour"}, {"by", "buy", "bye"}, {"i", "eye"}, {"be", "bee"}, {"see", "sea"}, {"meet", "meat"},
        {"right", "write"}, {"one", "won"}, {"new", "knew"}, {"week", "weak"}, {"where", "wear"},
        {"a", "eh", "hey"}, {"an", "and", "anne"}, {"at", "add"}, {"in", "inn"}, {"its", "it is"},
        {"would", "wood"}, {"ate", "eight"}, {"son", "sun"}, {"your", "you are"}, {"ms", "miss", "mizz"}]


def norm(s):
    s = s.lower().replace("’", "'")
    s = re.sub(r"\be[- ]?mail", "email", s)
    s = re.sub(r"\bco[- ]?worker", "coworker", s)
    s = re.sub(r"\bm\.?s\.?(?=\s|$)", "ms", s)
    s = s.replace("-", " ")
    s = re.sub(r"(\d+)(am|pm)\b", r"\1 \2", s)
    s = re.sub(r"[^a-z0-9' ]", " ", s)
    out = []
    for w in s.split():
        w = w.strip("'")
        w = CONTR.get(w, w)
        for x in w.split():
            x = NUM.get(x, x)
            for y in x.split():
                out.append(SPELL.get(y, y))
    return [w for w in out if w]


def wer(ref, hyp, word=False):
    r, h = norm(ref), norm(hyp)
    if word and len(r) == 1 and len(h) == 1 and any(r[0] in g and h[0] in g for g in HOMO):
        return 0.0
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            cur = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev, d[j] = d[j], cur
    return d[len(h)] / max(1, len(r))


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True).stdout
    return float(out or 0)


def score(text, hyp, word, path):
    # Un mot isolé qui dure plus de 2 s est un bafouillage de la synthèse, quelle que soit la retranscription.
    e = wer(text, hyp, word)
    if word and duration(path) > 2.0:
        e = max(e, 1.0) + 1.0
    return e


def load(path):
    raw = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1",
                          "-ar", "16000", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def hear(model, path, text):
    # Le texte attendu n'est PAS donné à Whisper : la retranscription doit venir du son seul.
    segs, _ = model.transcribe(load(path), language="en", beam_size=5, vad_filter=False,
                               condition_on_previous_text=False)
    return " ".join(s.text.strip() for s in segs)


def encode(wav, mp3):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", wav, "-af", "adelay=80:all=1",
                    "-ac", "1", "-ar", "22050", "-b:a", "40k", mp3], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("texts")
    ap.add_argument("--voices")
    ap.add_argument("--model", default="small.en")
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    texts = json.load(open(a.texts, encoding="utf-8"))
    state = json.load(open(STATE, encoding="utf-8")) if os.path.exists(STATE) and not a.all else {}
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    voices = {}
    wanted = set()
    done = fixed = 0
    for acc in ("us", "uk"):
        for t in texts:
            key = acc + "/" + t["id"]
            wanted.add(key)
            p = os.path.join(ROOT, "audio", acc, t["id"] + ".mp3")
            size = os.path.getsize(p)
            old = state.get(key)
            if old and old.get("text") == t["text"] and old.get("size") == size:
                continue
            word = t["kind"] == "w"
            hyp = hear(model, p, t["text"])
            e = score(t["text"], hyp, word, p)
            tries = 0
            if e > 0 and a.voices:
                from piper_tts import PiperVoice, SynthesisConfig
                if acc not in voices:
                    voices[acc] = PiperVoice.load(os.path.join(a.voices, MODELS[acc] + ".onnx"))
                with tempfile.TemporaryDirectory() as tmp:
                    # Mot isolé : Piper bafouille parfois sur un texte très court ; un point final le stabilise.
                    plans = [(v, sfx) for sfx in ((".", "") if word else ("",)) for v in VARIANTS]
                    for (ls, ns, nw), sfx in plans:
                        tries += 1
                        wav, mp3 = os.path.join(tmp, "v.wav"), os.path.join(tmp, "v%d.mp3" % tries)
                        with wave.open(wav, "wb") as wf:
                            voices[acc].synthesize_wav(t["text"] + sfx, wf, syn_config=SynthesisConfig(
                                length_scale=ls, noise_scale=ns, noise_w_scale=nw))
                        encode(wav, mp3)
                        h2 = hear(model, mp3, t["text"])
                        e2 = score(t["text"], h2, word, mp3)
                        if e2 < e:
                            os.replace(mp3, p)
                            hyp, e, size = h2, e2, os.path.getsize(p)
                            if e == 0:
                                fixed += 1
                                break
            state[key] = {"text": t["text"], "kind": t["kind"], "heard": hyp, "wer": round(e, 3), "size": size,
                          "tries": tries}
            done += 1
            if done % 100 == 0:
                print("contrôlés : %d" % done, flush=True)
                json.dump(state, open(STATE, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    state = {k: v for k, v in state.items() if k in wanted}
    json.dump(state, open(STATE, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)

    def part(kind):
        rows = [(k, v) for k, v in sorted(state.items()) if v["kind"] == kind]
        return rows, [r for r in rows if r[1]["wer"] > 0]

    s_rows, s_bad = part("s")
    w_rows, w_bad = part("w")
    redo = sum(1 for v in state.values() if v.get("tries") and v["wer"] == 0)
    with open(os.path.join(ROOT, "audio", "VERIFICATION.md"), "w", encoding="utf-8") as f:
        f.write("# Vérification automatique des fichiers audio\n\n")
        f.write("Chaque fichier a été retranscrit par Whisper (faster-whisper, modèle `%s`), sans lui donner le texte "
                "attendu, puis la retranscription a été comparée au texte. Un fichier mal reconnu a été régénéré "
                "avec d'autres réglages (jusqu'à 4 essais) et la version la mieux reconnue a été gardée.\n\n" % a.model)
        f.write("| | Contrôlés | Retranscription identique | Écarts restants |\n|---|---|---|---|\n")
        f.write("| Phrases (US + UK) | %d | %d (%.1f %%) | %d |\n" % (
            len(s_rows), len(s_rows) - len(s_bad), 100.0 * (len(s_rows) - len(s_bad)) / max(1, len(s_rows)), len(s_bad)))
        f.write("| Mots isolés (US + UK) | %d | %d (%.1f %%) | %d |\n\n" % (
            len(w_rows), len(w_rows) - len(w_bad), 100.0 * (len(w_rows) - len(w_bad)) / max(1, len(w_rows)), len(w_bad)))
        f.write("Fichiers corrigés par régénération : %d.\n\n" % redo)
        f.write("Un écart n'est pas forcément une erreur de prononciation : Whisper se trompe aussi, surtout sur "
                "les phrases très courtes, les noms propres et les mots isolés (le contrôle des mots est donc "
                "indicatif). Les écarts sont listés ci-dessous pour une écoute humaine.\n\n")
        for title, bad in (("Phrases", s_bad), ("Mots isolés", w_bad)):
            if not bad:
                continue
            f.write("## %s\n\n| Fichier | Texte attendu | Retranscription | WER |\n|---|---|---|---|\n" % title)
            for k, v in sorted(bad, key=lambda r: -r[1]["wer"]):
                f.write("| %s | %s | %s | %.2f |\n" % (k, v["text"].replace("|", "/"), v["heard"].replace("|", "/"), v["wer"]))
            f.write("\n")
    subprocess.run(["python3", "-I", os.path.join(ROOT, "tools", "pack_audio.py")], check=True)
    print(json.dumps({"controles": done, "corriges": fixed, "phrases": len(s_rows), "phrases_ecarts": len(s_bad),
                      "mots": len(w_rows), "mots_ecarts": len(w_bad)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
