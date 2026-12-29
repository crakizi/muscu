// ===================== DESSINER UNE CARTE À PARTAGER : OUTILS COMMUNS ET LISTE DES MODÈLES (24/12/2026) =====================
// Un modèle = un fichier à part (exemple : cartedisque.js), qui s'ajoute à la liste : CD_MODELES.push({ id, name, draw, for }).
//   draw(carte, { sq, tr, who }) → { w: 1080, h: 1920 ou 1080 (carré), bg, items } ; bg = null si le fond est transparent (tr)
//   for: "tour" (facultatif) : modèle réservé à ce style de carte (tour, ko, monstre, une, avis), pris tout seul ; sans « for » : modèle au choix
// carte : voir cartes.js (crCards). items : cercles { t: "c" }, tracés { t: "p" }, textes { t: "t" }. Pour chacun : o = opacité, rot = [degrés, x, y].
// Couleur (fill, stroke, bg) : "#RRGGBB" ou dégradé { g: [x1, y1, x2, y2], c: [[0, "#…"], [1, "#…"]] }. Une étape de dégradé peut avoir une opacité en 3e.
// Une photo { t: "i" } est toujours le premier élément. ff: "serif" = police de titre déjà sur l'appareil (Didot) : aucune police à charger.
// À partir de deux modèles au choix, « Partager » montre le choix du modèle tout seul. Mêmes modèles sur l'iPhone : mobile/src/data/carte-modeles.ts
// (testcartes.py compare tous les modèles des deux applis, point par point).
const CD_MODELES = [];
const cdLibres = () => CD_MODELES.filter(m => !m.for);
const cdModele = (id, k) => (k && CD_MODELES.find(m => m.for === k)) || cdLibres().find(m => m.id === id) || cdLibres()[0]; // modèle retiré depuis : le premier
const cdCard = (c, o) => { o = o || {}; return cdModele(o.m, c.k).draw(c, o); };
const cdR = v => Math.round(v * 100) / 100;
// largeur d'un texte gras, sans mesurer (l'iPhone ne sait pas mesurer avant de dessiner) : large exprès, pour ne jamais dépasser
const cdW = s => { let n = 0; for (const c of String(s)) n += /[iljtfrI.,:;'’!|()·\u202f\u00a0 ]/.test(c) ? 0.33 : /[mwMWœŒ@%]/.test(c) ? 0.94 : /[A-ZÀ-Þ]/.test(c) ? 0.74 : 0.61; return n; };
// lignes équilibrées : jamais de « … », jamais un mot coupé
function cdWrap(s, fs, max) {
  const W = String(s).trim().split(/\s+/), fit = m => { const L = []; let c = ""; W.forEach(w => { const t = c ? c + " " + w : w; if (c && cdW(t) * fs > m) { L.push(c); c = w; } else c = t; }); if (c) L.push(c); return L; };
  const L = fit(max); if (L.length < 2) return L; let best = L;
  for (let m = max; m > max * 0.4; m -= max * 0.02) { const k = fit(m); if (k.length > L.length) break; best = k; } return best;
}
// nom : 3 tailles selon sa longueur, puis 2 ou 3 lignes ; un nom encore trop long (exercice perso) rétrécit
function cdName(s, base, max) {
  const n = String(s).length; let fs = base * (n <= 26 ? 1 : n <= 42 ? 0.84 : 0.7), L = cdWrap(s, fs, max);
  for (let k = 0; k < 30 && (L.length > 3 || L.some(x => cdW(x) * fs > max)); k++) { fs *= 0.92; L = cdWrap(s, fs, max); } return { fs, L };
}
// ---------- vers l'écran (web) ----------
const CD_FONT = "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,Arial,sans-serif";
const CD_SERIF = "Didot,'Bodoni 72','Bodoni MT','Playfair Display','Noto Serif Display',Georgia,serif";
const cdEsc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
let cdN = 0; // numéro des dégradés : plusieurs cartes dans la même page
function cdSvg(g, attr) {
  const defs = [], col = x => { if (!x || typeof x === "string") return x || "none"; const id = "cdg" + ++cdN; defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x.g[0]}" y1="${x.g[1]}" x2="${x.g[2]}" y2="${x.g[3]}">${x.c.map(k => `<stop offset="${k[0]}" stop-color="${k[1]}"${k[2] == null ? "" : ` stop-opacity="${k[2]}"`}/>`).join("")}</linearGradient>`); return `url(#${id})`; };
  const one = i => { const s = cdItem(i, col); return i.o == null && !i.rot ? s : `<g${i.o == null ? "" : ` opacity="${i.o}"`}${i.rot ? ` transform="rotate(${i.rot.join(" ")})"` : ""}>${s}</g>`; };
  const body = (g.bg ? `<rect width="${g.w}" height="${g.h}" fill="${col(g.bg)}"/>` : "") + g.items.map(one).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.w} ${g.h}" font-family="${CD_FONT}" translate="no" ${attr || ""}>${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${body}</svg>`;
}
function cdItem(i, col) {
  if (i.t === "i") return `<image${i.ill ? ' data-ill="1"' : ""} href="${cdEsc(i.src)}" x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" preserveAspectRatio="none"/>`;
  if (i.t === "c") return `<circle cx="${i.x}" cy="${i.y}" r="${i.r}" fill="${col(i.fill)}"${i.stroke ? ` stroke="${col(i.stroke)}" stroke-width="${i.sw}" stroke-opacity="${i.so}"` : ""}/>`;
  if (i.t === "p") return `<path d="${i.d}" fill="${col(i.fill)}"${i.stroke ? ` stroke="${col(i.stroke)}" stroke-width="${i.sw}" stroke-linecap="${i.cap}" stroke-linejoin="round"` : ""}/>`;
  const at = `x="${i.x}" y="${i.y}" font-size="${i.fs}" font-weight="${i.fw}" text-anchor="${i.a || "middle"}"${i.ff ? ` font-family="${CD_SERIF}"` : ""}`;
  // fond transparent : une ombre douce sous le texte (trois contours légers : même rendu sur le web et sur l'iPhone, sans filtre)
  const sh = i.halo ? [0.3, 0.18, 0.08].map((k, n) => `<text ${at} fill="none" stroke="#000" stroke-opacity="${[0.1, 0.16, 0.3][n]}" stroke-width="${cdR(i.fs * k)}" stroke-linejoin="round">${cdEsc(i.s)}</text>`).join("") : "";
  return `${sh}<text ${at} fill="${col(i.fill)}">${cdEsc(i.s)}</text>`;
}
// l'image à partager : PNG, 1080 de large (le fond transparent reste transparent)
// La photo est peinte directement, puis le reste par-dessus : une image placée dans un SVG peut sortir vide sur Safari
async function cdPng(g) {
  const ph = g.items[0] && g.items[0].t === "i" ? g.items[0] : null, pic = ph && await new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error("photo")); im.src = ph.src; });
  const fond = ph && ph.ill && typeof g.bg === "string" ? g.bg : null; // le personnage : posé sur la couleur, pas à sa place
  if (ph) g = Object.assign({}, g, { bg: null, items: g.items.slice(1) });
  return new Promise((ok, ko) => {
    const im = new Image(), url = URL.createObjectURL(new Blob([cdSvg(g, `width="${g.w}" height="${g.h}"`)], { type: "image/svg+xml" }));
    im.onload = () => { try { const cv = document.createElement("canvas"); cv.width = g.w; cv.height = g.h; const c = cv.getContext("2d"); if (fond) { c.fillStyle = fond; c.fillRect(0, 0, g.w, g.h); } if (ph) c.drawImage(pic, ph.x, ph.y, ph.w, ph.h); c.drawImage(im, 0, 0, g.w, g.h); URL.revokeObjectURL(url); cv.toBlob(b => (b ? ok(b) : ko(new Error("image"))), "image/png"); } catch (e) { ko(e); } };
    im.onerror = () => { URL.revokeObjectURL(url); ko(new Error("image")); }; im.src = url;
  });
}
