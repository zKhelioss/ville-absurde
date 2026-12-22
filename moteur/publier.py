"""Envoie la vidéo sur TikTok via Buffer, attend le résultat, puis note l'épisode dans publies.json."""
import base64, datetime, json, os, pathlib, sys, time, urllib.error, urllib.request
ep = sys.argv[1]; CLE = os.environ.get("BUFFER_API_KEY", "")
API = os.environ.get("BUFFER_API_URL", "https://api.buffer.com"); ENVOI = os.environ.get("BUFFER_UPLOAD_URL", "https://uploads.buffer.com/uploads")
if not CLE: sys.exit("Secret BUFFER_API_KEY absent : ajoute-le dans Settings > Secrets and variables > Actions.")

def http(url, data, h):
    q = urllib.request.Request(url, data=data, method="POST", headers={"Authorization": f"Bearer {CLE}", "User-Agent": "video-bot/1.0", **h})
    try:
        with urllib.request.urlopen(q, timeout=300) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: sys.exit(f"Buffer a répondu {e.code} : {e.read().decode('utf8', 'replace')[:500]}")

def gql(query, **v):
    r = http(API, json.dumps({"query": query, "variables": v}).encode(), {"Content-Type": "application/json"})
    if r.get("errors"): sys.exit("Erreur Buffer : " + json.dumps(r["errors"], ensure_ascii=False)[:500])
    return r["data"]

# 1. compte TikTok relié à Buffer
canaux = [(o["id"], c) for o in gql("query{account{organizations{id}}}")["account"]["organizations"]
          for c in gql("query($i:ChannelsInput!){channels(input:$i){id name service}}", i={"organizationId": o["id"]})["channels"] if c["service"] == "tiktok"]
voulu = os.environ.get("BUFFER_CHANNEL_ID", "").strip()
if voulu: canaux = [x for x in canaux if x[1]["id"] == voulu]
if len(canaux) != 1: sys.exit(f"{len(canaux)} compte(s) TikTok trouvé(s) dans Buffer, il en faut exactement un (sinon précise la variable BUFFER_CHANNEL_ID).")
org, canal = canaux[0]

# 2. envoi du fichier
f = pathlib.Path(f"travail/{ep}/{ep}.mp4"); b = f.read_bytes(); b64 = lambda s: base64.b64encode(s.encode()).decode()
if len(b) > 100 * 2**20: sys.exit("Vidéo de plus de 100 Mo, trop lourde pour un envoi simple.")
a = http(ENVOI, b, {"Tus-Resumable": "1.0.0", "Content-Type": "application/offset+octet-stream", "Upload-Length": str(len(b)), "Upload-Metadata": f"filename {b64(f.name)},organizationId {b64(org)}"})
if a["status"] != "ready": sys.exit(f"Vidéo refusée par Buffer : {a}")

# 3. publication immédiate, signalée comme contenu généré par IA
e = json.loads(pathlib.Path(f"episodes/{ep}.json").read_text("utf8"))
r = gql("mutation($i:CreatePostInput!){createPost(input:$i){... on PostActionSuccess{post{id}} ... on MutationError{message}}}", i={
    "text": f"{e['titre']}. {e['legende']}\n\n{e['hashtags']}", "channelId": canal["id"], "schedulingType": "automatic", "mode": "shareNow",
    "assets": [{"video": {"id": a["id"], "metadata": {"thumbnailOffset": 1800}}}], "metadata": {"tiktok": {"isAiGenerated": True}}})["createPost"]
if "post" not in r: sys.exit("Publication refusée : " + r.get("message", "?"))
pid = r["post"]["id"]

# 4. noter tout de suite l'épisode : jamais deux fois la même vidéo
def noter(**k):
    p = pathlib.Path("publies.json"); l = [x for x in json.loads(p.read_text("utf8")) if x["episode"] != ep]
    p.write_text(json.dumps(l + [dict(episode=ep, date=datetime.date.today().isoformat(), post=pid, **k)], ensure_ascii=False, indent=1) + "\n", "utf8")
noter(statut="envoyé")
for _ in range(int(os.environ.get("ESSAIS", "40"))):
    s = gql("query($i:PostInput!){post(input:$i){status externalLink error{message}}}", i={"id": pid})["post"]
    if s["status"] == "sent": noter(statut="publié", lien=s["externalLink"]); print("Publié :", s["externalLink"]); break
    if s["status"] == "error": noter(statut="erreur"); sys.exit("TikTok a refusé la vidéo : " + (s["error"] or {}).get("message", "?"))
    time.sleep(float(os.environ.get("PAUSE", "15")))
else: print("Envoyé, mais pas encore confirmé par TikTok : vérifie dans Buffer.")
