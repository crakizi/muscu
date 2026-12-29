// ===================== SONS ET VIBRATIONS, NOTIFICATIONS, VOIX DU COACH (Q62, décidé par Vuthy le 19/12) =====================
// Décisions : docs/decisions.md, « sons et notifications (18-19/12) », lignes 6 à 8 ; planche privée 2026-12-18-notifications-sons-ajouts-v2.
// - Profil › Réglages › « Sons et vibrations » (case à part, juste sous « Notifications ») : Séance (les réglages du 10/12, le décompte
//   5-4-3-2-1 qui remplace les bips à 10 s et 5 s, la Voix), Nutrition et cuisine (titre seul : contenu à décider plus tard avec Vuthy),
//   Général (vibration des boutons) ; en bas, petit et gris, « Couper tous les sons et vibrations ». Réglages muscu garde « Sons de la séance › ».
// - Profil › Réglages › « Notifications » : 3 profils (Discret, Normal au départ, Coach) + « Personnaliser » replié ; en bas, petit et gris,
//   « Couper toutes les notifications » avec confirmation. Une ligne n'existe que si sa notification marche vraiment (cahier du 10/12, § 4.2).
// - Voix du coach : éteinte au départ, proposée une seule fois à la fin d'une séance ; la musique n'est jamais mise en pause.
// Données : champs AJOUTÉS au profil (synchronisé), rien de renommé : restAlert, recSnd, recVib (déjà là) ; restSound, restVol, restCount,
// voice, voiceAsked, setSnd, setVib, btnVib, sndOff ; notifProfile, notifSel, notifOff, rappel. Valeurs absentes = valeurs de départ.
// L'app iPhone lit les mêmes réglages par le pont (sndCfg, notifData) et joue ses propres sons (mobile/src/data/sons.ts).
const SND_SOUNDS = [["classique", "Classique"], ["gong", "Gong doux"], ["cloche", "Cloche"], ["bip", "Bip"], ["carillon", "Carillon"]];
const SND_VOLS = [["faible", "Faible", 0.35], ["moyen", "Moyen", 0.6], ["fort", "Fort", 0.9]]; // jamais au maximum : la musique passe devant
const inExpo = () => !!window.MUSCU_EXPO;
const toNative = o => { try { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(o)); } catch (e) {} };
function sndCfg(p = profile()) {
  return { off: !!p.sndOff, alert: p.restAlert === "vibr" ? "vibr" : "son", sound: SND_SOUNDS.some(s => s[0] === p.restSound) ? p.restSound : "classique",
    vol: SND_VOLS.some(v => v[0] === p.restVol) ? p.restVol : "moyen", count: !!p.restCount, voice: !!p.voice, voiceAsked: !!p.voiceAsked,
    setSnd: !!p.setSnd, setVib: p.setVib !== false, recSnd: p.recSnd !== false, recVib: p.recVib !== false, btnVib: p.btnVib !== false };
}
const sndVol = c => (SND_VOLS.find(v => v[0] === c.vol) || SND_VOLS[1])[2];

// ---------- notifications ----------
// Ce qui marche vraiment aujourd'hui : fin du repos (iPhone : notification locale ; web : notification du navigateur si autorisée),
// relance après 1 semaine sans séance et rappels de séance (iPhone : notifications locales programmées). Le reste (records, bilans,
// pesée, repas, amis…) arrivera avec sa fonction : aucun interrupteur qui ne fait rien.
const NOTIF_KEYS = ["rest", "relance", "rappel"];
const NOTIF_PROFILES = { discret: { rest: true }, normal: { rest: true, relance: true }, coach: { rest: true, relance: true, rappel: true } };
const NOTIF_INFO = {
  discret: ["🤫", "Discret", "seulement la fin du repos pendant la séance"],
  normal: ["💪", "Normal", "fin du repos, relance après 1 semaine sans séance"],
  coach: ["📣", "Coach", "en plus : rappels de séance, les jours que tu choisis"] };
const RAPPEL_H0 = "18:00", DAYS_FR = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const okH = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || "");
function notifCfg(p = profile()) {
  const prof = ["discret", "normal", "coach", "perso"].includes(p.notifProfile) ? p.notifProfile : "normal";
  const base = NOTIF_PROFILES[prof === "perso" ? "normal" : prof], ps = p.notifSel || {}, sel = {};
  NOTIF_KEYS.forEach(k => { sel[k] = prof === "perso" && k in ps ? !!ps[k] : !!base[k]; });
  const r = p.rappel || {}, rd = Array.isArray(r.days) ? r.days : [];
  return { off: !!p.notifOff, prof, sel, rappel: { mode: r.mode === "choix" ? "choix" : "prog",
    days: DAYS_FR.map((_, i) => ({ on: !!(rd[i] && rd[i].on), h: rd[i] && okH(rd[i].h) ? rd[i].h : RAPPEL_H0 })) } };
}
const notifOn = k => { const c = notifCfg(); return !c.off && !!c.sel[k]; };
// jours de la semaine (0 = lundi) prévus en muscu : jours fixes du programme, semaine type, sinon habitudes (comme l'Accueil)
function rappelProgDays() {
  const ws = typeof weekStart === "function" ? weekStart(todayKey()) : todayKey();
  return DAYS_FR.map((_, i) => { try { return typeof homePlanned === "function" ? !!homePlanned(addDays(ws, i)) : false; } catch (e) { return false; } });
}
// pour l'app iPhone : de quoi programmer la relance et les rappels (mobile/src/data/sons.ts, planNotifs)
function notifData() {
  const c = notifCfg(), W = workouts().filter(w => !w.live && w.start), last = W.length ? Math.max(...W.map(w => w.end || w.start)) : 0;
  const tk = todayKey(), doneToday = W.some(w => dateKey(new Date(w.start)) === tk) || !!(typeof liveWorkout === "function" && liveWorkout());
  let next = null; try { const nx = typeof progNext === "function" ? progNext() : null; next = nx && nx.name ? nx.name : null; } catch (e) {}
  return { off: c.off, sel: c.sel, rappel: c.rappel, prog: rappelProgDays(), last, doneToday, next, today: tk, frigo: typeof fgNotifData === "function" ? fgNotifData() : null };
}

// ---------- jouer les sons (web : sons synthétisés, rien à télécharger ; iPhone : mêmes sons en fichiers, joués par l'app) ----------
const SND = { ctx: null };
function sndCtx() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; SND.ctx = SND.ctx || new A(); if (SND.ctx.state === "suspended") SND.ctx.resume(); return SND.ctx; } catch (e) { return null; } }
// une note : fréquence, début, durée, volume, forme
function sndNote(ctx, f, t, d, v, type = "sine") {
  const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + t; o.type = type; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.start(t0); o.stop(t0 + d + 0.02);
}
const SND_DEF = {
  classique: (c, v) => [0, 0.25].forEach(t => sndNote(c, 880, t, 0.18, 0.5 * v)),
  gong: (c, v) => [[196, 1], [392, 0.45], [588, 0.2], [784, 0.1]].forEach(([f, a]) => sndNote(c, f, 0, 1.6, a * 0.55 * v)),
  cloche: (c, v) => [[1046, 1], [2617, 0.35], [5650, 0.12]].forEach(([f, a]) => sndNote(c, f, 0, 1.1, a * 0.45 * v)),
  bip: (c, v) => [0, 0.16, 0.32].forEach(t => sndNote(c, 1000, t, 0.09, 0.35 * v, "triangle")),
  carillon: (c, v) => [[1046, 0], [1318, 0.14], [1568, 0.28]].forEach(([f, t]) => sndNote(c, f, t, 0.5, 0.45 * v)),
  tick: (c, v) => sndNote(c, 660, 0, 0.1, 0.4 * v), // un bip du décompte
  coche: (c, v) => sndNote(c, 1500, 0, 0.05, 0.25 * v, "triangle") }; // série cochée
function sndPlay(name, vol) { if (inExpo()) return; const c = sndCtx(); if (!c || !SND_DEF[name]) return; try { SND_DEF[name](c, vol); } catch (e) {} }
const vib = pat => { try { navigator.vibrate && navigator.vibrate(pat); } catch (e) {} };
// voix (Web Speech) : par-dessus la musique, sans pouvoir la baisser sur le web ; jamais plus fort que le volume choisi
function sndSay(txt, c = sndCfg()) {
  if (inExpo() || !txt || !("speechSynthesis" in window)) return;
  try { const u = new SpeechSynthesisUtterance(txt); u.lang = "fr-FR"; u.rate = 1.05; u.volume = sndVol(c); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}
// « Repos fini. Développé couché, série 3 : 87,5 kilos, 8 répétitions. » (la série à faire ensuite, si on la connaît)
function restNextTxt() {
  try {
    const w = liveWorkout(); if (!w || !REST.exId) return "Repos fini.";
    const k = [...w.ex.keys()].reverse().find(j => w.ex[j].id === REST.exId); const e = k == null ? null : w.ex[k]; if (!e) return "Repos fini.";
    const n = (e.sets || []).filter(s => !s.wu).length + 1, p = (e.pend || []).find(x => x && x.k !== "w"), name = getEx(e.id).name;
    const charge = p && +p.w > 0 && +p.r > 0 ? ` : ${typeof uW === "function" && uW() === "lb" ? `${uWNum(p.w)} livres` : `${String(p.w).replace(".", ",")} kilos`}, ${p.r} répétitions` : ""; // livres : unites.js
    return `Repos fini. ${name}, série ${n}${charge}.`;
  } catch (e) { return "Repos fini."; }
}
// fin du repos (remplace l'ancien restBeep : même vibration, le son choisi, la voix si elle est allumée)
function sndRestEnd() {
  const c = sndCfg(); if (c.off) return;
  vib([200, 100, 200]);
  if (c.alert === "son") { sndPlay(c.sound, sndVol(c)); if (c.voice) setTimeout(() => sndSay(restNextTxt(), c), 700); }
  // page cachée (autre onglet, téléphone verrouillé) : notification du navigateur, si autorisée et allumée
  if (!inExpo() && document.hidden && notifOn("rest") && "Notification" in window && Notification.permission === "granted") {
    try { const n = new Notification("Repos terminé", { body: "C'est reparti pour la série suivante 💪", tag: "muscu-rest", silent: c.alert !== "son" }); n.onclick = () => { window.focus(); n.close(); }; } catch (e) {}
  }
}
// décompte 5-4-3-2-1 (éteint au départ) : un bip par seconde (ou la voix qui compte), chiffres en grand dans la barre de repos
function sndCountTick(left) {
  const c = sndCfg(); if (c.off || !c.count || left < 1 || left > 5 || REST.cdLast === left) return; REST.cdLast = left;
  if (c.alert === "son") { if (c.voice) sndSay(String(left), c); else sndPlay("tick", sndVol(c)); }
  vib(40);
}
const sndCountOn = () => { const c = sndCfg(); return !c.off && c.count; };
// série cochée (son éteint, vibration allumée au départ)
function sndSetDone() { const c = sndCfg(); if (c.off) return; if (c.setVib) vib(30); if (c.setSnd) sndPlay("coche", sndVol(c)); }

// ---------- l'écran « Sons et vibrations » ----------
const sTog = (k, on, lab) => `<button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" aria-label="${lab}" data-act="sndTog" data-k="${k}"><i></i></button>`;
const sRow = (t, sub, right, extra = "") => `<div class="prow-in"${extra}><div class="grow"><div class="b sm">${t}</div>${sub ? `<div class="xs mut">${sub}</div>` : ""}</div>${right}</div>`;
function viewSons() {
  const c = sndCfg(), from = S.sndFrom === "rmuscu" ? "rmuscu" : "profile", off = c.off;
  const sel = (k, list, cur, lab) => `<select data-input="${k}" aria-label="${lab}" style="width:auto">${list.map(([v, l]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  const cd = `<div class="sndcd" aria-hidden="true">${[5, 4, 3, 2, 1].map(n => `<span>${n}</span>`).join("")}<button class="sndplay" data-act="sndTest" data-v="count" aria-label="Écouter le décompte">▶</button></div>`;
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="${from}" aria-label="Retour">‹</button><h1 style="margin:0">Sons et vibrations</h1></div>
    ${off ? `<div class="sndoff" role="status"><span class="sm">🔇 Tous les sons et vibrations sont coupés.</span><button class="small" data-act="sndAllOn">Remettre</button></div>` : ""}
    <div class="${off ? "snddim" : ""}">
    <div class="hsec" id="sndSeance">Séance · fin du repos</div>
    <div class="plist">
      ${sRow("Fin du repos", "même réglage que la cloche de la barre de repos (app iPhone)", `<div class="segtabs psegs"><button class="${c.alert === "son" ? "on" : ""}" data-act="rmAlert" data-v="son">Son + vibr.</button><button class="${c.alert === "vibr" ? "on" : ""}" data-act="rmAlert" data-v="vibr">Vibr. seule</button></div>`)}
      ${sRow("Son", "5 sons au choix", `${sel("sndSound", SND_SOUNDS, c.sound, "Son de fin du repos")}<button class="ghost small" data-act="sndTest" data-v="sound" aria-label="Écouter le son">▶</button>`)}
      ${sRow("Volume", "toujours moins fort que ta musique", sel("sndVol", SND_VOLS.map(v => [v[0], v[1]]), c.vol, "Volume"))}
      <div class="prow-in sndcdrow"><div class="grow"><div class="b sm">Décompte 5-4-3-2-1</div><div class="xs mut">un bip à chaque seconde, puis le son de fin</div>${c.count ? cd : ""}</div>${sTog("restCount", c.count, "Décompte 5-4-3-2-1")}</div>
      ${sRow("Voix", "« Repos fini. Développé couché, série 3 : 87,5 kilos, 8 répétitions. » Elle compte aussi le décompte.", sTog("voice", c.voice, "Voix"))}
    </div>
    <div class="hsec">Séance · quand je coche une série</div>
    <div class="plist">${sRow("Son", "", sTog("setSnd", c.setSnd, "Son quand je coche une série"))}${sRow("Vibration", "", sTog("setVib", c.setVib, "Vibration quand je coche une série"))}</div>
    <div class="hsec">Séance · record battu</div>
    <div class="plist">${sRow("Son", "", sTog("recSnd", c.recSnd, "Son du record"))}${sRow("Vibration", "", sTog("recVib", c.recVib, "Vibration du record"))}</div>
    <p class="xs mut" style="margin:6px 4px">${inExpo() ? "Le son passe par-dessus ta musique sans la couper : elle baisse 2 s, puis revient." : "Sur le web, le son et la voix passent par-dessus ta musique (le navigateur ne peut pas la baisser). Les vibrations ne marchent que sur Android."}</p>
    <div class="hsec">Nutrition et cuisine <span class="tag">bientôt</span></div>
    <div class="hsec">Général</div>
    <div class="plist">${sRow("Vibration des boutons", inExpo() ? "petit retour quand tu touches un bouton" : "dans l'app iPhone", sTog("btnVib", c.btnVib, "Vibration des boutons"))}</div>
    </div>
    ${off ? "" : `<button class="ghost sndcut" data-act="sndAllOff">Couper tous les sons et vibrations</button>`}`;
}
// Réglages muscu : « Sons de la séance › » ouvre la partie Séance (les réglages de son du 10/12 sont passés ici, rien n'est perdu)
function sndGo(from) { S.sndFrom = from; S.tab = "sons"; render(); window.scrollTo(0, 0); }

// ---------- l'écran « Notifications » ----------
function viewNotifs() {
  const c = notifCfg(), open = !!S.notifOpen;
  const card = k => { const [ico, nom, sub] = NOTIF_INFO[k], on = c.prof === k;
    return `<button class="ntcard ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-act="ntProf" data-v="${k}"><span class="ntico" aria-hidden="true">${ico}</span><span class="grow"><b>${nom}</b><span class="xs mut">${sub}</span></span><i class="ntradio" aria-hidden="true"></i></button>`; };
  const tg = (k, lab) => `<button class="ptog ${c.sel[k] ? "on" : ""}" role="switch" aria-checked="${!!c.sel[k]}" aria-label="${lab}" data-act="ntTog" data-k="${k}"><i></i></button>`;
  const webOnly = inExpo() ? "" : " · dans l'app iPhone";
  const perm = inExpo() ? (window.MUSCU_NOTIF_PERM === "denied" ? `<div class="sndoff" role="status"><span class="sm">Les notifications sont coupées dans les réglages de l'iPhone.</span><button class="small" data-act="ntSettings">Ouvrir les réglages</button></div>` : "")
    : !("Notification" in window) ? `<p class="xs mut" style="margin:8px 4px">Ce navigateur ne sait pas afficher de notifications : la fin du repos sonne seulement page ouverte.</p>`
    : Notification.permission === "granted" ? `<p class="xs mut" style="margin:8px 4px">✓ Notifications autorisées sur ce navigateur (fin du repos, page cachée).</p>`
    : Notification.permission === "denied" ? `<p class="xs mut" style="margin:8px 4px">Notifications bloquées par ce navigateur : la fin du repos sonne seulement page ouverte.</p>`
    : `<div class="sndoff"><span class="sm">Recevoir la fin du repos quand la page est cachée ?</span><button class="small" data-act="ntWebAsk">Autoriser</button></div>`;
  const days = c.rappel.mode === "prog" ? rappelProgDays() : c.rappel.days.map(d => d.on), nDays = days.filter(Boolean).length;
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="profile" aria-label="Retour au profil">‹</button><h1 style="margin:0">Notifications</h1></div>
    ${c.off ? `<div class="sndoff" role="status"><span class="sm">🔕 Toutes les notifications sont coupées.</span><button class="small" data-act="ntAllOn">Remettre</button></div>` : perm}
    <div class="${c.off ? "snddim" : ""}">
    <div class="ntcards" role="radiogroup" aria-label="Profil de notifications">${["discret", "normal", "coach"].map(card).join("")}</div>
    ${c.prof === "perso" ? `<p class="xs mut" style="margin:6px 4px">Personnalisé : tu as changé une ligne à la main. Choisis un profil pour revenir à ses réglages.</p>` : ""}
    <button class="ntfold" data-act="ntFold" aria-expanded="${open}"><b>Personnaliser chaque notification</b><span aria-hidden="true">${open ? "⌃" : "⌄"}</span></button>
    ${open ? `<div class="hsec">Pendant la séance</div><div class="plist">${sRow("Fin du repos", "« Repos terminé · c'est reparti pour la série suivante »", tg("rest", "Fin du repos"))}</div>
      <div class="hsec">Rappels</div><div class="plist">
        <div class="prow-in" data-act="tab" data-v="rappel"><div class="grow"><div class="b sm">Rappel de séance ›</div><div class="xs mut">${c.rappel.mode === "prog" ? "les jours de ton programme" : "les jours que tu choisis"} · ${nDays} jour${nDays > 1 ? "s" : ""}${webOnly}</div></div>${tg("rappel", "Rappel de séance")}</div>
        ${sRow("Relance après 1 semaine sans séance", `un seul message, gentil${webOnly}`, tg("relance", "Relance après 1 semaine sans séance"))}</div>
      <div class="hsec">Nutrition et cuisine</div><div class="plist">
        <div class="prow-in" data-act="fgRegl"><div class="grow"><div class="b sm">Frigo : produits à finir, le matin ›</div><div class="xs mut">${fgCfg().notif ? `à ${fgCfg().notif}, seulement s'il y a quelque chose à finir` : "éteint"}${webOnly}</div></div></div></div>` : ""}
    <p class="xs mut" style="margin:10px 4px 4px">🔒 Jamais de pub ni de promo par notification.</p>
    <button class="ghost small" style="padding-left:4px" data-act="sndGo" data-v="notifs">Sons et vibrations ›</button>
    </div>
    ${c.off ? "" : `<button class="ghost sndcut" data-act="ntAllOff">Couper toutes les notifications</button>`}`;
}
function ntCutSheet() {
  return `<h2 style="margin-top:4px">Tu ne recevras plus rien, même la fin du repos. Couper ?</h2>
    <div class="row" style="gap:8px;margin-top:14px"><button class="sec" style="flex:1" data-act="closeSheet">Annuler</button><button style="flex:1;background:var(--red);color:#fff" data-act="ntCutYes">Couper</button></div>`;
}
// ---------- l'écran « Rappel de séance » (Coach ; idée reprise de deux applis de muscu : une heure par jour) ----------
function viewRappel() {
  const c = notifCfg(), r = c.rappel, prog = r.mode === "prog", pd = rappelProgDays();
  let nx = null; try { nx = typeof progNext === "function" ? progNext() : null; } catch (e) {}
  const hours = []; for (let h = 5; h <= 23; h++) ["00", "30"].forEach(m => hours.push(`${String(h).padStart(2, "0")}:${m}`));
  const row = (d, i) => { const on = prog ? pd[i] : d.on;
    return `<div class="prow-in"><div class="grow b sm">${DAYS_FR[i]}</div>
      <select data-input="rpH" data-i="${i}" aria-label="Heure du ${DAYS_FR[i].toLowerCase()}" style="width:auto" ${on ? "" : "disabled"}>${(hours.includes(d.h) ? hours : [d.h, ...hours]).map(h => `<option ${h === d.h ? "selected" : ""}>${h}</option>`).join("")}</select>
      <button class="ptog ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" aria-label="Rappel le ${DAYS_FR[i].toLowerCase()}" data-act="rpDay" data-i="${i}" ${prog ? "disabled" : ""}><i></i></button></div>`; };
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="notifs" aria-label="Retour aux notifications">‹</button><h1 style="margin:0">Rappel de séance</h1></div>
    <div class="ntprev"><span class="xs mut">Le message</span><b>${nx && nx.name ? `${esc(nx.name)} aujourd'hui ?` : "Ta séance t'attend."}</b></div>
    ${c.sel.rappel ? "" : `<div class="sndoff"><span class="sm">Rappel éteint.</span><button class="small" data-act="ntTog" data-k="rappel">Allumer</button></div>`}
    <div class="segtabs" role="tablist"><button role="tab" aria-selected="${prog}" class="${prog ? "on" : ""}" data-act="rpMode" data-v="prog">Les jours de mon programme</button><button role="tab" aria-selected="${!prog}" class="${prog ? "" : "on"}" data-act="rpMode" data-v="choix">Je choisis</button></div>
    <div class="plist">${r.days.map(row).join("")}</div>
    <p class="xs mut" style="margin:6px 4px">${prog ? "Les jours se cochent seuls et suivent ton programme. " : ""}Pas de rappel si tu as déjà fait ta séance ce jour-là. Plus de rappel après une semaine sans séance (la relance suffit).${inExpo() ? "" : " Les rappels arrivent dans l'app iPhone."}</p>`;
}

// ---------- la voix, proposée une seule fois à la fin d'une séance ----------
const voiceDue = () => { const c = sndCfg(); return !c.voiceAsked && !c.voice && workouts().some(w => !w.live && w.end); };
function voiceSheet() {
  return `<div class="voxcard"><div class="voxico" aria-hidden="true">🎧</div><h2>Tu veux que l'appli te parle pendant le repos ?</h2>
    <p class="sm mut">« Repos fini, 87,5 kg × 8 », par-dessus ta musique, sans la couper.</p>
    <button style="width:100%;margin-top:6px" data-act="voxYes">Oui, essayer</button><button class="sec" style="width:100%;margin-top:8px" data-act="voxNo">Non merci</button></div>`;
}

function setSndKeys(o) { setProfileKeys(o); } // l'app iPhone relit les réglages à chaque changement (pont : sndGet, notifGet)
Object.assign(ACT, {
  sndTog: el => { const k = el.dataset.k, c = sndCfg(), cur = { restCount: c.count, voice: c.voice, setSnd: c.setSnd, setVib: c.setVib, recSnd: c.recSnd, recVib: c.recVib, btnVib: c.btnVib }[k];
    const o = { [k]: !cur }; if (k === "voice") o.voiceAsked = true; setSndKeys(o); render();
    if (!cur && (k === "voice" || k === "restCount")) ACT.sndTest({ dataset: { v: k === "voice" ? "voice" : "count" } }); },
  sndTest: el => { const v = el.dataset.v, c = sndCfg();
    if (inExpo()) { toNative({ type: "sndTest", v, cfg: c }); return; }
    sndCtx(); if (v === "voice") sndSay("Repos fini. Développé couché, série 3 : 87,5 kilos, 8 répétitions.", c);
    else if (v === "count") [5, 4, 3, 2, 1].forEach((n, k) => setTimeout(() => c.voice ? sndSay(String(n), c) : sndPlay("tick", sndVol(c)), k * 1000)), setTimeout(() => sndPlay(c.sound, sndVol(c)), 5000);
    else sndPlay(c.sound, sndVol(c)); },
  sndAllOff: () => { setSndKeys({ sndOff: true }); render(); toast("Sons et vibrations coupés"); },
  sndAllOn: () => { setSndKeys({ sndOff: false }); render(); },
  sndGo: el => sndGo(el.dataset.v || "profile"),
  ntProf: el => { setSndKeys({ notifProfile: el.dataset.v }); if (inExpo()) toNative({ type: "notifAsk" }); render(); },
  ntTog: el => { const k = el.dataset.k, c = notifCfg(), sel = Object.assign({}, c.sel, { [k]: !c.sel[k] });
    // revenir exactement sur un profil le resélectionne ; sinon « Personnalisé »
    const same = Object.keys(NOTIF_PROFILES).find(p => NOTIF_KEYS.every(x => !!NOTIF_PROFILES[p][x] === sel[x]));
    setSndKeys(same ? { notifProfile: same } : { notifProfile: "perso", notifSel: sel }); if (sel[k] && inExpo()) toNative({ type: "notifAsk" }); render(); },
  ntFold: () => { S.notifOpen = !S.notifOpen; render(); },
  ntAllOff: () => openSheet(ntCutSheet),
  ntCutYes: () => { closeSheet(); setSndKeys({ notifOff: true }); render(); toast("Notifications coupées"); },
  ntAllOn: () => { setSndKeys({ notifOff: false }); if (inExpo()) toNative({ type: "notifAsk" }); render(); },
  ntSettings: () => toNative({ type: "openSettings" }),
  ntWebAsk: () => { try { Promise.resolve(Notification.requestPermission()).then(() => render()); } catch (e) {} },
  rpMode: el => { const r = notifCfg().rappel; setSndKeys({ rappel: { mode: el.dataset.v, days: r.days } }); render(); },
  rpDay: el => { const r = notifCfg().rappel, i = +el.dataset.i, days = r.days.map((d, k) => k === i ? { on: !d.on, h: d.h } : d); setSndKeys({ rappel: { mode: "choix", days } }); render(); },
  voxYes: () => { closeSheet(); setSndKeys({ voice: true, voiceAsked: true }); toast("Voix allumée · Profil › Sons et vibrations pour la couper"); },
  voxNo: () => { closeSheet(); setSndKeys({ voiceAsked: true }); }
});
document.addEventListener("change", ev => { const el = ev.target, k = el && el.dataset && el.dataset.input;
  if (k === "sndSound") { setSndKeys({ restSound: el.value }); render(); ACT.sndTest({ dataset: { v: "sound" } }); }
  else if (k === "sndVol") { setSndKeys({ restVol: el.value }); render(); ACT.sndTest({ dataset: { v: "sound" } }); }
  else if (k === "rpH") { const r = notifCfg().rappel, i = +el.dataset.i, days = r.days.map((d, j) => j === i ? { on: r.mode === "prog" ? d.on : true, h: el.value } : d); setSndKeys({ rappel: { mode: r.mode, days } }); render(); } });
// fin de séance (web) : la voix proposée une seule fois. Dans l'app iPhone, c'est l'écran natif qui la propose (pont « voiceDue »).
if (ACT.finishW) { const fw0 = ACT.finishW; ACT.finishW = function () { const r = fw0.apply(this, arguments); if (!inExpo() && voiceDue()) setTimeout(() => { if (!S.sheet && S.tab !== "fin" && S.tab !== "partage" && voiceDue() && !liveWorkout()) openSheet(voiceSheet); /* pendant « Bien joué ! » : après « Terminé » (finvue.js) */ }, 2700); return r; }; }
// Profil : la case « Réglages » avec Notifications puis Sons et vibrations (juste en dessous), avant la carte Séance
(function () { const vp0 = viewProfile; viewProfile = function () { const c = notifCfg(), s = sndCfg();
  const lab = c.off ? "Coupées" : c.prof === "perso" ? "Personnalisé" : NOTIF_INFO[c.prof][1];
  const card = `<div class="card"><h2>Réglages</h2><div class="plist">
    <div class="prow-in" data-act="tab" data-v="notifs"><div class="grow b sm">🔔 Notifications</div><span class="xs mut">${lab} ›</span></div>
    <div class="prow-in" data-act="fgRegl"><div class="grow b sm">🧊 Frigo</div><span class="xs mut">où te rappeler ce qui est à finir ›</span></div>
    <div class="prow-in" data-act="sndGo" data-v="profile"><div class="grow b sm">🔊 Sons et vibrations</div><span class="xs mut">${s.off ? "Coupés " : ""}›</span></div></div></div>`;
  return vp0.apply(this, arguments).replace('<div class="card"><h2>Séance</h2>', card + '<div class="card"><h2>Séance</h2>'); }; })();
if (typeof NAV_OF !== "undefined") Object.assign(NAV_OF, { sons: "home", notifs: "home", rappel: "home" });
// styles de ces écrans (posés une fois, dans ce fichier : rien à changer dans les feuilles de style communes)
(function () { if (document.getElementById("sndCss")) return; const st = document.createElement("style"); st.id = "sndCss";
  st.textContent = `#app .sndcut{display:block;margin:26px auto 8px;font-size:13px;color:var(--mut);background:none}
.sndoff{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--chip);border-radius:12px;padding:10px 12px;margin:12px 0}
.snddim{opacity:.45}.snddim .ptog,.snddim select,.snddim .segtabs button{pointer-events:none}
.sndcd{display:flex;gap:6px;align-items:center;margin-top:8px}.sndcd span{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;background:var(--chip);color:var(--mus-hero,#6B2737)}
.sndplay{width:30px;height:30px;border-radius:50%;padding:0;background:var(--mus-hero,#6B2737);color:#fff;font-size:12px}
.ntcards{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.ntcard{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--card);color:var(--txt);border:2px solid transparent;border-radius:14px;padding:12px;box-shadow:var(--elev-1,none)}
.ntcard.on{border-color:var(--mus-hero,#6B2737)}.ntcard .grow{display:flex;flex-direction:column;gap:2px}.ntcard b{font-size:16px}.ntico{font-size:26px}
.ntradio{width:22px;height:22px;border-radius:50%;border:2px solid var(--mus-hero,#6B2737);flex:none;position:relative}
.ntcard.on .ntradio::after{content:"";position:absolute;inset:3px;border-radius:50%;background:var(--mus-hero,#6B2737)}
.ntfold{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:12px;background:var(--card);color:var(--txt);border-radius:14px;padding:14px 12px;font-size:15px;box-shadow:var(--elev-1,none)}
.ntprev{display:flex;flex-direction:column;gap:2px;background:var(--card);border-radius:14px;padding:12px;margin:12px 0;box-shadow:var(--elev-1,none)}
.voxcard{text-align:center;padding:6px 4px}.voxico{font-size:40px}.voxcard h2{margin:6px 0}
#restBar .svrl b.restcd{font-size:44px;line-height:38px;display:inline-block;animation:restcdpop .35s ease-out}
@keyframes restcdpop{from{transform:scale(1.5);opacity:.4}to{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion:reduce){#restBar .svrl b.restcd{animation:none}}
:where(html.dark) .ntcard.on{border-color:var(--mus-action-dk,#E8A0AE)}:where(html.dark) .ntradio{border-color:var(--mus-action-dk,#E8A0AE)}:where(html.dark) .ntcard.on .ntradio::after,:where(html.dark) .sndplay{background:var(--mus-action-dk,#E8A0AE)}:where(html.dark) .sndcd span{color:var(--mus-action-dk,#E8A0AE)}`;
  document.head.appendChild(st); })();
