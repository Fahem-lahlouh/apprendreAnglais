"""Regroupe les MP3 en paquets et écrit audio/manifest.js.

Usage : python -I tools/pack_audio.py   (appelé aussi à la fin de gen_audio.py et de verify_audio.py)

audio/us/<id>.mp3 et audio/uk/<id>.mp3 sont les sources (un fichier par texte).
L'appli charge audio/us-<c>.mp3 : la concaténation des MP3 dont l'identifiant commence par le
chiffre hexadécimal <c> (16 paquets par accent). Le manifeste donne, pour chaque paquet, la liste
« id:taille » dans l'ordre, d'où l'appli déduit la position de chaque MP3.
Pourquoi des paquets : 32 fichiers à publier au lieu de plus de mille, et un paquet chargé sert
pour toutes les phrases qu'il contient.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = {
    "us": {"model": "en_US-kristin-medium", "lang": "en-US", "name": "Kristin (US)"},
    "uk": {"model": "en_GB-cori-high", "lang": "en-GB", "name": "Cori (UK)"},
}
HEX = "0123456789abcdef"


def main():
    A = os.path.join(ROOT, "audio")
    ids = sorted(f[:-4] for f in os.listdir(os.path.join(A, "us")) if f.endswith(".mp3"))
    # Mots isolés que le contrôle (tools/verify_audio.py) n'a pas reconnus : on ne les livre pas.
    # L'appli les fait alors dire par la voix Claude ou celle du navigateur.
    doubt = set()
    vf = os.path.join(A, "verification.json")
    if os.path.exists(vf):
        doubt = {k for k, v in json.load(open(vf, encoding="utf-8")).items() if v["wer"] > 0 and v["kind"] == "w"}
    packs = {}
    for acc in VOICES:
        packs[acc] = {}
        for c in HEX:
            part = [i for i in ids if i[0] == c and (acc + "/" + i) not in doubt]
            out = os.path.join(A, "%s-%s.mp3" % (acc, c))
            if not part:
                if os.path.exists(out):
                    os.remove(out)
                continue
            entries = []
            with open(out, "wb") as f:
                for i in part:
                    b = open(os.path.join(A, acc, i + ".mp3"), "rb").read()
                    f.write(b)
                    entries.append("%s:%d" % (i, len(b)))
            packs[acc][c] = ",".join(entries)
    manifest = {"v": 2, "voices": {k: {"lang": v["lang"], "name": v["name"], "model": v["model"]} for k, v in VOICES.items()},
                "count": len(ids), "ids": " ".join(ids), "packs": packs, "withheld": len(doubt)}
    with open(os.path.join(A, "manifest.js"), "w", encoding="utf-8") as f:
        f.write("/* Généré par tools/pack_audio.py : identifiants des enregistrements et contenu des paquets. */\n")
        f.write("(function (root) { const M = " + json.dumps(manifest, ensure_ascii=False) + ";\n")
        f.write("if (typeof module === 'object' && module.exports) module.exports = M; else root.AUDIO_MANIFEST = M;\n")
        f.write("})(typeof self !== 'undefined' ? self : this);\n")
    print("%d textes, %d paquets" % (len(ids), sum(len(p) for p in packs.values())))


if __name__ == "__main__":
    main()
