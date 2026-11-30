# Service worker (app web hors ligne) : photos des exercices et vignettes gardées une fois vues, mais JAMAIS une réponse
# en erreur (sinon la photo resterait cassée à vie sur cet appareil). Revue finale du catalogue, 30/11.
# Lancer depuis dev/ : python3 build.py --pwa && python3 testsw.py   (exécute dist/sw.js dans Node avec un faux navigateur)
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
HARNESS = r"""
const fs = require('fs'); const code = fs.readFileSync(process.argv[2], 'utf8');
const H = {}; const puts = []; const fetched = [];
const self = { addEventListener: (t, f) => { H[t] = f; }, skipWaiting() {}, clients: { claim() {} } };
const caches = { open: async name => ({ match: async () => undefined, put: async (k, r) => { puts.push({ name, key: typeof k === 'string' ? k : k.url }); }, addAll: async () => {} }),
  keys: async () => [], match: async () => undefined, delete: async () => true };
let next = null; const fetch = async req => { fetched.push({ url: req.url, mode: req.mode }); return next; };
const location = { origin: 'https://crakizi.github.io' };
new Function('self', 'caches', 'fetch', 'location', 'Request', code)(self, caches, fetch, location, Request);
const resp = (ok, status, type) => ({ ok, status, type, clone() { return this; } });
async function run(url, r) { puts.length = 0; fetched.length = 0; next = r; let p = null;
  H.fetch({ request: { url, method: 'GET', mode: 'no-cors' }, respondWith: x => { p = x; } }); if (p) await p;
  return { puts: puts.slice(), fetched: fetched.slice(), handled: !!p }; }
(async () => {
  const PH = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@f00c92c/exercises/Barbell_Curl/0.jpg';
  const out = {
    ok: await run(PH, resp(true, 200, 'cors')),
    err: await run(PH, resp(false, 429, 'cors')),
    opaque: await run(PH, resp(false, 0, 'opaque')),
    thumb: await run('https://crakizi.github.io/muscu/exthumbs/Barbell_Curl.jpg', resp(true, 200, 'basic')),
    other: await run('https://example.com/x.jpg', resp(true, 200, 'cors')),
  };
  console.log(JSON.stringify(out));
})();
"""
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
h = os.path.join(D, "dist", "_sw_harness.js"); open(h, "w").write(HARNESS)
try: out = json.loads(subprocess.run([NODE, h, os.path.join(D, "dist", "sw.js")], capture_output=True, text=True, check=True).stdout)
finally: os.remove(h)
check("photo de la base demandée en CORS (réponse lisible, pas opaque)", out["ok"]["fetched"] and out["ok"]["fetched"][0]["mode"] == "cors", out["ok"]["fetched"])
check("photo reçue correctement → gardée dans muscu-photos-1", [p["name"] for p in out["ok"]["puts"]] == ["muscu-photos-1"], out["ok"]["puts"])
check("photo en erreur (429) → pas gardée", not out["err"]["puts"], out["err"]["puts"])
check("réponse opaque → pas gardée", not out["opaque"]["puts"], out["opaque"]["puts"])
check("vignette du site → gardée dans muscu-photos-1", [p["name"] for p in out["thumb"]["puts"]] == ["muscu-photos-1"], out["thumb"]["puts"])
check("autre site → pas touché par le service worker", not out["other"]["handled"])
print(f"\n{RES['ok']} OK, {len(RES['bad'])} échecs" + (f" : {RES['bad']}" if RES["bad"] else ""))
sys.exit(1 if RES["bad"] else 0)
