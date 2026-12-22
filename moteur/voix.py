"""Voix off + minutage des mots. Usage : python moteur/voix.py <episode>|tous   (garde ce qui existe déjà)"""
import asyncio, json, pathlib, sys
import edge_tts

async def phrase(texte, mp3):
    for essai in range(4):
        try:
            mots, son = [], b""
            async for c in edge_tts.Communicate(texte, "fr-FR-YvesNeural", rate="+12%", boundary="WordBoundary").stream():
                if c["type"] == "audio": son += c["data"]
                elif c["type"] == "WordBoundary": mots.append([c["text"], c["offset"] / 1e7, c["duration"] / 1e7])
            if not mots: raise RuntimeError("voix vide")
            mp3.write_bytes(son); return mots
        except Exception:
            if essai == 3: raise
            await asyncio.sleep(3 * (essai + 1))

async def episode(nom):
    ep = json.loads(pathlib.Path(f"episodes/{nom}.json").read_text("utf8")); d = pathlib.Path(f"voix/{nom}")
    textes = [l["texte"] for l in ep["lignes"]]; f = d / "mots.json"
    if f.exists() and json.loads(f.read_text("utf8"))["textes"] == textes: return print(nom, "voix déjà prête")
    d.mkdir(parents=True, exist_ok=True)
    mots = [await phrase(t, d / f"{i:02}.mp3") for i, t in enumerate(textes)]
    f.write_text(json.dumps(dict(textes=textes, mots=mots), ensure_ascii=False), "utf8"); print(nom, "voix créée")

async def main():
    noms = [p.stem for p in sorted(pathlib.Path("episodes").glob("*.json"))] if sys.argv[1] == "tous" else [sys.argv[1]]
    for n in noms: await episode(n)
asyncio.run(main())
