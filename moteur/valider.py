"""Contrôle un ou plusieurs épisodes avant de les accepter. Usage : python moteur/valider.py <episode>..."""
import json, pathlib, re, sys
js = pathlib.Path("moteur/scene.js").read_text("utf8"); son = pathlib.Path("moteur/son.py").read_text("utf8")
def cles(nom, src=js):
    """Clés de premier niveau de tous les objets littéraux « nom = { » ou « Object.assign(nom, { »."""
    out = set()
    for m in re.finditer(rf"(?:const {nom} = |Object\.assign\({nom}, |^{nom}=)\{{", src, re.M):
        i, n, cle, q = m.end(), 1, True, None
        while n:
            c = src[i]
            if not q and src.startswith(("//", "/*"), i): i = src.index(*(("\n", i) if src[i + 1] == "/" else ("*/", i))) + 1; continue
            if q: q = None if c == q and src[i - 1] != "\\" else q
            elif cle and (k := re.match(r"\s*(?:/\*.*?\*/\s*)?[\"']?(\w+)[\"']?\s*(:|,|\}|\()", src[i:])) and n == 1:
                out.add(k[1]); i += k.end(1); i += src[i] in "'\""; cle = False; continue
            elif c in "'\"`": q = c
            elif c in "{([": n += 1
            elif c in "})]": n -= 1
            elif c == "," and n == 1: cle = True
            i += 1
    return out
LIEUX, CAMS, FORMES, ACT, HEROS = map(cles, ("LIEUX", "CAMS", "FORMES", "ACT", "HEROS")); QUI = cles("WHO") | cles("PERSOS")
AMB = cles("AMB", son); SONS = set(re.findall(r's=="(\w+)"', son))
OPT = {"mot", "plan", "a", "lieu", "cam", "qui", "foule", "d", "fov", "vers", "penche", "secousse", "large", "nuit", "son", "bulle", "tableau", "porte", "mer", "ballon", "caisse", "panneau",
       "barreaux", "alarme", "arret", "rouge1", "socle", "cle", "lampe", "pigeon", "objet", "texte"}
def controle(ep):
    e = json.loads(pathlib.Path(f"episodes/{ep}.json").read_text("utf8")); f = []
    def ok(c, m):
        if not c: f.append(m)
    def num(v, a, b, m): ok(isinstance(v, (int, float)) and not isinstance(v, bool) and a <= v <= b, f"{m} = {v!r}, attendu entre {a} et {b}")
    def pos(v, m, n=(3,)):
        ok(isinstance(v, list) and len(v) in n, f"{m} : liste de {n} nombres attendue")
        for x in v if isinstance(v, list) else []: num(x, -15, 15, m)
    ok(set(e) <= {"titre", "heros", "figurants", "ambiance", "legende", "hashtags", "lignes", "panneau"}, f"champs inconnus : {set(e) - {'titre','heros','figurants','ambiance','legende','hashtags','lignes','panneau'}}")
    ok(e.get("heros") in HEROS, f"heros inconnu : {e.get('heros')}"); ok(e.get("ambiance") in AMB, f"ambiance inconnue : {e.get('ambiance')}"); ok(isinstance(e.get("panneau", {}), dict), "panneau invalide")
    ok(e.get("figurants") == "livreurs" or isinstance(e.get("figurants"), int) and 1 <= e["figurants"] <= 9, "figurants : 1 à 9, ou « livreurs »")
    for k, n in (("titre", 60), ("legende", 150), ("hashtags", 100)):
        v = e.get(k, ""); ok(isinstance(v, str) and 3 <= len(v) <= n, f"{k} : 3 à {n} caractères"); ok(not re.search(r"@|https?:|www\.", str(v)), f"{k} : ni lien ni mention")
    L = e.get("lignes", []); ok(11 <= len(L) <= 16, f"{len(L)} lignes, attendu 11 à 16"); ok(bool(L) and L[0]["texte"].startswith("Dans cette ville"), "la première ligne commence par « Dans cette ville »")
    vus, avant = [], None
    for i, l in enumerate(L):
        t = l.get("texte", ""); ok(3 <= len(t) <= 95, f"ligne {i} : 3 à 95 caractères"); num(l.get("pause", .3), .1, 1.6, f"ligne {i} pause"); ok(bool(l.get("plans")) and l["plans"][0].get("mot") == 0, f"ligne {i} : le premier plan a mot = 0"); prec = -1
        for p in l.get("plans", []):
            ou = f"ligne {i}, plan {p.get('mot')}"; ok(set(p) <= OPT, f"{ou} : options inconnues {set(p) - OPT}"); m = p.get("mot"); ok(m == "fin" or isinstance(m, int) and prec < m < len(re.findall(r"[\w'’-]+", t)), f"{ou} : mot invalide")
            prec = m if isinstance(m, int) else 999; ok(p.get("plan") in {"scene", "objet", "lit", "panneau"}, f"{ou} : plan scene, objet, lit ou panneau"); ok(p.get("lieu", "ville") in LIEUX, f"{ou} : lieu inconnu {p.get('lieu')}"); vus.append(p.get("lieu"))
            if p.get("plan") == "panneau": ok(bool(e.get("panneau")), f"{ou} : panneau non décrit")
            if p.get("plan") == "lit": ok(p.get("a", "rien") in ACT, f"{ou} : action inconnue")
            if p.get("plan") == "objet": ok(p.get("objet") in {"telephone", "lettre"} and 1 <= len(p.get("texte", "").split("|")) <= 4, f"{ou} : objet telephone ou lettre, 1 à 4 lignes de texte")
            if p.get("plan") == "scene":
                ok(p.get("cam") in CAMS, f"{ou} : cam inconnue {p.get('cam')}"); num(p.get("d", 6), 4, 12, f"{ou} d"); num(p.get("fov", 40), 30, 75, f"{ou} fov"); num(p.get("penche", 0), -.2, .2, f"{ou} penche")
                sujet = p.get("qui") or p.get("foule") or p.get("tableau") or p.get("pigeon") or p.get("ballon") or p.get("lieu") in ("plage", "entree"); ok(bool(sujet), f"{ou} : image vide")
                v = p.get("vers", [0, 1.95, 0]); pos(v, f"{ou} vers")
                for q in p.get("qui", []):
                    ok(set(q) <= {"q", "p", "a", "va", "vite", "pose", "bulle", "nom"}, f"{ou} : options de personnage inconnues"); ok(q.get("q") in QUI, f"{ou} : personnage inconnu {q.get('q')}"); ok(q.get("a", "rien") in ACT, f"{ou} : action inconnue {q.get('a')}")
                    pos(q.get("p", [0, 0, 0]), f"{ou} p", (3, 4)); ok(len(q.get("bulle", "")) <= 17, f"{ou} : bulle de 17 caractères au plus")
                    if "va" in q: pos(q["va"], f"{ou} va", (2,))
                    if p.get("cam") == "gros" and len(p["qui"]) == 1 and "va" not in q: ok(abs(q.get("p", [0])[0] - v[0]) < .6 and abs(q.get("p", [0, 0])[1] - v[2]) < .9, f"{ou} : gros plan, mais vers ne vise pas le personnage")
                if (g := p.get("foule")): ok(g.get("forme") in FORMES and g.get("a", "rien") in ACT, f"{ou} : foule invalide"); num(g.get("n", 6), 1, 14, f"{ou} foule n")
                if "son" in p: ok(p["son"] in SONS, f"{ou} : son inconnu {p['son']}")
                for k, n in (("porte", 2), ("mer", 2), ("cle", 3), ("lampe", 3), ("pigeon", 3), ("ballon", 3), ("caisse", 2), ("panneau", 2)):
                    if k in p: pos(p[k], f"{ou} {k}", (n,))
                s = json.dumps({k: v for k, v in p.items() if k != "mot"}, sort_keys=True); ok(s != avant, f"{ou} : même plan que le précédent"); avant = s
    n = sum(len(l.get("plans", [])) for l in L); ok(16 <= n <= 30, f"{n} plans, attendu 16 à 30"); ok(len(set(vus)) >= 2 or vus[:1] != ["ville"], "tout se passe dans la rue")
    autres = [json.loads(q.read_text("utf8"))["titre"].lower() for q in pathlib.Path("episodes").glob("*.json") if q.stem != ep]; ok(e.get("titre", "").lower() not in autres, "titre déjà utilisé")
    return f
if __name__ == "__main__":
    if sys.argv[1:] == ["liste"]:
        for k in ("LIEUX", "CAMS", "FORMES", "ACT", "HEROS", "QUI", "AMB", "SONS"): print(k, ":", ", ".join(sorted(globals()[k])))
        sys.exit()
    mal = 0
    for ep in sys.argv[1:]:
        try: f = controle(ep)
        except Exception as x: f = [f"fichier illisible : {type(x).__name__} {x}"]
        print(ep, "OK" if not f else "REFUSÉ"); [print("  -", m) for m in f]; mal += bool(f)
    sys.exit(1 if mal else 0)
