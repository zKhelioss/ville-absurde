"""Choisit le prochain épisode jamais publié (ou celui demandé) et écrit les sorties GitHub."""
import json, os, pathlib, sys
faits = [p["episode"] for p in json.loads(pathlib.Path("publies.json").read_text("utf8"))]
tous = [p.stem for p in sorted(pathlib.Path("episodes").glob("*.json"), key=lambda p: int(p.stem.split("-")[0]))]
reste = [e for e in tous if e not in faits]; demande = os.environ.get("EPISODE", "").strip()
if demande and demande not in tous: sys.exit(f"Épisode inconnu : {demande}. Disponibles : {', '.join(tous)}")
if not demande and not reste: sys.exit("Plus aucun épisode à publier : ajoute des fichiers dans episodes/.")
ep = demande or reste[0]; apres = len([e for e in reste if e != ep]); print("Épisode :", ep, "| restants ensuite :", apres)
if "GITHUB_OUTPUT" in os.environ:
    with open(os.environ["GITHUB_OUTPUT"], "a") as f: f.write(f"episode={ep}\nrestants={apres}\n")
