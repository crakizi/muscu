// ===================== RANGS : L'ACCÈS, SANS LE CALCUL (lot 2, 29/12/2026, cahier privé « profil, communauté et rangs ») =====================
// Décidé au cahier : sept rangs (Bois → Légende), un rang par sport, la muscu aussi par exercice, la nutrition le sien ; trois étoiles par rang.
// Le calcul n'est PAS décidé : aucun rang, aucun point, aucun palier n'est inventé ici. Les pages montrent les blasons et « les rangs arrivent bientôt ».
// Facultatif (on peut les cacher), gratuit, jamais d'après le poids ou les calories.
// Les images (provisoires) : UN SEUL ENDROIT, mobile/assets/rangs/rang-<clé>.webp (460 × 460). Pour en changer une : remplacer le fichier
// (même nom) ET augmenter RANG_V ci-dessous, sinon ceux qui l'ont déjà vue gardent l'ancienne (le cache des images est gardé pour toujours).
// Sur le site, build.py les copie dans rangs/ ; elles ne se chargent qu'à l'ouverture d'une page des rangs.
const RANGS = [["bois", "Bois"], ["bronze", "Bronze"], ["argent", "Argent"], ["or", "Or"], ["platine", "Platine"], ["diamant", "Diamant"], ["legende", "Légende"]];
const RANG_V = 1; // version des blasons
const rangImg = k => `rangs/rang-${k}.webp?v=${RANG_V}`; // site : copiés par build.py --pwa ; aperçu local : par build.py --local (dev/rangs, ignoré par git)
const rangsHidden = () => !!(profile().hideRanks);
// les rangs prévus, selon « Mon app sert à » (aucun n'est calculé) : un par sport pratiqué dans l'app, la muscu par exercice, la nutrition
function rangKinds() {
  const m = pfMode(), L = [];
  if (m !== "nutri") L.push(["muscu", `<svg viewBox="0 0 24 24">${ICONS.workout}</svg>`, "Musculation", "un rang pour la muscu"], ["exos", `<svg viewBox="0 0 24 24">${ICONS.progress}</svg>`, "Par exercice", "un rang pour chaque exercice"]);
  if (m !== "muscu") L.push(["nutri", PF_FORK, "Nutrition", "il montera quand tu notes tes repas"]);
  return L;
}
const rgBlason = (k, cls = "") => `<img class="rgb ${cls}" src="${rangImg(k)}" alt="" width="460" height="460" loading="lazy" decoding="async">`;
// trois étoiles en relief, vides tant que rien n'est calculé
const rgStars = (n = 0) => `<div class="rgstars" aria-label="${n} étoile${n > 1 ? "s" : ""} sur 3">${[0, 1, 2].map(i => `<span class="rgst${i < n ? " on" : ""}">★</span>`).join("")}</div>`;
// le cercle en trois traits autour du blason (un trait par étoile)
const rgRing = (n = 0) => `<svg class="rgring" viewBox="0 0 100 100" aria-hidden="true">${[0, 1, 2].map(i => { const a0 = (-90 + i * 120 + 6) * Math.PI / 180, a1 = (-90 + (i + 1) * 120 - 6) * Math.PI / 180, r = 46;
  return `<path class="${i < n ? "on" : ""}" d="M${50 + r * Math.cos(a0)} ${50 + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${50 + r * Math.cos(a1)} ${50 + r * Math.sin(a1)}"/>`; }).join("")}</svg>`;

// ---------- dans la carte de Moi (crochets de profilonglet.js) ----------
function pfRankLineHTML() { return rangsHidden() ? "" : `<button class="rgline" data-act="rgOpen">Les rangs arrivent bientôt ›</button>`; }
function pfRankBadgeHTML() { return rangsHidden() ? "" : `<button class="rgbadge" data-act="rgOpen" aria-label="Mon rang">${rgBlason("bois", "shade")}</button>`; }

// ---------- page « Mon rang » ----------
function rgMonHTML() {
  const rows = rangKinds().map(([k, ic, n, sub]) => `<div class="entry rgrow"><span class="pfi" aria-hidden="true">${ic}</span><div class="grow"><div class="b">${n}</div><div class="xs mut">${sub}</div></div><span class="xs mut">bientôt</span></div>`).join("");
  return `${statusBanner()}<div class="row pfmh"><button class="ghost amback" data-act="pfBack" aria-label="Retour">‹</button><h1 style="margin:0">Mon rang</h1></div>
    <div class="card rghero"><div class="rgcirc">${rgRing(0)}${rgBlason("bois", "shade")}</div>${rgStars(0)}
      <div class="b rgsoon">Les rangs arrivent bientôt</div><p class="xs rgsub">Tu n'as encore aucun rang : rien n'est compté pour l'instant.</p></div>
    <div class="card"><h2>Tes rangs</h2>${rows}<p class="xs mut" style="margin:8px 0 0">Facultatif et gratuit. Jamais d'après ton poids ni tes calories.</p></div>
    <button class="sec rgall" data-act="rgAll">Voir tous les rangs ›</button>
    <button class="ghost small rghide" data-act="rgHide">Cacher les rangs</button>`;
}

// ---------- page « Tous les rangs » ----------
function rgBodyHTML(i) {
  const [k, n] = RANGS[i], last = i === RANGS.length - 1;
  return `<div class="b rgname">${last ? "?" : n}</div>${rgStars(0)}
    <div class="rglist"><h2>${last ? "Le dernier rang reste secret" : "Amis à ce rang"}</h2>
      <p class="sm mut" style="margin:0">${typeof amisOn === "function" && amisOn() ? "Tes amis de ce rang apparaîtront ici." : "Tes amis de ce rang apparaîtront ici quand les Amis seront ouverts."}</p></div>`;
}
function rgTousHTML() {
  const i = Math.max(0, Math.min(RANGS.length - 1, S.rgSel || 0));
  const strip = RANGS.map(([k, n], j) => `<button class="rgcell${j === i ? " on" : ""}" data-act="rgSel" data-v="${j}" aria-label="${j === RANGS.length - 1 ? "Rang secret" : n}">${rgBlason(k, j === RANGS.length - 1 ? "secret" : j === i ? "" : "shade")}</button>`).join("");
  return `${statusBanner()}<div class="row pfmh"><button class="ghost amback" data-act="rgBack" aria-label="Retour">‹</button><h1 style="margin:0">Tous les rangs</h1></div>
    <div class="rgstrip" data-i="${i}">${strip}</div><div class="rgbody">${rgBodyHTML(i)}</div>
    <p class="xs mut c">Trois étoiles par rang, puis on passe au suivant.</p>
    <div class="rgme"><span class="pfav">${pfKettle()}</span><div class="grow"><div class="b">Toi</div><div class="xs mut">Les rangs arrivent bientôt</div></div></div>`;
}
Object.assign(PF_SUBS, { rang: rgMonHTML, rangs: rgTousHTML });

// glisser la rangée des blasons : celui du milieu est choisi, la liste change dessous (sans tout redessiner)
function rgCenter(st) { const r = st.getBoundingClientRect(), mid = r.left + r.width / 2; let best = 0, d = 1e9;
  [...st.children].forEach((c, j) => { const b = c.getBoundingClientRect(), x = Math.abs(b.left + b.width / 2 - mid); if (x < d) { d = x; best = j; } }); return best; }
function rgPick(st, j) {
  if (j === (S.rgSel || 0)) return; S.rgSel = j;
  [...st.children].forEach((c, n) => { c.classList.toggle("on", n === j); const im = c.querySelector("img"); if (im && n !== RANGS.length - 1) im.classList.toggle("shade", n !== j); });
  const b = document.querySelector(".rgbody"); if (b) { b.innerHTML = rgBodyHTML(j); if (typeof i18nTree === "function") try { i18nTree(b); } catch (e) {} }
}
if (typeof document !== "undefined") {
  let tm = 0;
  document.addEventListener("scroll", e => { const st = e.target; if (!st.classList || !st.classList.contains("rgstrip")) return;
    clearTimeout(tm); tm = setTimeout(() => rgPick(st, rgCenter(st)), 90); }, true);
}
// la rangée s'ouvre centrée sur le rang choisi
(function () { const r0 = render; render = function () { const out = r0.apply(this, arguments); const st = document.querySelector(".rgstrip");
  if (st) { const c = st.children[S.rgSel || 0]; if (c) st.scrollLeft = c.offsetLeft - (st.clientWidth - c.offsetWidth) / 2; } return out; }; })();

Object.assign(ACT, {
  rgOpen: () => { S.tab = "profile"; S.pfSub = "rang"; render(); window.scrollTo(0, 0); },
  rgAll: () => { S.pfSub = "rangs"; S.rgFrom = "rang"; S.rgSel = 0; render(); window.scrollTo(0, 0); },
  rgBack: () => { S.pfSub = S.rgFrom === "rang" ? "rang" : null; S.rgFrom = null; render(); window.scrollTo(0, 0); },
  rgSel: el => { const st = document.querySelector(".rgstrip"), j = +el.dataset.v; if (!st) return; const c = st.children[j];
    st.scrollTo({ left: c.offsetLeft - (st.clientWidth - c.offsetWidth) / 2, behavior: "smooth" }); rgPick(st, j); },
  rgHide: () => { Store.set("profile", Object.assign({}, Store.get("profile", {}), { hideRanks: true })); S.pfSub = null; render(); window.scrollTo(0, 0); toast("Rangs cachés. Pour les revoir : Réglages › Apparence."); },
  rgShow: () => { Store.set("profile", Object.assign({}, Store.get("profile", {}), { hideRanks: !rangsHidden() })); render(); }
});
// « Apparence » (page Profil d'avant) : le réglage pour les cacher ou les remontrer
(function () { const vP = viewProfile; viewProfile = function () { const h = vP.apply(this, arguments), a = "<h2>Apparence</h2>";
  if (S.tab !== "profile" || S.pfSub || h.indexOf(a) < 0) return h;
  return h.replace(a, a + `<div class="row between rgset"><span class="sm">Rangs</span><button class="chip ${rangsHidden() ? "" : "on"}" data-act="rgShow">${rangsHidden() ? "Cachés" : "Affichés"}</button></div>`); }; })();
// sans réseau (blasons jamais encore vus) : l'image qui ne vient pas est remplacée par une forme simple d'écusson avec le nom du rang.
// Une fois vus, ils restent sur l'appareil (le service worker les garde dans le cache des images, qui survit aux mises à jour).
function rgFallback(img) {
  const k = (img.getAttribute("src").match(/rang-([a-z]+)\.webp/) || [])[1] || "bois", R = RANGS.find(r => r[0] === k) || RANGS[0], secret = img.classList.contains("secret");
  const el = document.createElement("span"); el.className = img.className + " rgfb"; el.dataset.k = k; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<b>${secret ? "?" : esc(R[1])}</b>`; img.replaceWith(el); if (typeof i18nTree === "function") try { i18nTree(el); } catch (e) {}
}
if (typeof document !== "undefined") document.addEventListener("error", e => { const t = e.target; if (t && t.tagName === "IMG" && t.classList.contains("rgb")) rgFallback(t); }, true);
