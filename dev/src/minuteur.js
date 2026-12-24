// ===================== MINUTEUR EFFORT / REPOS : LES ÉCRANS (24/12) =====================
// Le déroulé d'une séance faite pour ça (décidé par Vuthy le 24/12 : jamais un minuteur tout seul) : HIIT, Tabata, circuit, abdos, yoga,
// pilates. Règles : minuteurrules.js (MN), les mêmes que l'app iPhone. Ici : réglage de la séance, écran « en cours », barre réduite, fin, sons, voix.
// - Une séance avec minuteur = une séance du programme comme les autres (ses exercices dans `ex`) avec, en plus,
//   tm: { sport, work, rest, laps, prep }. Une ancienne version de l'app y lit une séance ordinaire.
// - « Commencer » (ACT.startW) ouvre directement l'écran en cours : un calque à part (#mnv), jamais redessiné par render().
// - En marche : localStorage « muscu_minuteur » (cet appareil seulement), relu si la page se recharge.
// - Fin : une séance de l'historique (w-…), avec tm: { sport, work, rest, laps, sec, kcal, ex: [{ id, n }] } et `ex` vide : ni séries, ni
//   records, ni volume de muscu ; jour cardio pour la nutrition. Moins d'une minute d'effort : rien.
// - Clé « minuteur » (synchronisée) : { voice }, créée seulement si on touche le haut-parleur.
var MNS = { v: null, run: null, ses: null, act: null, back: null, seen: null, iv: null, say: 0, beep: "" }; // v : run, mini, end, done
const MN_KEY = "muscu_minuteur";
const mnDoc = () => Store.get("minuteur", null) || {};
function mnOn() { return !!(MNS && MNS.run && MNS.run.over == null); } // « var » et « function » : lus par des fichiers chargés avant celui-ci
const mnKeep = () => { try { if (mnOn()) localStorage.setItem(MN_KEY, JSON.stringify({ run: MNS.run, ses: MNS.ses, v: MNS.v })); else localStorage.removeItem(MN_KEY); } catch (e) {} };

// ---------- la séance du programme ----------
// réglage d'une séance avec minuteur : jamais moins de tours que d'exercices (sinon les derniers ne passeraient jamais)
function mnCfg(t, name) { const ids = mnIds(t), c = MN.clean(Object.assign({}, t.tm, { name, ex: ids.map(id => getEx(id).name) })); return Object.assign(c, { laps: Math.max(c.laps, ids.length) }); }
function mnIds(t) { return (t.ex || []).slice(0, 30); }
function mnMin(t) { return Math.max(1, Math.round(MN.totalSec(mnCfg(t)) / 60)); }
// tout ce qu'il faut pour la dérouler (web et app iPhone, par le pont) ; null : séance ordinaire
function mnSesOf(name) { const t = program()[name]; return t && t.tm ? { cfg: mnCfg(t, name), ses: { name, ids: mnIds(t), prog: progActiveId() } } : null; }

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
function mnStart(cfg, ses) {
  if (typeof restStop === "function") restStop(); // un seul chrono : le repos s'arrête, le chrono d'une série garde son temps dans sa ligne
  if (typeof svChCur === "function") { const C = svChCur(); if (C && C.run) svChStop(true); }
  sndCtx(); // le toucher « Commencer » autorise les sons du navigateur
  Object.assign(MNS, { run: MN.start(cfg, Date.now()), ses, v: "run", act: null, back: null, seen: null, beep: "" });
  mnKeep(); mnDraw(); mnLoop(); mnCue(0);
}
function mnSet(run, quiet) { MNS.run = run; MNS.back = null; MNS.beep = ""; if (quiet) mnHush(); if (run.over != null) return mnOver(true); mnKeep(); mnDraw(); }
// c'est fini : la séance est notée toute seule (jour du départ), « Ne pas garder » l'enlève
function mnOver(cue) {
  const r = MNS.run, a = MN.actOf(r, latestWeight()), mini = MNS.v === "mini"; MNS.act = a; if (a) mnNote(a, MNS.ses);
  mnKeep(); clearInterval(MNS.iv); MNS.iv = null; if (cue) mnCue(MN.stepsOf(r.cfg).length); else mnHush();
  if (mini && !a) mnClose(); else { MNS.v = mini ? "done" : "end"; mnDraw(); if (mini) setTimeout(() => { if (MNS.v === "done" && MNS.run === r) mnClose(); }, 12000); } // barre réduite : elle part toute seule, tout est noté
  if (typeof wakeSync === "function") wakeSync();
}
// écrire la séance dans l'historique, une seule fois (aussi appelé par l'app iPhone) → jour cardio ou non
function mnNote(a, ses) {
  const id = "w-" + a.at, ids = ses.ids || [], n = {};
  if (ids.length) a.done.forEach(lap => { const x = ids[(lap - 1) % ids.length]; n[x] = (n[x] || 0) + 1; });
  if (!Store.get(id, null)) Store.set(id, { live: false, name: ses.name, start: a.at, end: a.end, cut: Math.max(0, a.end - a.at - a.sec * 1000), /* durée sans les pauses ni la préparation */ ex: [], notes: "", prog: ses.prog, lieu: ses.lieu || lieuHabituel(),
    tm: { sport: a.sport, work: a.work, rest: a.rest, laps: a.laps, sec: a.sec, kcal: a.kcal, ex: Object.keys(n).map(x => ({ id: x, n: n[x] })) } });
  try { return { cardio: dayTypeAuto(dateKey(new Date(a.at))).type === "cardio" }; } catch (e) { return { cardio: false }; }
}
function mnUnnote(at) { const w = Store.get("w-" + at, null); if (w && w.tm) Store.del("w-" + at); return true; }
function mnClose() { Object.assign(MNS, { v: null, run: null, ses: null, act: null, back: null, seen: null }); mnHush(); mnLoop(); mnKeep(); mnDraw(); }
// retour après une absence : si au moins une étape est passée, « Revenir au tour N » pendant 10 s
document.addEventListener("visibilitychange", () => {
  if (!mnOn()) return; const now = Date.now();
  if (document.hidden) { MNS.seen = MNS.run.held == null ? MN.pause(MNS.run, now) : null; return; }
  const s = MNS.seen; MNS.seen = null; mnTick();
  if (s && mnOn() && s.over == null && MNS.run.i > s.i) { MNS.back = s; mnDraw(); setTimeout(() => { if (MNS.back === s) { MNS.back = null; mnDraw(); } }, 10000); }
});
// ▶ d'une série ou minuteur de repos pendant que ce minuteur tourne : on demande
function mnAskStop(then) {
  MNS.then = then; const n = MN.title(MNS.run.cfg);
  openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 4px">Arrêter la séance ?</h2><p class="sm mut" style="margin:0 0 12px">« ${esc(n)} » est en cours. Ce qui est fait sera noté.</p>
    <div class="row" style="gap:8px"><button class="sec" style="flex:1" data-act="closeSheet">La garder</button><button style="flex:1" data-act="mnStopYes">Arrêter</button></div></div>`);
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
// ---------- réglage d'une séance (planche 2, validée le 24/12), dans « Modifier le programme » : S.pe, comme les autres séances ----------
// S.pe.mnx : liste des exercices ouverte ; S.pe.mnk : valeur en train d'être écrite ; S.pe.direct : venu de l'onglet Séance, « Enregistrer » y ramène
const mnE = () => mnCfg(peT());
function mnPutTm(o) { const c = MN.clean(Object.assign({}, mnE(), o)); peT().tm = { sport: c.sport, work: c.work, rest: c.rest, laps: c.laps, prep: c.prep }; }
const mnLow = k => (k === "laps" ? Math.max(1, mnIds(peT()).length) : MN.LIM[k][0]);
const mnValHTML = k => { const c = mnE(), t = k === "laps" ? String(c.laps) : MN.valTxt(c[k]); return `<button class="mnval" data-act="mnEdit" data-k="${k}" aria-label="${MN_ROWS.find(r => r[0] === k)[1]} : ${t}. Toucher pour écrire">${t}</button>`; };
function mnSesHTML(t) {
  const D = S.pe, c = mnE(), L = c.ex, link = (act, txt) => `<button class="ghost hlink" data-u="muscu" data-act="${act}">${esc(txt)}</button>`;
  if (D.mnx) return mnListHTML(t, link);
  return `<div class="row between">${D.direct ? link("mnCancel", "Annuler") + link("mnSave", "Enregistrer") : link("peUp", "‹ Programme") + link("peUp", "OK")}</div>
    <div class="pfield"><label for="peSName">Séance</label><input id="peSName" data-input="peSName" value="${esc(D.sel)}" maxlength="30"></div>
    <div class="mnset" data-u="muscu"><div class="mngrid" role="radiogroup" aria-label="Type de séance">${Object.entries(MN.SPORTS).map(([k, s]) => `<button role="radio" aria-checked="${k === c.sport}" class="${k === c.sport ? "on" : ""}" data-act="mnSport" data-v="${k}">${s.label}</button>`).join("")}</div>
    <div class="mncard">${MN_ROWS.map(([k, l]) => `<div class="mnrow"><span id="mnl-${k}">${l}</span><button class="mnpm" data-act="mnNud" data-k="${k}" data-v="-1" aria-label="${l} : moins" ${c[k] <= mnLow(k) ? "disabled" : ""}>−</button>
      ${D.mnk === k ? `<input id="mnIn" type="text" inputmode="numeric" autocomplete="off" maxlength="6" value="${k === "laps" || c[k] < 60 ? c[k] : MN.clock(c[k])}" aria-labelledby="mnl-${k}">` : mnValHTML(k)}
      <button class="mnpm" data-act="mnNud" data-k="${k}" data-v="1" aria-label="${l} : plus" ${c[k] >= MN.LIM[k][1] ? "disabled" : ""}>+</button></div>`).join("")}</div>
    <button class="mnexl" data-act="mnEx"><span class="grow"><b>Exercices</b><span>${L.length ? esc(L.join(", ")) : "à choisir, dans l'ordre"}</span></span><em>${L.length || ""} ›</em></button></div>
    <p class="mndur">Durée : <b id="mnDur">${MN.durTxt(MN.totalSec(c))}</b></p>
    ${D.cat ? `<p class="xs mut pnote">Programme du catalogue : tes changements créent <b>ta version</b>, l'original reste dans le catalogue.</p>` : ""}`;
}
// les exercices : même liste à glisser et même « Ajouter un exercice » que les autres séances
function mnListHTML(t, link) {
  const D = S.pe, bad = D.rmE != null && t.ex.includes(D.rmE);
  const conf = bad ? `<div class="card pconf"><b>Retirer ${esc(getEx(D.rmE).name)} ?</b><div class="row" style="gap:8px;margin-top:8px"><button class="sec grow" data-act="peRmNo">Annuler</button><button class="grow" style="background:var(--red)" data-act="peRmEOk">Retirer</button></div></div>` : "";
  return `<div class="row between">${link("mnExBack", "‹ " + D.sel)}${link("mnExBack", "OK")}</div><h1 style="margin:2px 0 6px">Exercices</h1>
    <p class="sm mut" style="margin:0 0 12px">Un exercice par tour, dans cet ordre. S'il y a plus de tours, la liste recommence.</p>
    ${conf}<div class="pdl" data-drop="peDropE">${t.ex.map((id, i) => `<div class="pdrow" data-v="${i}"><button class="editrm" data-act="peRmE" data-v="${i}" aria-label="Retirer ${esc(getEx(id).name)}">−</button>
      <div class="grow" data-act="ficheOpen" data-v="${esc(id)}"><div class="b sm">${esc(getEx(id).name)}</div></div><span class="pdh" role="button" aria-label="Glisser pour changer l'ordre">≡</span></div>`).join("") || `<p class="sm mut">Aucun exercice.</p>`}</div>
    ${t.ex.length < 30 ? link("peAddEx", "＋ Ajouter un exercice") : `<p class="xs mut">30 exercices au plus.</p>`}`;
}
// sous le chiffre : ce qui vient ensuite (MN.nextOf choisit les mots) ; pendant le repos, le nom seul (décidé le 24/12)
function mnNextHTML(v) {
  return `<div class="mnnext"><small>${esc(v.next[0])}</small><b data-fit="${v.k === "work" ? (v.next[1] === "C'est fini !" || MNS.run.cfg.ex.length ? 38 : 30) : 54}">${esc(v.next[1])}</b></div>`;
}
function mnRunHTML(v) {
  const c = MNS.run.cfg, voix = mnVoice(), el = v.sec * v.frac;
  return `<div class="mnlv" style="animation-duration:${v.sec}s;animation-delay:-${el.toFixed(2)}s;animation-play-state:${v.paused ? "paused" : "running"}"></div>
    <div class="mntop"><button class="mnib" data-act="mnMin" aria-label="Réduire la séance">${mnI("down")}</button><b>${v.head}</b><button class="mnib" data-act="mnVoice" aria-pressed="${voix}" aria-label="Voix ${voix ? "allumée" : "coupée"}">${mnI(voix ? "on" : "off")}</button></div>
    <div class="mnseg" aria-hidden="true">${[...Array(v.laps)].map((_, i) => `<i class="${i < v.lap ? "on" : ""}"></i>`).join("")}</div>
    <div class="mnun"><span class="mnttl">${esc(MN.title(c))}</span><span id="mnTot"></span></div>
    <div class="mntag">${v.tag}</div>
    ${MNS.back ? `<button class="mnback" data-act="mnBack">↩ Revenir ${MNS.back.i && MN.view(MNS.back, 0).lap ? `au tour ${MN.view(MNS.back, 0).lap}` : "au début"}</button>` : ""}
    ${v.ex ? `<div class="mnname" data-fit="50">${esc(v.ex)}</div>` : ""}
    <div class="mnnum" role="timer"><b id="mnN"></b></div>
    ${mnNextHTML(v)}
    <div class="mnbtns">${v.paused ? `<button class="a" data-act="mnPlay">${mnI("play")}Reprendre</button><button data-act="mnEnd">Terminer</button>` : `<button class="a" data-act="mnPause">${mnI("pause")}Pause</button><button data-act="mnSkip">${mnI("skip")}Passer</button>`}</div>
    <span class="mnsr" aria-live="polite">${v.paused ? "Pause" : esc(MN.sayOf(c, v.i))}</span>`;
}
function mnEndHTML() {
  const r = MNS.run, a = MNS.act, n = MN.title(r.cfg), d = new Date(r.over), k = dateKey(d), kc = a && MN.kcalTxt(a.kcal).replace(" kcal", "");
  if (!a) return `<div class="mnend"><h2>Séance arrêtée</h2><p>Moins d'une minute d'effort : rien n'est noté.</p></div><div class="mnfoot"><button class="mngo" data-act="mnOk">OK</button></div>`;
  let cardio = false; try { cardio = dayTypeAuto(dateKey(new Date(a.at))).type === "cardio"; } catch (e) {}
  const cell = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  return `<div class="mnend"><div class="mnok">${mnI("ok", 48)}</div><h2>Séance terminée</h2><p>${esc(n)}<br>Notée ${k === todayKey() ? "aujourd'hui" : fmtDay(k)} à ${d.getHours()} h ${pad(d.getMinutes())}</p>
    <div class="mnsum">${cell(MN.clock(a.sec), "durée")}${cell(a.laps, a.laps > 1 ? "tours" : "tour")}${kc ? cell(kc, "kcal") : ""}</div>
    ${cardio ? `<div class="mncardio"><span><b>Jour cardio</b><span>Pris en compte dans Nutrition</span></span>${mnI("ok")}</div>` : ""}</div>
    <div class="mnfoot"><button class="mngo" data-act="mnOk">OK</button><button class="mndrop" data-act="mnDrop">Ne pas garder</button></div>`;
}
function mnDraw() {
  const full = MNS.v === "run" || MNS.v === "end", bar = MNS.v === "mini" || MNS.v === "done"; let el = document.getElementById("mnv"), b = document.getElementById("mnBar");
  document.documentElement.classList.toggle("mn-open", full);
  if (b && !bar) b.remove(); if (el && !full) el.remove();
  if (full) {
    const v = MNS.v === "run" ? MN.view(MNS.run, Date.now()) : null, fresh = !el || !full;
    if (!el || !el.isConnected) { el = document.createElement("div"); el.id = "mnv"; el.dataset.u = "muscu"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Séance en cours"); el.tabIndex = -1; document.body.appendChild(el);
      ["touchstart", "touchmove", "touchend"].forEach(t => el.addEventListener(t, e => e.stopPropagation(), { passive: true })); } // pas de changement d'onglet en glissant
    const kind = MNS.v;
    el.className = `mn-${kind}${v ? ` ${v.k === "work" ? "work" : "rest"}${v.paused ? " paused" : ""}` : ""}`;
    el.innerHTML = kind === "run" ? mnRunHTML(v) : mnEndHTML();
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
    const b = document.getElementById("mnBar"), lab = esc(MN.title(MNS.run.cfg)); if (!b) return;
    const html = v ? `<div class="restin"><div class="svrl"><span>${lab} · ${v.k === "prep" ? "prêt ?" : `${v.k === "work" ? "effort" : "repos"} ${v.lap} sur ${v.laps}`}</span><b>${v.left < 60 ? `${v.left}<em> s</em>` : MN.clock(v.left)}</b></div>
      <button data-act="${v.paused ? "mnPlay" : "mnPause"}" aria-label="${v.paused ? "Reprendre" : "Pause"}">${mnI(v.paused ? "play" : "pause")}</button><button class="main" data-act="mnSee">Voir</button></div>`
      : `<div class="restin"><div class="svrl"><span>${lab}</span><b class="t">Séance terminée</b></div><button class="main" data-act="mnSee">Voir</button></div>`;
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
document.addEventListener("keydown", e => { if (e.key !== "Escape" || !document.getElementById("mnv") || S.sheet) return; const f = { run: "mnMin", end: "mnOk" }[MNS.v]; if (f) ACT[f](); });

// ---------- saisie du réglage ----------
function mnEditDone() { const k = S.pe && S.pe.mnk, i = document.getElementById("mnIn"); if (!k) return; S.pe.mnk = null; const n = i ? (k === "laps" ? parseInt(i.value, 10) : MN.parse(i.value)) : null;
  if (n != null && !isNaN(n)) mnPutTm({ [k]: n }); }
// toucher ailleurs garde la valeur ; seul le champ est remplacé (tout redessiner ici ferait perdre le toucher d'un bouton)
document.addEventListener("focusout", e => { const i = e.target; if (i.id !== "mnIn" || !S.pe || !S.pe.mnk || !i.isConnected) return; const k = S.pe.mnk; mnEditDone();
  setTimeout(() => { if (i.isConnected) i.outerHTML = mnValHTML(k); const d = document.getElementById("mnDur"); if (d) d.textContent = MN.durTxt(MN.totalSec(mnE())); }, 0); });
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "mnIn") { e.target.blur(); setTimeout(render, 0); } });
const mnBlur = () => { const a = document.activeElement; if (a && (a.id === "mnIn" || a.id === "peSName") && a.blur) a.blur(); };
// « + » et « − » : seuls les chiffres changent. Tout redessiner remplaçait le bouton sous le doigt, et l'appui suivant se perdait (24/12)
function mnShow() {
  const c = mnE(), i = document.getElementById("mnIn"); if (i) i.outerHTML = mnValHTML(i.getAttribute("aria-labelledby").slice(4));
  MN_ROWS.forEach(([k]) => { const v = document.querySelector(`.mnval[data-k="${k}"]`); if (v) v.outerHTML = mnValHTML(k);
    document.querySelectorAll(`.mnpm[data-k="${k}"]`).forEach(b => { b.disabled = b.dataset.v === "1" ? c[k] >= MN.LIM[k][1] : c[k] <= mnLow(k); }); });
  const d = document.getElementById("mnDur"); if (d) d.textContent = MN.durTxt(MN.totalSec(c));
}
const mnFree = (label, has) => { let n = label, k = 2; while (has(n)) n = `${label} ${k++}`; return n; };
const mnTm0 = sport => { const c = MN.clean({ sport }); return { sport, work: c.work, rest: c.rest, laps: c.laps, prep: c.prep }; };
// ouvrir le réglage depuis l'onglet Séance (web, ou page web de l'app iPhone) ; name absent : nouvelle séance dans le programme actif
function mnWeb(name, list) {
  if (S.sheet) closeSheet(); progEditStart(progActiveId()); if (!S.pe) return false; S.pe.direct = true; S.tab = "progs"; S.pvFrom = "workout";
  if (name && S.pe.sessions[name] && S.pe.sessions[name].tm) S.pe.sel = name, S.pe.mnx = !!list; else ACT.mnAddS();
  window.scrollTo(0, 0); render(); return true;
}
// réglage changé dans l'écran natif de l'iPhone : même enregistrement que « Modifier le programme » (un programme du catalogue devient sa version)
function mnSetTm(name, tm) {
  const pv = S.pv, tab = S.tab; progEditStart(progActiveId()); if (!S.pe || !S.pe.sessions[name] || !S.pe.sessions[name].tm) { S.pe = null; return false; }
  S.pe.sel = name; mnPutTm(tm); ACT.peSave(); const ok = !S.pe; S.pe = null; S.pv = pv; S.tab = tab; document.querySelectorAll(".toast").forEach(x => x.remove()); render(); return ok;
}
// retour à l'onglet Séance (natif sur l'iPhone : le pont l'affiche) ; enregistrée : son aperçu s'ouvre, avec « Commencer »
function mnBackTab(name) { S.pe = null; S.pv = { v: "list" }; S.pvFrom = null; ACT.tab({ dataset: { v: "workout" } }); if (inExpo() && window.__mb && __mb.fn && __mb.fn.toSeance) __mb.fn.toSeance(name || null); else if (name) { S.svPrev = name; openSheet(svPreviewSheet); } }

Object.assign(ACT, {
  // réglage
  mnAddS: () => { const D = S.pe, n = mnFree(MN.SPORTS.hiit.label, x => D.sessions[x]); D.order.push(n); D.sessions[n] = { warmup: false, ex: [], tm: mnTm0("hiit") }; D.sel = n; window.scrollTo(0, 0); render(); },
  mnSport: el => { mnBlur(); mnEditDone(); const D = S.pe, v = el.dataset.v, old = MN.SPORTS[peT().tm.sport] || MN.SPORTS.hiit; peT().tm = mnTm0(v);
    if (new RegExp(`^${old.label}( \\d+)?$`).test(D.sel)) peRename(mnFree(MN.SPORTS[v].label, x => x !== D.sel && D.sessions[x])); render(); }, // nom jamais changé à la main : il suit le type
  mnNud: el => { mnBlur(); mnEditDone(); const k = el.dataset.k; mnPutTm({ [k]: Math.max(mnLow(k), MN.nudge(k, mnE()[k], +el.dataset.v)) }); mnShow(); },
  mnEdit: el => { mnBlur(); mnEditDone(); S.pe.mnk = el.dataset.k; render(); const i = document.getElementById("mnIn"); if (i) { i.focus(); i.select(); } },
  mnEx: () => { mnBlur(); mnEditDone(); S.pe.mnx = true; window.scrollTo(0, 0); render(); },
  mnExBack: () => { S.pe.mnx = false; S.pe.rmE = null; window.scrollTo(0, 0); render(); },
  mnNew: () => mnWeb(null), mnReg: el => mnWeb(el.dataset.v),
  mnCancel: () => mnBackTab(""),
  mnSave: () => {
    mnBlur(); mnEditDone(); const D = S.pe; if (peRename((document.getElementById("peSName")?.value || "").trim()) === false) return toast("Ce nom est déjà pris");
    if (!peT().ex.length) { D.mnx = true; toast("Ajoute au moins un exercice"); render(); return; }
    ACT.peSave(); if (S.pe) return; document.querySelectorAll(".toast").forEach(x => x.remove()); mnBackTab(D.sel);
  },
  // en cours
  mnPause: () => mnSet(MN.pause(MNS.run, Date.now()), true),
  mnPlay: () => { sndCtx(); mnSet(MN.resume(MNS.run, Date.now())); },
  mnSkip: () => { const i = MNS.run.i; mnSet(MN.skip(MNS.run, Date.now()), true); if (mnOn() && MNS.run.i !== i) mnCue(MNS.run.i); },
  mnEnd: () => { MNS.run = MN.finish(MNS.run, Date.now()); mnOver(false); },
  mnBack: () => { const s = MNS.back; if (s) mnSet(MN.resume(s, Date.now()), true); },
  mnMin: () => { MNS.v = "mini"; mnKeep(); mnDraw(); render(); },
  mnSee: () => { MNS.v = mnOn() ? "run" : "end"; mnKeep(); mnDraw(); },
  mnVoice: () => { const c = sndCfg(); if (c.off) return toast("Tous les sons sont coupés : Profil › Sons et vibrations."); const on = !mnVoice(c); if (!on) mnHush(); Store.set("minuteur", Object.assign(clone(mnDoc()), { voice: on })); mnDraw(); },
  mnStopYes: () => { const t = MNS.then; MNS.then = null; closeSheet(); if (mnOn()) { MNS.run = MN.finish(MNS.run, Date.now()); mnOver(false); const a = MNS.act; mnClose(); if (a) toast(`Séance notée : ${MN.durTxt(a.sec)}`); } if (t) t(); },
  mnOk: () => { mnClose(); render(); },
  mnDrop: () => { if (MNS.act) mnUnnote(MNS.act.at); mnClose(); render(); toast("Pas gardée"); }
});

// ---------- accroches : « Commencer », cartes de l'onglet Séance, historique, un seul chrono ----------
// ⏱ sous le nom d'une séance avec minuteur ; et, sous « Changer de séance », de quoi en créer une
function mnLineHTML(t) { return t && t.tm ? `<div class="xs mnline">⏱ ${MN.sumTxt(mnCfg(t))}</div>` : ""; }
function mnNewHTML() { return `<button class="svline" data-act="mnNew"><b>＋ Séance avec minuteur</b><span>HIIT, abdos… ›</span></button>`; }
// page d'une séance de l'historique : les chiffres, puis les exercices faits
function mnHistHTML(w) {
  const m = w.tm, c = MN.clean(m);
  return `<div class="phero mfnums"><div><b>${+m.laps || 0}</b><span>tour${m.laps > 1 ? "s" : ""}</span></div><div><b>${MN.clock(m.sec)}</b><span>durée</span></div><div><b>${(MN.kcalTxt(+m.kcal || 0) || "–").replace(" kcal", "")}</b><span>kcal</span></div></div>
    <div class="card mnhist"><div class="sm mut">⏱ ${MN.SPORTS[c.sport].label} · ${MN.durTxt(c.work)} d'effort${c.rest ? `, ${MN.durTxt(c.rest)} de repos` : ""}</div>${(m.ex || []).map(x => `<button class="mfname" data-act="ficheOpen" data-v="${esc(x.id)}" aria-label="${esc(getEx(x.id).name)} : ouvrir la fiche">${esc(getEx(x.id).name)}<span class="mut">× ${+x.n || 0}</span></button>`).join("")}</div>`;
}
(function () {
  // « Commencer » une séance avec minuteur : l'écran en cours tout de suite (sur l'iPhone, l'écran natif)
  const sw0 = ACT.startW; ACT.startW = function (el) {
    const n = el.dataset.v; if (mnOn()) return mnAskStop(() => ACT.startW({ dataset: { v: n } }));
    const X = mnSesOf(n); if (!X) return sw0.apply(this, arguments);
    if (liveWorkout()) return toast("Termine d'abord ta séance en cours");
    if (!X.cfg.ex.length) { mnWeb(n, true); return toast("Ajoute d'abord tes exercices"); }
    if (inExpo()) return window.__mn ? toNative({ type: "open", screen: "minuteur", name: n }) : sw0.apply(this, arguments); // app iPhone plus ancienne : une séance ordinaire
    if (S.svLieu && S.svLieu.day === todayKey()) X.ses.lieu = S.svLieu.lieu; S.svLieu = null; // lieu choisi avant de commencer
    return mnStart(X.cfg, X.ses);
  };
  const rs0 = restStart; restStart = function () { if (mnOn()) return; return rs0.apply(this, arguments); }; // la série est notée, le repos ne démarre pas
  const sr0 = svRestStart; svRestStart = function (sec) { if (mnOn()) return mnAskStop(() => sr0(sec)); return sr0(sec); };
  const cg0 = svChGo; svChGo = function (i, at) { if (mnOn()) return mnAskStop(() => svChGo(i, at)); return cg0.apply(this, arguments); };
  const cg1 = ACT.chronoGo; ACT.chronoGo = function (el) { if (mnOn()) return mnAskStop(() => cg1(el)); return cg1.apply(this, arguments); };
  // page rechargée pendant la séance : on la retrouve au bon endroit
  try { const o = JSON.parse(localStorage.getItem(MN_KEY) || "null"); if (o && o.run && o.run.cfg && o.ses && o.run.over == null && !inExpo()) { o.run.cfg = MN.clean(o.run.cfg); if (MN.stepsOf(o.run.cfg)[o.run.i]) { MNS.run = o.run; MNS.ses = o.ses; MNS.v = o.v === "mini" ? "mini" : "run"; mnBoot(); } } } catch (e) {}
})();
function mnBoot() { const go = () => { mnTick(); if (mnOn()) { mnDraw(); mnLoop(); } }; setTimeout(go, 0); }
