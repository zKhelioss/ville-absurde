"""Après TikTok : envoie la même vidéo sur Instagram (Reel) et YouTube (Short), si ces comptes sont reliés à Buffer."""
import base64, json, os, pathlib, sys, time, urllib.error, urllib.request
ep = sys.argv[1]; CLE = os.environ.get("BUFFER_API_KEY", "")
API = os.environ.get("BUFFER_API_URL", "https://api.buffer.com"); ENVOI = os.environ.get("BUFFER_UPLOAD_URL", "https://uploads.buffer.com/uploads")
if not CLE: sys.exit("Secret BUFFER_API_KEY absent.")

class Souci(Exception): pass

def http(url, data, h):
    q = urllib.request.Request(url, data=data, method="POST", headers={"Authorization": f"Bearer {CLE}", "User-Agent": "video-bot/1.0", **h})
    try:
        with urllib.request.urlopen(q, timeout=300) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: raise Souci(f"Buffer a répondu {e.code} : {e.read().decode('utf8', 'replace')[:500]}")
    except (urllib.error.URLError, TimeoutError) as e: raise Souci(f"Buffer injoignable : {e}")

def gql(query, **v):
    r = http(API, json.dumps({"query": query, "variables": v}).encode(), {"Content-Type": "application/json"})
    if r.get("errors"): raise Souci("Erreur Buffer : " + json.dumps(r["errors"], ensure_ascii=False)[:500])
    return r["data"]

e = json.loads(pathlib.Path(f"episodes/{ep}.json").read_text("utf8")); f = pathlib.Path(f"travail/{ep}/{ep}.mp4")
RESEAUX = {
    "instagram": {"type": "reel", "shouldShareToFeed": True, "isAiGenerated": True},
    "youtube": {"type": "short", "title": e["titre"][:100], "categoryId": "23", "privacy": "public", "madeForKids": False, "isAiGenerated": True},  # 23 = humour
}
publies = pathlib.Path("publies.json")
def entree(l): return next((x for x in l if x["episode"] == ep), None)
def noter(reseau, **k):
    l = json.loads(publies.read_text("utf8")); entree(l).setdefault("autres", {})[reseau] = k
    publies.write_text(json.dumps(l, ensure_ascii=False, indent=1) + "\n", "utf8")

def partager(reseau, org, canal):
    b = f.read_bytes(); b64 = lambda s: base64.b64encode(s.encode()).decode()
    a = http(ENVOI, b, {"Tus-Resumable": "1.0.0", "Content-Type": "application/offset+octet-stream", "Upload-Length": str(len(b)), "Upload-Metadata": f"filename {b64(f.name)},organizationId {b64(org)}"})
    if a["status"] != "ready": raise Souci(f"vidéo refusée par Buffer : {a}")
    video = {"id": a["id"]}
    if reseau == "instagram": video["metadata"] = {"thumbnailOffset": 1800}
    r = gql("mutation($i:CreatePostInput!){createPost(input:$i){... on PostActionSuccess{post{id}} ... on MutationError{message}}}", i={
        "text": f"{e['titre']}. {e['legende']}\n\n{e['hashtags']}", "channelId": canal, "schedulingType": "automatic", "mode": "shareNow",
        "assets": [{"video": video}], "metadata": {reseau: RESEAUX[reseau]}})["createPost"]
    if "post" not in r: raise Souci("publication refusée : " + r.get("message", "?"))
    pid = r["post"]["id"]; noter(reseau, post=pid, statut="envoyé")  # noté tout de suite : jamais deux fois
    for _ in range(int(os.environ.get("ESSAIS", "40"))):
        s = gql("query($i:PostInput!){post(input:$i){status externalLink error{message}}}", i={"id": pid})["post"]
        if s["status"] == "sent": noter(reseau, post=pid, statut="publié", lien=s["externalLink"]); print(f"{reseau} publié :", s["externalLink"]); return
        if s["status"] == "error": noter(reseau, post=pid, statut="erreur"); raise Souci("vidéo refusée : " + (s["error"] or {}).get("message", "?"))
        time.sleep(float(os.environ.get("PAUSE", "15")))
    print(f"{reseau} : envoyé, pas encore confirmé, vérifie dans Buffer.")

try:
    canaux = [(o["id"], c) for o in gql("query{account{organizations{id}}}")["account"]["organizations"]
              for c in gql("query($i:ChannelsInput!){channels(input:$i){id name service}}", i={"organizationId": o["id"]})["channels"]]
except Souci as x: sys.exit(str(x))
faits = (entree(json.loads(publies.read_text("utf8"))) or sys.exit("Épisode absent de publies.json : TikTok d'abord.")).get("autres", {}); soucis = []
for reseau in RESEAUX:
    c = [x for x in canaux if x[1]["service"] == reseau]
    if reseau in faits: print(f"{reseau} : déjà envoyé."); continue
    if not c: print(f"{reseau} : pas de compte relié à Buffer, ignoré."); continue
    if len(c) > 1: soucis.append(f"{reseau} : {len(c)} comptes reliés, il en faut un seul"); continue
    try: partager(reseau, c[0][0], c[0][1]["id"])
    except Souci as x: soucis.append(f"{reseau} : {x}")
if soucis: sys.exit("\n".join(soucis))
