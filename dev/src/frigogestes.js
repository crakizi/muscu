// ===================== LE FRIGO (25/12) : glisser une ligne =====================
// ← Mangé · Jeté (jusqu'au bout = tout mangé), → Congeler. Chaque geste a son bouton sur la page du produit.
// Pointer events (doigt, WKWebView de l'app iPhone, souris) ; touch-action: pan-y laisse la page défiler de haut en bas.
// Un départ à moins de 28 px du bord gauche est laissé au geste retour. Pendant le geste S.dragging = true : une synchro qui
// arrive ne redessine pas l'écran (render attend), il est redessiné au relâchement.
const FGG = { r: null };
const FG_REST = 148, FG_REST_R = 104; // largeur des boutons découverts (← deux boutons, → un)
// fin d'un geste : si un autre doigt est déjà posé sur une ligne, l'écran attend la fin de celui-là avant de se redessiner
function fgFree() { if (FGG.r) { FGG.late = true; return; } FGG.late = false; S.dragging = false; render(); }
const fgLate = () => { if (FGG.late) setTimeout(fgFree, 60); }; // après le « click » d'un simple toucher
function fgBuzz() { const c = sndCfg(); if (c.off || c.btnVib === false) return; if (inExpo()) toNative({ type: "haptic", style: "light" }); else vib(12); } // suit « Vibration des boutons »
function fgSlide(r, x) { const f = r.querySelector(".fgfront"); f.style.transform = x ? `translateX(${x}px)` : ""; r.classList.toggle("sl", x < 0); r.classList.toggle("sr", x > 0); }
document.addEventListener("pointerdown", e => {
  const f = e.target.closest && e.target.closest(".fgrow .fgfront"); FGG.moved = false;
  if (!f) { if (S.fgOpen && !(e.target.closest && e.target.closest(".fgside"))) { S.fgOpen = null; document.querySelectorAll(".fgrow.openl,.fgrow.openr").forEach(x => { x.classList.remove("openl", "openr"); fgSlide(x, 0); }); } return; }
  if (e.button > 0 || !e.isPrimary || e.clientX < 28) return;
  const r = f.closest(".fgrow"), open = r.classList.contains("openl") ? -FG_REST : r.classList.contains("openr") ? FG_REST_R : 0;
  FGG.r = r; FGG.f = f; FGG.id = r.dataset.fgid; FGG.x = e.clientX; FGG.y = e.clientY; FGG.t = performance.now(); FGG.base = open; FGG.dx = 0; FGG.on = false; FGG.far = false; FGG.pid = e.pointerId; FGG.w = r.clientWidth;
});
document.addEventListener("pointermove", e => {
  if (!FGG.r || e.pointerId !== FGG.pid) return; const dx = e.clientX - FGG.x, dy = e.clientY - FGG.y;
  if (!FGG.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { FGG.r = null; fgLate(); return; }
    if (Math.abs(dx) < 10 || Math.abs(dx) < 1.3 * Math.abs(dy)) return;
    if (!FGG.r.isConnected) { const n = [...document.querySelectorAll(".fgrow")].find(x => x.dataset.fgid === FGG.id); if (!n) { FGG.r = null; fgLate(); return; } FGG.r = n; FGG.f = n.querySelector(".fgfront"); } // redessiné entre le toucher et le geste
    FGG.on = true; S.dragging = true; S.fgOpen = null; FGG.r.classList.add("drag"); FGG.r.classList.remove("openl", "openr"); try { FGG.f.setPointerCapture(e.pointerId); } catch (err) {}
  }
  let x = FGG.base + dx; if (x > 0 && "nofreeze" in FGG.r.dataset) x = Math.min(14, x * 0.15); FGG.dx = x; fgSlide(FGG.r, x);
  const far = -x > FGG.w * 0.62 || x > FGG.w * 0.62; if (far !== FGG.far) { FGG.far = far; FGG.r.classList.toggle("far", far); if (far) fgBuzz(); } // au bout : on sent le cran
});
function fgDrop(e, cancel) {
  const r = FGG.r; if (!r || (e && e.pointerId !== FGG.pid)) return; FGG.r = null; if (!FGG.on) { fgLate(); return; }
  FGG.moved = true; setTimeout(() => { FGG.moved = false; }, 60); const x = FGG.dx, far = FGG.far, id = FGG.id, v = Math.abs(x - FGG.base) / Math.max(1, performance.now() - FGG.t), quick = v > 0.6 && Math.abs(x - FGG.base) > 40; FGG.far = false; r.classList.remove("drag", "far");
  if (cancel) { fgSlide(r, 0); fgFree(); return; }
  if (far) { fgSlide(r, x < 0 ? -FGG.w : FGG.w); setTimeout(() => { if (FGG.r) { FGG.late = true; S.dragging = true; } else S.dragging = false; if (/^b:/.test(id)) { if (x < 0) fgLeftDo(id.slice(2), 1, "mange"); } else if (x < 0) fgDo(id, "mange"); else ACT.fgFreeze({ dataset: { v: id } }); }, 160); return; }
  const go = x < -56 || (quick && x < -20) ? -1 : x > 56 || (quick && x > 20) ? 1 : 0; S.fgOpen = go ? { id, dir: go } : null;
  fgSlide(r, 0); r.classList.toggle("openl", go < 0); r.classList.toggle("openr", go > 0); setTimeout(fgFree, 200);
}
document.addEventListener("pointerup", e => fgDrop(e)); document.addEventListener("pointercancel", e => fgDrop(e, true));
document.addEventListener("click", e => { if (FGG.moved && e.target.closest && e.target.closest(".fgrow")) { e.stopPropagation(); e.preventDefault(); } }, true); // la fin d'un geste n'est pas un toucher
// le glissement entre onglets (extras.js) ne démarre pas sur une ligne du frigo, sauf depuis le bord (geste retour)
document.addEventListener("touchstart", e => { const x = e.touches[0]?.clientX ?? 0; if (x >= 28 && e.target.closest && e.target.closest(".fgrow")) { SW.on = false; e.stopPropagation(); } }, { capture: true, passive: true });
