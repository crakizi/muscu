# Garde-fou : la page publiée (compilée SANS AMIS_TEST) ne contient rien de la partie Amis.
# Échoue si dist/index.html ou index.local.html, compilés sans AMIS_TEST, contiennent un mot d'Amis
# (appel au serveur, liste d'amis, écran Communauté, groupes).
# Vérifie aussi qu'avec Amis (essais), aucune action n'est définie deux fois là où cela casse un autre écran (frOpen : « Ce qu'il restait »).
# Lancer depuis dev/ : python3 testsansamis.py   (recompile dist/ sans Amis à la fin)
import os, re, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); PY = sys.executable
RES = {"ok": 0, "bad": 0}
def check(name, cond, info=""):
  RES["ok" if cond else "bad"] += 1; print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info else ""), flush=True)
def build(target, amis):
  env = dict(os.environ); env.pop("AMIS_TEST", None); env.pop("AMIS_ESSAI", None)
  if amis: env["AMIS_TEST"] = "1"; env["AMIS_TEST_PWA"] = "1"
  subprocess.run([PY, "-X", "utf8", "build.py", target], cwd=D, env=env, check=True, stdout=subprocess.DEVNULL)
MOTS = ["frCall", "fr_friends", "cmView", "fr_group_", "cmGroupPageH", "frClean", "fr_publish", "fr_meal_", "mpCardH"]
# 1. avec Amis (essais) : ces mots sont bien là (sinon le test ne prouverait rien), et frOpen n'est défini qu'une fois
build("--pwa", True)
h = open(f"{D}/dist/index.html", encoding="utf-8").read()
check("avec AMIS_TEST, la page d'essai contient bien Amis", all(m in h for m in MOTS), [m for m in MOTS if m not in h])
acts = re.findall(r"^\s+(frOpen\w*):", h, re.M)
check("avec Amis : « frOpen » n'est défini qu'une fois (Ce qu'il restait s'ouvre)", acts.count("frOpen") == 1, acts)
# 2. sans Amis : la page publiée et la page locale n'en ont rien
build("--pwa", False)
h = open(f"{D}/dist/index.html", encoding="utf-8").read()
check("page publiée (dist) : aucun mot d'Amis", not [m for m in MOTS if m in h], [m for m in MOTS if m in h])
build("--local", False)
h = open(f"{D}/index.local.html", encoding="utf-8").read()
check("page locale : aucun mot d'Amis", not [m for m in MOTS if m in h], [m for m in MOTS if m in h])
print(f"\n{RES['ok']} OK, {RES['bad']} FAIL"); sys.exit(1 if RES["bad"] else 0)
