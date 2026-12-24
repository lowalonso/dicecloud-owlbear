"""Põe ?v=VERSAO em todos os imports locais, scripts e CSS, para o iframe do Owlbear não ficar preso no cache.
Uso: python3 versionar.py 1.1.1  (rode a cada publicação)."""
import re, sys, pathlib
v = sys.argv[1]
raiz = pathlib.Path(__file__).parent
for f in list(raiz.glob("*.js")) + list(raiz.glob("*.html")) + [f for p in ("mestre", "abismo") for e in ("js", "html") for f in raiz.glob(f"{p}/*.{e}")]:
    s = f.read_text()
    novo = re.sub(r'((?:from|import)\s*\(?\s*"|src="|href="|new URL\("|AQUI\(")(\.{1,2}/[^"?]+\.(?:js|css|json|html))(?:\?v=[^"]*)?"', lambda m: f'{m[1]}{m[2]}?v={v}"', s)
    if novo != s:
        f.write_text(novo)
        print("versionado:", f.relative_to(raiz))

# Manifests: a página do painel e a de fundo também levam a versão.
import json
for f in [raiz / "manifest.json", raiz / "mestre" / "manifest.json", raiz / "abismo" / "manifest.json"]:
    m = json.loads(f.read_text())
    for obj, k in [(m.get("action", {}), "popover"), (m, "background_url")]:
        if obj.get(k):
            obj[k] = obj[k].split("?")[0] + f"?v={v}"
    f.write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n")
    print("manifest:", f.relative_to(raiz))
