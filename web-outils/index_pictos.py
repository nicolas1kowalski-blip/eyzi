#!/usr/bin/env python3
"""
L'index des pictogrammes ARASAAC pour la version web d'Eyzi : mot français
normalisé → ids, les plus téléchargés d'abord (le même ordre que l'index de
l'application Windows, desktop/tools/arasaac_core.py).
Usage : python index_pictos.py <all-fr.json> <sortie.json>
(all-fr.json : https://api.arasaac.org/api/pictograms/all/fr)
"""
import json, sys, unicodedata, re

def norm(s):
    s = unicodedata.normalize("NFD", (s or "").lower().strip().replace("’", "'"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r'[!?.,;:«»"]+', " ", s)
    return " ".join(s.split())

tous = json.load(open(sys.argv[1], encoding="utf-8"))
entrees = []
for p in tous:
    if p.get("sex") or p.get("violence"): continue
    kws = []
    for k in p.get("keywords") or []:
        for w in (k.get("keyword"), k.get("plural")):
            w = norm(w)
            if w and w not in kws: kws.append(w)
    if kws: entrees.append((int(p.get("downloads") or 0), p["_id"], kws))
entrees.sort(key=lambda e: -e[0])
mots = {}
for _, pid, kws in entrees:
    for w in kws:
        l = mots.setdefault(w, [])
        if pid not in l and len(l) < 8: l.append(pid)
# « tartine » → le plus téléchargé des libellés qui commencent par ce mot (« tartine à la tomate »)
tetes = {}
for _, pid, kws in entrees:
    for w in kws:
        sp = w.find(" ")
        if sp >= 3 and w[:sp] not in tetes: tetes[w[:sp]] = pid
out = {"source": "ARASAAC (Gouvernement d'Aragon), CC BY-NC-SA", "mots": {w: l for w, l in sorted(mots.items())}, "tetes": tetes}
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(entrees), "pictos,", len(mots), "mots")
