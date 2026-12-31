# Garde-fous de build.py pour Amis (31/12), sans navigateur : la page de test ne part jamais en ligne, le mode est dit et écrit,
# l'ouverture à tous reste refusée tant que l'adresse des signalements est fictive. Lancer depuis dev/ : python3 testbuildamis.py
# (recompile dist/ et index.local.html sans Amis à la fin ; FR_CONTACT est remis tel quel)
import json, os, re, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); PY = sys.executable; R = {"ok": 0, "bad": 0}
def check(n, c, i=""): R["ok" if c else "bad"] += 1; print(("OK   " if c else "FAIL ") + n + ("" if c else f"  ({i})"), flush=True)
def build(target, **e):
  env = {k: v for k, v in os.environ.items() if not k.startswith("AMIS_")}; env.update(e)
  r = subprocess.run([PY, "-X", "utf8", "build.py", target], cwd=D, env=env, capture_output=True, text=True, encoding="utf-8"); return r.returncode, (r.stdout + r.stderr).strip()
ver = lambda: json.load(open(f"{D}/dist/version.json", encoding="utf-8"))
rc, out = build("--pwa", AMIS_TEST="1")
check("AMIS_TEST refusé pour la mise en ligne (--pwa)", rc != 0 and "mise en ligne" in out, (rc, out[-200:]))
rc, out = build("--pwa", AMIS_TEST="1", AMIS_TEST_PWA="1")
check("AMIS_TEST + AMIS_TEST_PWA (tests seulement) : compilé, mode « test » dit et écrit", rc == 0 and out.endswith("Amis : test") and ver().get("amis") == "test", (rc, out[-120:], ver()))
rc, out = build("--pwa", AMIS_ESSAI="1")
check("AMIS_ESSAI : mode « essai » dit et écrit", rc == 0 and out.endswith("Amis : essai") and ver().get("amis") == "essai", (rc, out[-120:], ver()))
rc, out = build("--pwa", AMIS_ESSAI="1", AMIS_TEST="1", AMIS_TEST_PWA="1")
check("AMIS_ESSAI avec AMIS_TEST : refusé", rc != 0, (rc, out[-120:]))
src = open(f"{D}/src/friendsclean.js", encoding="utf-8").read()
try:
  for a in ["contact@example.com", "aide@appli.example", "x@sub.example.org", "a@b.test", ""]:
    open(f"{D}/src/friendsclean.js", "w", encoding="utf-8", newline="").write(re.sub(r'const FR_CONTACT = "[^"]*"', f'const FR_CONTACT = "{a}"', src))
    rc, out = build("--local", AMIS_OPEN="1"); check(f"AMIS_OPEN refusé avec l'adresse fictive « {a} »", rc != 0 and "encore fictive" in out, (rc, out[-120:]))
finally: open(f"{D}/src/friendsclean.js", "w", encoding="utf-8", newline="").write(src)
rc, out = build("--pwa")
check("sans rien : mode « normal » dit et écrit", rc == 0 and out.endswith("Amis : normal") and ver().get("amis") == "normal", (rc, out[-120:], ver()))
build("--local")
print(f"\n{R['ok']} OK, {R['bad']} FAIL"); sys.exit(1 if R["bad"] else 0)
