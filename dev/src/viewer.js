// ===================== VISIONNEUSE 3D (app iPhone) =====================
// Page autonome générée par `python3 build.py --viewer` : Three.js + scene3d.js + body3d.js + anim.js + ce fichier.
// Elle n'affiche que le mannequin animé de la fiche exercice, muscles qui travaillent en rouge qui clignotent
// (même code que l'app web). Elle marche hors ligne : le modèle body2.bin est à côté de la page.
// Entrée : viewer.html?p=<JSON encodé> ou window.viewerShow({ prim, sec, focus, pat, view, dark, colors: { prim, bg, accent } }).
// Sortie : messages { type: "ready" | "error", error } vers l'app (window.ReactNativeWebView).
const VIEW = { p: { prim: [], sec: [], focus: [], pat: "curl", view: "front", dark: false, colors: {} } };
// ce que les fichiers 3D attendent de l'app web (version minimale, sans données)
const S = { bodySkin: false, bodyIso: false, bodyBones: true };
const MUSCLES = {};
const EX = {};
const $ = sel => document.querySelector(sel), $$ = sel => [...document.querySelectorAll(sel)];
const esc = s => String(s ?? "");
const isDark = () => !!VIEW.p.dark;
const hexOf = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? parseInt(c.slice(1), 16) : null;
function dsHex(name, fallback) {
  const c = VIEW.p.colors || {};
  const v = { "--musc-prim": c.prim, "--surface-sunken": c.bg, "--mus-accent": c.accent, "--accent": c.accent }[name];
  return hexOf(v) ?? fallback;
}
const getEx = id => ({ id, name: "", prim: VIEW.p.prim || [], sec: VIEW.p.sec || [], focus: VIEW.p.focus || [] });
function muscleSVG() { return ""; }
const post = o => { try { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(o)); } catch (e) {} };

function viewerShow(p) {
  VIEW.p = Object.assign({}, VIEW.p, p || {});
  document.documentElement.style.background = document.body.style.background = VIEW.p.colors?.bg || (isDark() ? "#262A31" : "#EEEFF1");
  EX_ANIM.__v = PATTERNS[VIEW.p.pat] ? VIEW.p.pat : "still"; // le mouvement demandé ; inconnu → immobile, jamais un faux mouvement (30/11)
  const h = $("#v");
  // une nouvelle scène à chaque affichage : couleurs du thème (clair / sombre) à jour
  if (V3.scenes.body) { try { V3.scenes.body.renderer.dispose(); } catch (e) {} V3.scenes.body.renderer.domElement.remove(); delete V3.scenes.body; }
  h.innerHTML = "";
  bodyMount(h, { prim: VIEW.p.prim, sec: VIEW.p.sec, focus: VIEW.p.focus, view: VIEW.p.view, anim: "__v", work: true });
  BODY.loading.then(() => setTimeout(() => { frameWork(); post({ type: "ready" }); }, 120), e => post({ type: "error", error: String(e && e.message || e) }));
}
// cadrage serré sur la zone qui travaille (haut du corps) pour bien voir le clignotement ; corps entier pour les jambes
const UPPER = /^(delt|triceps|biceps|brach|pec|lats|traps|rot_cuff|teres|forearm|abs|obliq|serratus)/;
function frameWork() {
  const S3 = V3.scenes.body; if (!S3 || !ANIM.A) return;
  const work = (VIEW.p.prim || []).concat(VIEW.p.sec || []); if (!work.length || !work.every(m => UPPER.test(m))) return;
  const names = ["chest", "neck", "clavL", "clavR", "uaL", "uaR", "faL", "faR", "hdL", "hdR"], B = S3.grp.userData.bones;
  const bb = new THREE.Box3(), v = new THREE.Vector3();
  [0, 0.5, 1].forEach(t => { applyPose(S3.grp, ANIM.A, ANIM.B, t); S3.grp.updateMatrixWorld(true); names.forEach(n => B[n] && bb.expandByPoint(B[n].getWorldPosition(v))); });
  applyPose(S3.grp, ANIM.A, ANIM.B, 0); bb.expandByScalar(0.2);
  const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  const dir = S3.cam.position.clone().sub(S3.controls.target).normalize(), d = Math.max(0.95, Math.max(sz.x, sz.y, sz.z) * 1.45);
  S3.controls.target.copy(c); S3.cam.position.copy(c).add(dir.multiplyScalar(d)); S3.controls.update(); S3.dirty = performance.now() + 500;
}
window.viewerShow = viewerShow;
window.addEventListener("error", e => post({ type: "error", error: String(e.message) }));
BODY.url = "./";
window.addEventListener("DOMContentLoaded", () => {
  let p = window.__VIEWER_P || {}; // posé par l'app iPhone avant le chargement
  if (!window.__VIEWER_P) try { p = JSON.parse(decodeURIComponent((location.search.match(/[?&]p=([^&]*)/) || [])[1] || "%7B%7D")); } catch (e) {}
  viewerShow(p);
});
