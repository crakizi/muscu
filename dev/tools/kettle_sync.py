# Les images du personnage (Kettle) : une seule source, mobile/assets/kettle/*.webp. Ce script fabrique dev/src/kettleimg.js pour l'app web.
# Images provisoires, faites par une IA : à redessiner avant l'App Store. Pour en changer une : remplacer le fichier .webp (même nom), puis
#   python3 dev/tools/kettle_sync.py            (--check : dit seulement si le fichier web est à jour)
import base64, os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(D, "..", "..", "mobile", "assets", "kettle"); OUT = os.path.join(D, "..", "src", "kettleimg.js")
def size(b):  # largeur et hauteur d'un WebP (VP8X, VP8L ou VP8)
  k = b[12:16]
  if k == b"VP8X": return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
  if k == b"VP8L": n = int.from_bytes(b[21:25], "little"); return (n & 0x3FFF) + 1, ((n >> 14) & 0x3FFF) + 1
  w, h = struct.unpack("<HH", b[26:30]); return w & 0x3FFF, h & 0x3FFF
L = []
for f in sorted(os.listdir(SRC)):
  if not f.endswith(".webp"): continue
  b = open(os.path.join(SRC, f), "rb").read(); w, h = size(b)
  L.append(f"  {f[len('kettle-'):-5]}: {{ w: {w}, h: {h}, src: \"data:image/webp;base64,{base64.b64encode(b).decode()}\" }}")
js = "// FICHIER FABRIQUÉ : ne pas le changer ici. Source : mobile/assets/kettle/*.webp, puis « python3 dev/tools/kettle_sync.py ».\n// Le personnage, images provisoires (à redessiner avant l'App Store).\nconst KETTLE = {\n" + ",\n".join(L) + "\n};\n"
if "--check" in sys.argv: sys.exit(0 if os.path.exists(OUT) and open(OUT, encoding="utf-8").read() == js else 1)
open(OUT, "w", encoding="utf-8", newline="\n").write(js); print(f"{len(L)} images, {len(js)} caractères")
