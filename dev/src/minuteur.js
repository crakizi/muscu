// ===================== MINUTEUR EFFORT / REPOS : LES ÉCRANS (24/12) =====================
// Un seul minuteur pour HIIT, Tabata, circuit, abdos, yoga et pilates (décision du 18/12), écran plein choisi par Vuthy le 24/12.
// Règles : minuteurrules.js (MN), les mêmes que l'app iPhone. Ici : réglage, écran « en cours », barre réduite, fin, sons, voix.
// - L'écran est un calque à part (#mnv), jamais redessiné par render() : une synchro au milieu d'un effort ne le touche pas.
// - Réglages : clé « minuteur » (synchronisée) { last, cfg: { hiit: { work, rest, laps, prep, ex } }, voice } ; créée au premier « Démarrer ».
// - Minuteur en marche : localStorage « muscu_minuteur » (cet appareil seulement), relu si la page se recharge.
// - Fin : une activité du jour (d-<jour>.acts), jamais une séance de muscu ; moins d'une minute d'effort : rien.
var MNS = { v: null, cfg: null, run: null, act: null, back: null, seen: null, iv: null, say: 0, beep: "", edit: null, exq: "" }; // v : set, ex, run, mini, end
const MN_KEY = "muscu_minuteur";
const mnDoc = () => Store.get("minuteur", null) || {};
const mnCfgOf = sport => MN.clean(Object.assign({}, (mnDoc().cfg || {})[sport], { sport }));
function mnOn() { return !!(MNS && MNS.run && MNS.run.over == null); } // « var » et « function » : lus par des fichiers chargés avant celui-ci
const mnKeep = () => { try { if (mnOn()) localStorage.setItem(MN_KEY, JSON.stringify({ run: MNS.run, v: MNS.v })); else localStorage.removeItem(MN_KEY); } catch (e) {} };

// ---------- sons, voix, vibrations (réglages de Profil › Sons et vibrations) ----------
SND_DEF.repos = (c, v) => sndNote(c, 440, 0, 0.28, 0.45 * v); // début du repos : un seul bip, plus grave que le décompte
const mnVoice = (c = sndCfg()) => { const own = mnDoc().voice; return MN.voiceOn(c.off, c.alert, c.voice, MNS.run ? MNS.run.cfg.ex.length : 0, typeof own === "boolean" ? own : null); };
function mnHush() { clearTimeout(MNS.say); MNS.say = 0; try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (e) {} } // Passer ou Pause coupe la phrase en cours
function mnCue(i) {
  const c = sndCfg(), S0 = MN.stepsOf(MNS.run.cfg), st = S0[i]; mnHush(); if (c.off) return;
  const k = st ? st.k : "end", snd = c.alert === "son";
  if (k !== "prep") vib(k === "work" ? [120, 80, 120] : k === "rest" ? 350 : [200, 100, 200]);
  if (snd && k !== "prep") sndPlay(k === "rest" ? "repos" : c.sound, sndVol(c));
  if (mnVoice(c)) { const t = MN.sayOf(MNS.run.cfg, i); MNS.say = setTimeout(() => sndSay(t, c), snd && k !== "prep" ? (k === "rest" ? 320 : 600) : 60); }
}
function mnBeep(v) {
  const c = sndCfg(), key = v.i + ":" + v.left; if (MNS.beep === key || c.off || !MN.beepAt(v.k, v.left, c.count)) return; MNS.beep = key;
  if (c.alert === "son") sndPlay("tick", sndVol(c)); vib(40);
}

// ---------- le moteur : relit l'heure 5 fois par seconde ----------
function mnTick() {
  if (!mnOn()) return; const now = Date.now(), r = MN.advance(MNS.run, now); MNS.run = r.run;
  if (r.run.over != null) { mnOver(now - r.run.over < 1500); return; }
  if (r.passed.length) { MNS.beep = ""; mnKeep(); if (now - (r.run.end - MN.stepsOf(r.run.cfg)[r.run.i].sec * 1000) < 1500) mnCue(r.run.i); mnDraw(); }
  const v = MN.view(r.run, now); if (!v.paused) mnBeep(v); mnPaint(v);
}
function mnLoop() { clearInterval(MNS.iv); MNS.iv = mnOn() ? setInterval(mnTick, 200) : null; if (typeof wakeSync === "function") wakeSync(); }
function mnStart(cfg) {
  if (typeof restStop === "function") restStop(); // un seul chrono : le repos s'arrête, le chrono d'une série garde son temps dans sa ligne
  if (typeof svChCur === "function") { const C = svChCur(); if (C && C.run) svChStop(true); }
  sndCtx(); // le toucher « Démarrer » autorise les sons du navigateur
  const D = clone(mnDoc()); D.last = cfg.sport; D.cfg = Object.assign({}, D.cfg, { [cfg.sport]: { work: cfg.work, rest: cfg.rest, laps: cfg.laps, prep: cfg.prep, ex: cfg.ex } }); Store.set("minuteur", D);
  Object.assign(MNS, { run: MN.start(cfg, Date.now()), v: "run", act: null, back: null, seen: null, beep: "" });
  mnKeep(); mnDraw(); mnLoop(); mnCue(0);
}
function mnSet(run, quiet) { MNS.run = run; MNS.back = null; MNS.beep = ""; if (quiet) mnHush(); if (run.over != null) return mnOver(true); mnKeep(); mnDraw(); }
// c'est fini : noté tout seul (jour du départ), « Ne pas garder » l'enlève
function mnOver(cue) {
  const r = MNS.run, k = dateKey(new Date(r.at)); let a = MN.actOf(r, latestWeight());
  if (a) {
    const d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || [];
    if (typeof liveWorkout === "function" && liveWorkout()) Object.assign(a, { kcal: 0, inW: 1 }); // pendant une séance de muscu : ces minutes sont déjà dans ses calories
    if (!d.acts.some(x => x.src === "minuteur" && x.at === a.at)) { d.acts.push(a); saveDay(k, d); }
  }
  const mini = MNS.v === "mini"; MNS.act = a ? { a, k } : null; mnKeep(); clearInterval(MNS.iv); MNS.iv = null; if (cue) mnCue(MN.stepsOf(r.cfg).length); else mnHush();
  if (mini && !a) mnClose(); else { MNS.v = mini ? "done" : "end"; mnDraw(); if (mini) setTimeout(() => { if (MNS.v === "done" && MNS.run === r) mnClose(); }, 12000); } // barre réduite : elle part toute seule, tout est noté
  if (typeof wakeSync === "function") wakeSync();
}
function mnClose() { Object.assign(MNS, { v: null, run: null, act: null, back: null, seen: null, edit: null }); mnHush(); mnLoop(); mnKeep(); mnDraw(); }
// retour après une absence : si au moins une étape est passée, « Revenir au tour N » pendant 10 s
document.addEventListener("visibilitychange", () => {
  if (!mnOn()) return; const now = Date.now();
  if (document.hidden) { MNS.seen = MNS.run.held == null ? MN.pause(MNS.run, now) : null; return; }
  const s = MNS.seen; MNS.seen = null; mnTick();
  if (s && mnOn() && s.over == null && MNS.run.i > s.i) { MNS.back = s; mnDraw(); setTimeout(() => { if (MNS.back === s) { MNS.back = null; mnDraw(); } }, 10000); }
});
// ▶ d'une série ou minuteur de repos pendant que ce minuteur tourne : on demande
function mnAskStop(then) {
  MNS.then = then; const n = MN.SPORTS[MNS.run.cfg.sport].label;
  openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 4px">Arrêter le minuteur ?</h2><p class="sm mut" style="margin:0 0 12px">${esc(n)} est en cours. Un seul chrono à la fois.</p>
    <div class="row" style="gap:8px"><button class="sec" style="flex:1" data-act="closeSheet">Le garder</button><button style="flex:1" data-act="mnStopYes">Arrêter</button></div></div>`);
}

// ---------- dessin ----------
const MN_ICO = {
  down: `<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  x: `<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  on: `<path d="M3 9.500v5h4l5 4.500v-14l-5 4.500z" fill="currentColor"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  off: `<path d="M3 9.500v5h4l5 4.500v-14l-5 4.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>`,
  pause: `<path d="M7 4h3.600v16H7zM13.400 4H17v16h-3.600z" fill="currentColor"/>`, play: `<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>`,
  skip: `<path d="M4 5v14l10.500-7zM16.500 5h3v14h-3z" fill="currentColor"/>`, ok: `<path d="M5 13l4.500 4.500L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` };
const mnI = (n, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${MN_ICO[n]}</svg>`;
const MN_ROWS = [["work", "Effort"], ["rest", "Repos"], ["laps", "Tours"], ["prep", "Préparation"]];
const mnValHTML = k => { const t = k === "laps" ? String(MNS.cfg.laps) : MN.valTxt(MNS.cfg[k]); return `<button class="mnval" data-act="mnEdit" data-k="${k}" aria-label="${MN_ROWS.find(r => r[0] === k)[1]} : ${t}. Toucher pour écrire">${t}</button>`; };
function mnSetHTML() {
  const c = MNS.cfg;
  return `<div class="mntop"><button class="mnib" data-act="mnX" aria-label="Fermer">${mnI("x")}</button><b>Minuteur</b><span class="mnib ghosted"></span></div>
    <div class="mnbody"><div class="mngrid" role="radiogroup" aria-label="Sport">${Object.entries(MN.SPORTS).map(([k, s]) => `<button role="radio" aria-checked="${k === c.sport}" class="${k === c.sport ? "on" : ""}" data-act="mnSport" data-v="${k}">${s.label}</button>`).join("")}</div>
    <div class="mncard">${MN_ROWS.map(([k, l]) => `<div class="mnrow"><span id="mnl-${k}">${l}</span><button class="mnpm" data-act="mnNud" data-k="${k}" data-v="-1" aria-label="${l} : moins" ${c[k] <= MN.LIM[k][0] ? "disabled" : ""}>−</button>
      ${MNS.edit === k ? `<input id="mnIn" type="text" inputmode="numeric" autocomplete="off" maxlength="6" value="${k === "laps" || c[k] < 60 ? c[k] : MN.clock(c[k])}" aria-labelledby="mnl-${k}">` : `${mnValHTML(k)}`}
      <button class="mnpm" data-act="mnNud" data-k="${k}" data-v="1" aria-label="${l} : plus" ${c[k] >= MN.LIM[k][1] ? "disabled" : ""}>+</button></div>`).join("")}</div>
    <button class="mnexl" data-act="mnEx"><span class="grow"><b>Exercices</b><span>${c.ex.length ? esc(c.ex.join(", ")) : "facultatif : la voix les annonce"}</span></span><em>${c.ex.length || ""} ›</em></button></div>
    <div class="mnfoot"><p>Durée : <b id="mnDur">${MN.durTxt(MN.totalSec(c))}</b></p><button class="mngo" data-act="mnGo">Démarrer</button>${inExpo() ? "" : `<p class="mnweb">Téléphone verrouillé, le web ne sonne pas.</p>`}</div>`;
}
function mnSugs() {
  const q = MNS.exq.trim(); if (q.length < 2 || typeof exSearch !== "function") return [];
  try { const D = exAddData(), seen = new Set(MNS.cfg.ex.map(x => x.toLowerCase())); return exSearch(D.items, { q, tab: "all" }, D.stats).map(x => x.name).filter(n => n.length <= 40 && !seen.has(n.toLowerCase())).slice(0, 4); } catch (e) { return []; }
}
const mnSugHTML = () => mnSugs().map(n => `<button data-act="mnExAdd" data-v="${esc(n)}">+ ${esc(n)}</button>`).join("");
function mnExHTML() {
  const L = MNS.cfg.ex;
  return `<div class="mntop"><button class="mnib" data-act="mnExBack" aria-label="Retour au réglage">${mnI("down")}</button><b>Exercices</b><span class="mnib ghosted"></span></div>
    <div class="mnbody"><p class="mnhelp">Un exercice par tour, dans cet ordre. S'il y a plus de tours, la liste recommence.</p>
    <div class="mnadd"><input id="mnExIn" type="text" autocomplete="off" maxlength="40" enterkeyhint="done" placeholder="Burpees, gainage…" aria-label="Nom de l'exercice" value="${esc(MNS.exq)}"><button data-act="mnExAdd">Ajouter</button></div>
    <div class="mnsug" id="mnSug">${mnSugHTML()}</div>
    ${L.length ? `<div class="mncard">${L.map((n, i) => `<div class="mnrow"><i>${i + 1}</i><span class="grow">${esc(n)}</span><button class="mnpm" data-act="mnExDel" data-v="${i}" aria-label="Retirer ${esc(n)}">${mnI("x", 18)}</button></div>`).join("")}</div>` : `<p class="mnhelp">Sans exercice, l'écran montre seulement « Effort » et « Repos ».</p>`}</div>
    <div class="mnfoot"><button class="mngo" data-act="mnExBack">OK</button></div>`;
}
// sous le chiffre : ce qui vient ensuite (MN.nextOf choisit les mots) ; pendant le repos, le nom seul (décidé le 24/12)
function mnNextHTML(v) {
  return `<div class="mnnext"><small>${esc(v.next[0])}</small><b data-fit="${v.k === "work" ? (v.next[1] === "C'est fini !" || MNS.run.cfg.ex.length ? 38 : 30) : 54}">${esc(v.next[1])}</b></div>`;
}
function mnRunHTML(v) {
  const c = MNS.run.cfg, voix = mnVoice(), el = v.sec * v.frac;
  return `<div class="mnlv" style="animation-duration:${v.sec}s;animation-delay:-${el.toFixed(2)}s;animation-play-state:${v.paused ? "paused" : "running"}"></div>
    <div class="mntop"><button class="mnib" data-act="mnMin" aria-label="Réduire le minuteur">${mnI("down")}</button><b>${v.head}</b><button class="mnib" data-act="mnVoice" aria-pressed="${voix}" aria-label="Voix ${voix ? "allumée" : "coupée"}">${mnI(voix ? "on" : "off")}</button></div>
    <div class="mnseg" aria-hidden="true">${[...Array(v.laps)].map((_, i) => `<i class="${i < v.lap ? "on" : ""}"></i>`).join("")}</div>
    <div class="mnun"><span>${MN.SPORTS[c.sport].label}</span><span id="mnTot"></span></div>
    <div class="mntag">${v.tag}</div>
    ${MNS.back ? `<button class="mnback" data-act="mnBack">↩ Revenir ${MNS.back.i && MN.view(MNS.back, 0).lap ? `au tour ${MN.view(MNS.back, 0).lap}` : "au début"}</button>` : ""}
    ${v.ex ? `<div class="mnname" data-fit="50">${esc(v.ex)}</div>` : ""}
    <div class="mnnum" role="timer"><b id="mnN"></b></div>
    ${mnNextHTML(v)}
    <div class="mnbtns">${v.paused ? `<button class="a" data-act="mnPlay">${mnI("play")}Reprendre</button><button data-act="mnEnd">Terminer</button>` : `<button class="a" data-act="mnPause">${mnI("pause")}Pause</button><button data-act="mnSkip">${mnI("skip")}Passer</button>`}</div>
    <span class="mnsr" aria-live="polite">${v.paused ? "Pause" : esc(MN.sayOf(c, v.i))}</span>`;
}
function mnEndHTML() {
  const r = MNS.run, A = MNS.act, a = A && A.a, n = MN.SPORTS[r.cfg.sport].label, d = new Date(r.over), kc = a && MN.kcalTxt(a.kcal).replace(" kcal", "");
  if (!a) return `<div class="mnend"><h2>${n} arrêté</h2><p>Moins d'une minute d'effort : rien n'est noté.</p></div><div class="mnfoot"><button class="mngo" data-act="mnOk">OK</button></div>`;
  let cardio = false; try { cardio = dayTypeAuto(A.k).type === "cardio"; } catch (e) {}
  const cell = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  return `<div class="mnend"><div class="mnok">${mnI("ok", 48)}</div><h2>${n} terminé</h2><p>Noté ${dateKey(d) === todayKey() ? "aujourd'hui" : fmtDay(dateKey(d))} à ${d.getHours()} h ${pad(d.getMinutes())}</p>
    <div class="mnsum">${cell(MN.clock(a.sec), "durée")}${cell(a.laps, a.laps > 1 ? "tours" : "tour")}${kc ? cell(kc, "kcal") : ""}</div>
    ${cardio ? `<div class="mncardio"><span><b>Jour cardio</b><span>Pris en compte dans Nutrition</span></span>${mnI("ok")}</div>` : a.inW ? `<div class="mncardio"><span><b>Avec ta séance de muscu</b><span>Ses calories le comptent déjà</span></span>${mnI("ok")}</div>` : ""}</div>
    <div class="mnfoot"><button class="mngo" data-act="mnOk">OK</button><button class="mndrop" data-act="mnDrop">Ne pas garder</button></div>`;
}
function mnDraw() {
  const full = ["set", "ex", "run", "end"].includes(MNS.v), bar = MNS.v === "mini" || MNS.v === "done"; let el = document.getElementById("mnv"), b = document.getElementById("mnBar");
  document.documentElement.classList.toggle("mn-open", full);
  if (b && !bar) b.remove(); if (el && !full) el.remove();
  if (full) {
    const v = MNS.v === "run" ? MN.view(MNS.run, Date.now()) : null, fresh = !el || !full;
    if (!el || !el.isConnected) { el = document.createElement("div"); el.id = "mnv"; el.dataset.u = "muscu"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Minuteur effort / repos"); el.tabIndex = -1; document.body.appendChild(el);
      ["touchstart", "touchmove", "touchend"].forEach(t => el.addEventListener(t, e => e.stopPropagation(), { passive: true })); } // pas de changement d'onglet en glissant
    const old = el.querySelector(".mnbody"), y = old ? old.scrollTop : 0, kind = MNS.v;
    el.className = `mn-${kind}${v ? ` ${v.k === "work" ? "work" : "rest"}${v.paused ? " paused" : ""}` : ""}`;
    el.innerHTML = kind === "set" ? mnSetHTML() : kind === "ex" ? mnExHTML() : kind === "run" ? mnRunHTML(v) : mnEndHTML();
    const nb = el.querySelector(".mnbody"); if (nb) nb.scrollTop = y;
    if (v) { MNS.num = ""; mnPaint(v); }
    if (fresh) el.focus({ preventScroll: true });
  } else if (bar && !b) { b = document.createElement("div"); b.id = "mnBar"; b.className = "restbar mnbar"; document.body.appendChild(b); }
  if (bar) mnPaint(mnOn() ? MN.view(MNS.run, Date.now()) : null, true);
}
// chaque seconde : seulement les chiffres
function mnPaint(v, force) {
  if (MNS.v === "run" && v) {
    const n = v.left < 60 ? String(v.left) : MN.clock(v.left), N = document.getElementById("mnN"), T = document.getElementById("mnTot"); if (!N) return;
    if (T) T.textContent = "reste " + MN.clock(v.total);
    if (N.textContent !== n) { N.textContent = n; N.parentNode.setAttribute("aria-label", MN.durTxt(v.left)); }
    const key = n.length + (v.k !== "work" && v.left <= 3 ? "!" : ""); if (key !== MNS.num) { MNS.num = key; mnFit(v); }
  } else if (MNS.v === "mini" || MNS.v === "done") {
    const b = document.getElementById("mnBar"), lab = MN.SPORTS[MNS.run.cfg.sport].label; if (!b) return;
    const html = v ? `<div class="restin"><div class="svrl"><span>${lab} · ${v.k === "prep" ? "prêt ?" : `${v.k === "work" ? "effort" : "repos"} ${v.lap} sur ${v.laps}`}</span><b>${v.left < 60 ? `${v.left}<em> s</em>` : MN.clock(v.left)}</b></div>
      <button data-act="${v.paused ? "mnPlay" : "mnPause"}" aria-label="${v.paused ? "Reprendre" : "Pause"}">${mnI(v.paused ? "play" : "pause")}</button><button class="main" data-act="mnSee">Voir</button></div>`
      : `<div class="restin"><div class="svrl"><span>Noté aujourd'hui</span><b class="t">${lab} terminé</b></div><button class="main" data-act="mnSee">Voir</button></div>`;
    if (force || b._h !== html) { b.innerHTML = html; b._h = html; }
  }
}
// tailles : le plus gros possible, sans jamais couper un nom ni toucher les boutons (2 lignes au plus)
function mnFit(v) {
  const el = document.getElementById("mnv"); if (!el) return; const W = el.clientWidth, H = el.clientHeight, k = Math.min(1, W / 390, H / 800);
  el.querySelectorAll("[data-fit]").forEach(x => { let f = Math.round(+x.dataset.fit * k); x.style.fontSize = f + "px";
    while (f > 18 && (x.scrollWidth > x.clientWidth + 1 || x.offsetHeight > f * 1.05 * 2 + 4)) { f -= 2; x.style.fontSize = f + "px"; } });
  const box = el.querySelector(".mnnum"), N = document.getElementById("mnN");
  let f = Math.max(60, Math.floor(Math.min(v.k === "work" ? (v.ex ? 262 : 300) : v.left <= 3 ? 330 : 270, (box.clientHeight - 8) / 0.76))); N.style.fontSize = f + "px";
  if (N.offsetWidth > W - 32) N.style.fontSize = Math.floor(f * (W - 32) / N.offsetWidth) + "px"; // la largeur commande dès 2 chiffres
}
addEventListener("resize", () => { if (MNS.v === "run") { MNS.num = ""; mnPaint(MN.view(MNS.run, Date.now())); } });
document.addEventListener("keydown", e => { if (e.key !== "Escape" || !document.getElementById("mnv") || S.sheet) return; const f = { set: "mnX", ex: "mnExBack", run: "mnMin", end: "mnOk" }[MNS.v]; if (f) ACT[f](); });

// ---------- saisie du réglage ----------
function mnEditDone() { const k = MNS.edit, i = document.getElementById("mnIn"); if (!k) return; MNS.edit = null; const n = i ? (k === "laps" ? parseInt(i.value, 10) : MN.parse(i.value)) : null;
  if (n != null && !isNaN(n)) MNS.cfg = MN.clean(Object.assign({}, MNS.cfg, { [k]: n })); }
// toucher ailleurs garde la valeur ; seul le champ est remplacé (tout redessiner ici ferait perdre le toucher d'un bouton)
document.addEventListener("focusout", e => { const i = e.target, k = MNS.edit; if (i.id !== "mnIn" || !k || !i.isConnected) return; mnEditDone();
  setTimeout(() => { if (i.isConnected) i.outerHTML = mnValHTML(k); const d = document.getElementById("mnDur"); if (d) d.textContent = MN.durTxt(MN.totalSec(MNS.cfg)); }, 0); });
document.addEventListener("keydown", e => { if (e.key !== "Enter") return; if (e.target.id === "mnIn") { mnEditDone(); mnDraw(); } else if (e.target.id === "mnExIn") { e.preventDefault(); ACT.mnExAdd(null); } });
document.addEventListener("input", e => { if (e.target.id !== "mnExIn") return; MNS.exq = e.target.value; const s = document.getElementById("mnSug"); if (s) s.innerHTML = mnSugHTML(); });

Object.assign(ACT, {
  mnOpen: () => { if (typeof closeSheet === "function" && S.sheet) closeSheet(); if (mnOn()) { MNS.v = "run"; mnDraw(); return; } Object.assign(MNS, { v: "set", run: null, act: null, edit: null, cfg: mnCfgOf(mnDoc().last || "hiit") }); mnDraw(); },
  mnX: () => { MNS.edit = null; mnClose(); },
  mnSport: el => { mnEditDone(); MNS.cfg = mnCfgOf(el.dataset.v); mnDraw(); },
  mnNud: el => { mnEditDone(); const k = el.dataset.k, v = el.dataset.v; MNS.cfg = Object.assign({}, MNS.cfg, { [k]: MN.nudge(k, MNS.cfg[k], +v) }); mnDraw(); const b = document.querySelector(`#mnv .mnpm[data-k="${k}"][data-v="${v}"]`); if (b) b.focus({ preventScroll: true }); },
  mnEdit: el => { mnEditDone(); MNS.edit = el.dataset.k; mnDraw(); const i = document.getElementById("mnIn"); if (i) { i.focus(); i.select(); } },
  mnEx: () => { mnEditDone(); MNS.exq = ""; MNS.v = "ex"; mnDraw(); },
  mnExBack: () => { if (MNS.exq.trim()) mnExPut(MNS.exq); MNS.exq = ""; MNS.v = "set"; mnDraw(); },
  mnExAdd: el => { mnExPut(el && el.dataset.v ? el.dataset.v : MNS.exq); MNS.exq = ""; mnDraw(); const i = document.getElementById("mnExIn"); if (i) i.focus(); },
  mnExDel: el => { const ex = MNS.cfg.ex.slice(); ex.splice(+el.dataset.v, 1); MNS.cfg = Object.assign({}, MNS.cfg, { ex }); mnDraw(); },
  mnGo: () => { mnEditDone(); mnStart(MNS.cfg); },
  mnPause: () => mnSet(MN.pause(MNS.run, Date.now()), true),
  mnPlay: () => { sndCtx(); mnSet(MN.resume(MNS.run, Date.now())); },
  mnSkip: () => { const i = MNS.run.i; mnSet(MN.skip(MNS.run, Date.now()), true); if (mnOn() && MNS.run.i !== i) mnCue(MNS.run.i); },
  mnEnd: () => { MNS.run = MN.finish(MNS.run, Date.now()); mnOver(false); },
  mnBack: () => { const s = MNS.back; if (s) mnSet(MN.resume(s, Date.now()), true); },
  mnMin: () => { MNS.v = "mini"; mnKeep(); mnDraw(); },
  mnSee: () => { MNS.v = mnOn() ? "run" : "end"; mnKeep(); mnDraw(); },
  mnVoice: () => { const c = sndCfg(); if (c.off) return toast("Tous les sons sont coupés : Profil › Sons et vibrations."); const on = !mnVoice(c); if (!on) mnHush(); Store.set("minuteur", Object.assign(clone(mnDoc()), { voice: on })); mnDraw(); },
  mnStopYes: () => { const t = MNS.then; MNS.then = null; closeSheet(); if (mnOn()) { MNS.run = MN.finish(MNS.run, Date.now()); mnOver(false); const a = MNS.act; mnClose(); if (a) toast(`${a.a.type} noté : ${MN.durTxt(a.a.sec)}`); } if (t) t(); },
  mnOk: () => { mnClose(); render(); },
  mnDrop: () => { const A = MNS.act; if (A) { const d = clone(day(A.k)); d.acts = (d.acts || []).filter(x => !(x.src === "minuteur" && x.at === A.a.at)); saveDay(A.k, d); } mnClose(); render(); toast("Pas gardé"); }
});
function mnExPut(t) { MNS.cfg = MN.clean(Object.assign({}, MNS.cfg, { ex: MNS.cfg.ex.concat([String(t || "")]) })); }

// ---------- accroches : onglet Séance, menu ⏱, écran allumé, un seul chrono, Progrès ----------
// ligne de l'onglet Séance (seancetab.js) : pour déplacer l'entrée, déplacer cet appel
function mnEntryHTML() { return `<button class="svline mnentry" data-act="mnOpen" aria-label="Minuteur effort / repos. HIIT, yoga, pilates, abdos, circuits"><span class="grow"><b>⏱ Minuteur effort / repos</b><span class="xs mut">HIIT, yoga, pilates, abdos, circuits</span></span><span>›</span></button>`; }
function mnActTxt(a) { return a.src === "minuteur" && a.sec ? MN.durTxt(a.sec) : `${Math.round((+a.min || 0) * 10) / 10} min`.replace(".", ","); }
// jours avec une activité notée (minuteur, cardio, sport), pour le calendrier de Progrès › Séances
function mnActDays() { const o = {}; Store.ids("d-").forEach(id => { const d = Store.get(id), L = (d && d.acts) || []; if (L.length) o[id.slice(2)] = L; }); return o; };
function mnActCard(k, L) { return `<div class="card mnacts">${L.map(a => `<div class="row between"><div><b>${esc(a.type)}</b><div class="xs mut">${fmtDay(k)} · ${mnActTxt(a)}${a.src === "minuteur" && a.laps ? ` · ${a.laps} tour${a.laps > 1 ? "s" : ""}` : ""}</div></div>${a.kcal > 0 ? `<span class="sm mut">${MN.kcalTxt(a.kcal)}</span>` : ""}</div>`).join("")}</div>`; }
(function () {
  const rs0 = restStart; restStart = function () { if (mnOn()) return; return rs0.apply(this, arguments); }; // la série est notée, le repos ne démarre pas
  const sr0 = svRestStart; svRestStart = function (sec) { if (mnOn()) return mnAskStop(() => sr0(sec)); return sr0(sec); };
  const cg0 = svChGo; svChGo = function (i, at) { if (mnOn()) return mnAskStop(() => svChGo(i, at)); return cg0.apply(this, arguments); };
  const cg1 = ACT.chronoGo; ACT.chronoGo = function (el) { if (mnOn()) return mnAskStop(() => cg1(el)); return cg1.apply(this, arguments); };
  // page rechargée pendant un minuteur : on le retrouve au bon endroit
  try { const o = JSON.parse(localStorage.getItem(MN_KEY) || "null"); if (o && o.run && o.run.cfg && o.run.over == null && !inExpo()) { o.run.cfg = MN.clean(o.run.cfg); if (MN.stepsOf(o.run.cfg)[o.run.i]) { MNS.run = o.run; MNS.v = o.v === "mini" ? "mini" : "run"; mnBoot(); } } } catch (e) {}
})();
function mnBoot() { const go = () => { mnTick(); if (mnOn()) { mnDraw(); mnLoop(); } }; setTimeout(go, 0); }
