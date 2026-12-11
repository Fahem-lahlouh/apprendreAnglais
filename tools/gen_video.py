"""Fabrique les vidéos originales de la rubrique « Comprendre des vidéos ».

Usage :
    python -I tools/gen_video.py DOSSIER_DES_VOIX

Pour chaque vidéo de js/videos.js : chaque phrase est dite par la voix américaine Piper « en_US-kristin-medium »
(données LibriVox, domaine public), une image dessinée par tools/video-scenes.js accompagne chaque phrase, et
ffmpeg assemble le tout en MP4 (H.264 + AAC, lisible sur iPhone et ordinateur).
Les durées réelles de chaque phrase sont écrites dans video/timings.js : les sous-titres et la réécoute phrase
par phrase s'appuient dessus. Sortie : video/<id>.mp4, video/<id>.jpg, video/timings.js.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

from piper_tts import PiperVoice, SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = "en_US-kristin-medium"
LEAD, GAP, TAIL = 0.7, 0.6, 1.0


def main():
    vdir = sys.argv[1]
    out = os.path.join(ROOT, "video")
    os.makedirs(out, exist_ok=True)
    videos = json.loads(subprocess.run(
        ["node", "-e", "const V=require('./js/videos.js');console.log(JSON.stringify(V.VIDEOS.map(v=>({id:v.id,cues:v.cues.map(c=>c.en)}))))"],
        cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    voice = PiperVoice.load(os.path.join(vdir, MODEL + ".onnx"))
    cfg = SynthesisConfig(length_scale=1.18)
    timings = {}
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["node", os.path.join(ROOT, "tools", "video-scenes.js"), tmp], check=True)
        for v in videos:
            frames, rate, t, cues, parts = [], None, LEAD, [], []
            for i, text in enumerate(v["cues"]):
                wav = os.path.join(tmp, f"{v['id']}-{i}.wav")
                with wave.open(wav, "wb") as wf:
                    voice.synthesize_wav(text, wf, syn_config=cfg)
                with wave.open(wav, "rb") as wf:
                    rate = wf.getframerate()
                    assert wf.getnchannels() == 1 and wf.getsampwidth() == 2
                    data = wf.readframes(wf.getnframes())
                d = len(data) / 2 / rate
                cues.append([round(t, 2), round(t + d, 2)])
                parts.append(data)
                t += d + GAP
            total = t - GAP + TAIL
            silence = lambda s: b"\0\0" * int(s * rate)
            audio = os.path.join(tmp, v["id"] + ".wav")
            with wave.open(audio, "wb") as wf:
                wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(rate)
                wf.writeframes(silence(LEAD))
                for i, data in enumerate(parts):
                    wf.writeframes(data)
                    wf.writeframes(silence(GAP if i < len(parts) - 1 else TAIL))
            # Chaque image reste affichée du début de sa phrase au début de la suivante.
            lst = os.path.join(tmp, v["id"] + ".txt")
            with open(lst, "w") as f:
                for i in range(len(cues)):
                    start = 0 if i == 0 else cues[i][0] - GAP / 2
                    end = total if i == len(cues) - 1 else cues[i + 1][0] - GAP / 2
                    img = os.path.join(tmp, f"{v['id']}-{i + 1}.png")
                    f.write(f"file '{img}'\nduration {end - start:.3f}\n")
                f.write(f"file '{img}'\n")
            mp4 = os.path.join(out, v["id"] + ".mp4")
            subprocess.run(
                ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", audio,
                 "-vf", "scale=854:480,fps=12,format=yuv420p", "-c:v", "libx264", "-profile:v", "main", "-tune", "stillimage", "-crf", "30",
                 "-g", "12", "-c:a", "aac", "-b:a", "64k", "-ar", "44100", "-ac", "1", "-t", f"{total:.2f}", "-movflags", "+faststart", mp4],
                check=True)
            os.replace(os.path.join(tmp, v["id"] + "-poster.jpg"), os.path.join(out, v["id"] + ".jpg"))
            timings[v["id"]] = {"dur": round(total, 2), "cues": cues}
            print(v["id"], round(total, 1), "s", os.path.getsize(mp4) // 1024, "Ko", flush=True)
    with open(os.path.join(out, "timings.js"), "w", encoding="utf-8") as f:
        f.write("/* Durées réelles des phrases de chaque vidéo (secondes). Fichier écrit par tools/gen_video.py : ne pas modifier à la main. */\n")
        f.write("(function (root) { const T = " + json.dumps(timings) + ";\n")
        f.write("if (typeof module === 'object' && module.exports) module.exports = T; else root.VIDEO_TIMINGS = T; })(typeof self !== 'undefined' ? self : this);\n")


if __name__ == "__main__":
    main()
