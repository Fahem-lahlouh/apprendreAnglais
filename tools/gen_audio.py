"""Génère les fichiers audio de l'appli avec Piper (synthèse neuronale libre, hors ligne).

Usage :
    node tools/audio-texts.js > /tmp/texts.json
    python -I tools/gen_audio.py /tmp/texts.json DOSSIER_DES_VOIX

Voix utilisées (jeux de données du domaine public, LibriVox) :
    us : en_US-kristin-medium   https://huggingface.co/rhasspy/piper-voices
    uk : en_GB-cori-high
Sortie : audio/us/<id>.mp3, audio/uk/<id>.mp3 et audio/manifest.js.
Seuls les fichiers manquants sont générés ; les fichiers qui ne servent plus sont supprimés.
Les fichiers sont ensuite contrôlés par tools/verify_audio.py (retranscription automatique).
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

from piper_tts import PiperVoice, SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = {
    "us": {"model": "en_US-kristin-medium", "lang": "en-US", "name": "Kristin (US)"},
    "uk": {"model": "en_GB-cori-high", "lang": "en-GB", "name": "Cori (UK)"},
}


def main():
    texts = json.load(open(sys.argv[1], encoding="utf-8"))
    vdir = sys.argv[2]
    wanted = {t["id"] for t in texts}
    for acc, meta in VOICES.items():
        out = os.path.join(ROOT, "audio", acc)
        os.makedirs(out, exist_ok=True)
        for f in os.listdir(out):
            if f.endswith(".mp3") and f[:-4] not in wanted:
                os.remove(os.path.join(out, f))
        todo = [t for t in texts if not os.path.exists(os.path.join(out, t["id"] + ".mp3"))]
        if not todo:
            continue
        voice = PiperVoice.load(os.path.join(vdir, meta["model"] + ".onnx"))
        cfg = SynthesisConfig(length_scale=1.05)
        with tempfile.TemporaryDirectory() as tmp:
            for i, t in enumerate(todo):
                wav = os.path.join(tmp, t["id"] + ".wav")
                with wave.open(wav, "wb") as wf:
                    voice.synthesize_wav(t["text"], wf, syn_config=cfg)
                mp3 = os.path.join(out, t["id"] + ".mp3")
                # 80 ms de silence au début : certains casques Bluetooth coupent les premières millisecondes.
                subprocess.run(
                    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", wav,
                     "-af", "adelay=80:all=1", "-ac", "1", "-ar", "22050", "-b:a", "40k", mp3],
                    check=True,
                )
                if (i + 1) % 100 == 0:
                    print(f"{acc}: {i + 1}/{len(todo)}", flush=True)
    ids = sorted(wanted)
    manifest = {
        "v": 1,
        "voices": {k: {"lang": v["lang"], "name": v["name"], "model": v["model"]} for k, v in VOICES.items()},
        "count": len(ids),
        "ids": " ".join(ids),
    }
    with open(os.path.join(ROOT, "audio", "manifest.js"), "w", encoding="utf-8") as f:
        f.write("/* Généré par tools/gen_audio.py : identifiants des fichiers audio présents. */\n")
        f.write("(function (root) { const M = " + json.dumps(manifest, ensure_ascii=False) + ";\n")
        f.write("if (typeof module === 'object' && module.exports) module.exports = M; else root.AUDIO_MANIFEST = M;\n")
        f.write("})(typeof self !== 'undefined' ? self : this);\n")
    print(f"{len(ids)} textes x {len(VOICES)} voix", flush=True)


if __name__ == "__main__":
    main()
