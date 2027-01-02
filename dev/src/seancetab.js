// ===================== ONGLET SÉANCE DU WEB PAREIL QUE L'APP IPHONE (17/12/2026, demande de Vuthy) =====================
// « Je préfère que tout soit pareil, car je peux plus facilement voir la version web » : le web montre les mêmes écrans que l'app
// iPhone (le modèle : mobile/src/screens/seance/index.tsx, exercise-block.tsx, numpad.tsx, rest-pill.tsx, chrono-pill.tsx).
// Rien n'est supprimé : l'ancien écran web (liveView, exCard, progSeanceHTML) reste dans le code ; ce qu'il avait en plus est rangé
// dans le menu du titre, le menu ⋯ de l'exercice ou la fiche (liste : docs/domaines/muscu.md § 33, « à valider par Vuthy »).
// Le moteur (calculs de charge, records, calories) ne change pas. Données : le web écrit les lignes à faire dans w.ex[i].pend et le
// marqueur pendV, comme l'app iPhone le fait déjà (même format ; retirés à la fin de la séance).
// Règles du tableau et du pavé : seancerows.js (SVR, copie de seance-rows.ts et pad.ts).

// ---------- données d'un exercice (copie de ce que le pont iPhone calcule, mobile/src/data/bridge.ts) ----------
const svIsWork = s => !s.wu && ((+s.r || 0) > 0 || (+s.sec || 0) > 0 || (+s.km || 0) > 0);
const svSetOut = s => { const o = { w: +s.w || 0, r: +s.r || 0, wu: !!s.wu }; if (s.sec) o.sec = +s.sec; if (s.km) o.km = +s.km; if (s.k && SVR.kindOf(s) === s.k) o.k = s.k; if (Array.isArray(s.rp) && s.rp.length > 1) o.rp = s.rp.slice(); if (s.rir != null) o.rir = s.rir; return o; };
// la dernière séance de cet exercice (même variante), toutes ses séries : colonne PRÉCÉDENT
function svLastFull(all, exId, exclude, routine) {
  const same = hjSame(exId); let lg = null; // une séance légère ne sert de repère que s'il n'y a rien d'autre (legere.js)
  for (const w of all) { if (w._id === exclude || w.live || (routine && wSes(w) !== routine)) continue;
    const e = hjIn(w, exId, same).find(x => (x.sets || []).some(svIsWork)); if (e) { const r = { date: w.start, sets: e.sets.map(svSetOut) }; if (!w.light) return r; lg = lg || r; } }
  return lg;
}
function svEqOf(id) {
  const x = getEx(id) || {}, e = (typeof EX_EQ !== "undefined" && EX_EQ[id]) || x.eq || null; if (e && e !== "autre") return e;
  const t = exNomCalc(x) + " " + id; if (/halt[eè]re|dumbbell|(^|_)db_/i.test(t)) return "halteres"; if (/poulie|c[aâ]ble|cable/i.test(t)) return "poulie";
  if (/smith/i.test(t)) return "barre"; if (/machine|presse/i.test(t)) return "machine"; if (typeof barOf === "function" && barOf(id)) return "barre"; return e;
}
function svSibOf(all, exId, exclude) {
  if (typeof varRoot !== "function") return null; const root = varRoot(exId), same = hjSame(exId);
  for (const w of all) { if (w._id === exclude || w.live) continue;
    const e = (w.ex || []).find(x => !same(x.id) && varRoot(x.id) === root && (x.sets || []).some(svIsWork));
    if (e) return { name: getEx(e.id).name, eq: svEqOf(e.id), date: w.start, sets: e.sets.map(svSetOut) }; }
  return null;
}
function svPlanK(w, e) {
  const t = program()[w.name] || {}, ex = t.ex || [], src = ex.includes(e.id) ? e.id : e.from && ex.includes(e.from) ? e.from : null;
  return src && !e.swapped && t.plan && t.plan[src] ? t.plan[src].map(z => z.t || "n") : null;
}
// séries prévues d'origine (sans les lignes à faire) : gardé avant l'enrobage ci-dessous, comme le pont iPhone (plan0)
const SV_PLAN0 = typeof sxPlanOf === "function" ? sxPlanOf : null;
// séries prévues : avec des lignes à faire enregistrées (pend), ce sont elles qui comptent (séries pas cochées, fin de séance) — même enrobage que le pont iPhone
if (SV_PLAN0) sxPlanOf = function (w) { const f = SV_PLAN0(w); return id => {
  const e = (w.ex || []).find(x => x.id === id && !x.swapped && Array.isArray(x.pend)); if (!e) return f(id);
  return (e.sets || []).filter(z => !z.wu).length + e.pend.filter(p => p.k !== "w").length; }; };
// fin de séance : les lignes à faire ne sont pas gardées dans la séance terminée (même règle que le pont iPhone, qui ne l'ajoute plus en double)
if (ACT.finishW && !ACT.__pendFin) { const fw0 = ACT.finishW; ACT.__pendFin = 1;
  ACT.finishW = function () { const w = liveWorkout(); if (w && (w.pendV || (w.ex || []).some(e => e.pend || e.skip))) updW(o => { delete o.pendV; o.ex.forEach(e => { delete e.pend; delete e.skip; }); }); return fw0.apply(this, arguments); }; }

function svEx(w, i) {
  if (svEdit()) return mfEx(w, i); // séance terminée : seulement ses séries, sans conseil ni « La dernière fois »
  const e = w.ex[i], x = getEx(e.id), mt = mtOf(e.id), rr = repRange(e.id), routine = routineOf(w), all = workouts(), pr = profile();
  const sug = suggestion(e.id, w._id, routine), prev = svLastFull(all, e.id, w._id, routine), eq = svEqOf(e.id), bk = typeof barOf === "function" ? barOf(e.id) : null;
  const st0 = mt === "wr" ? lineStartOf(e) : null;
  return { e, i, id: e.id, name: pdName(e.id), mt, rr, sug, prev, eq, sib: prev ? null : svSibOf(all, e.id, w._id), bw: bwNow(), bar: bk ? { kind: bk, kg: barKg(bk) } : null, wb: mtBarKg(e.id), barSup: mtBarSup(e.id),
    start: st0, planK: svPlanK(w, e), planN: SV_PLAN0 ? SV_PLAN0(w)(e.id) : 0, step: svLb() ? UNI.STEP * U_LB : SVR.stepFor(eq, pr.increment || 2.5, +pr.plateMin || null),
    rest: restDefault(e.id), img: exImgOf(e.id), hint: typeof progSetHint === "function" ? progSetHint(w, e.id, (e.sets || []).filter(s => !s.wu).length) : "" };
}
function svRowsOf(X, sets, pend) {
  const e = X.e, rows = SVR.buildRows({ sets: sets || e.sets || [], pend: pend !== undefined ? pend : e.pend, prev: X.prev ? X.prev.sets : null, planK: X.planK, planN: X.planN,
    sug: X.mt === "wr" ? X.sug : null, light: isDeload(), fol: !svEdit() && cdFol(), off: !svEdit() && !cdOn(), rr: X.rr, mt: X.mt, step: X.step, eq: X.eq, sib: X.sib, bw: X.bw, start: X.start, bar: X.wb, barSup: X.barSup, lb: svLb() });
  if (svLb()) rows.forEach(r => { if (!r.logged && !r.typed.w && r.vals.w > 0) r.vals.w = uWSnap(r.vals.w); }); // livres : vraies charges en lb (unites.js)
  return rows;
}
// Séance que touchent le tableau et le pavé (23/12) : la séance en cours, ou le brouillon d'une séance terminée ouverte avec « Modifier »
// (modifseance.js). svL(f) : f travaille toujours sur la séance en cours (✓, chrono), même pendant qu'on corrige une vieille séance.
const svEdit = () => !S._svL && S.tab === "modif" && !!S.mf;
const svW = () => (svEdit() ? S.mf.w : liveWorkout());
const svUp = fn => (svEdit() ? mfUp(fn) : updW(fn));
const svL = f => function () { const p = S._svL; S._svL = true; try { return f.apply(this, arguments); } finally { S._svL = p; } };
const svRows = i => { const w = svW(); return w && w.ex[i] ? svRowsOf(svEx(w, i)) : []; };
const svSt = () => (svEdit() ? S.mf.sv : S.sv || (S.sv = { focus: null, pad: null, bubble: null }));
const svFmt = (s, mt) => typeof fmtSet === "function" ? fmtSet(Object.assign({ wu: false }, s), mt).replace(/ (kg|lb) × /, " × ") : `${s.w} × ${s.r}`;
// charges en livres (Profil › Unités, 20/12, unites.js) : seulement l'affichage et la saisie ; tout reste en kg dans la séance
const svLb = () => typeof uW === "function" && uW() === "lb";
const svCellShow = (r, f, pf) => (f === "w" && svLb() ? (r.vals.w == null ? "" : uWNum(r.vals.w)) : SVR.cellShow(r, f, pf));
// nom court dans les tours d'un superset et dans « Ensuite : » (maquettes 05 à 08) : la partie avant « – », sauf si deux exercices du même superset auraient alors le même nom
const svCut = n => String(n || "").split(/\s+[–—]\s+/)[0].trim() || String(n || "");
function svShort(w, i) { const e = w.ex[i], full = pdName(e.id), s = svCut(full); if (s === full || !curLang().startsWith("fr")) return full;
  return w.ex.some((o, k) => k !== i && (e.ss ? o.ss === e.ss : true) && svCut(pdName(o.id)) === s) ? full : s; }
// durée de l'écran de séance : minutes entamées non comptées (9:31 → « 9 min », comme l'horloge du dessus) ; la durée enregistrée et le bilan ne changent pas
const svDurTxt = ms => fmtDurMin(Math.floor(Math.max(0, ms) / 60000) * 60000);
// poids du corps (maquette 07) : exercice lesté sans charge ajoutée → la case montre « PDC » ; la valeur gardée reste 0
const svPdc = (mt, f, v) => mt === "lest" && f === "w" && !(v > 0);
const svCols = mt => (svLb() ? SVR.colsOf(mt).map(c => Object.assign({}, c, { lab: c.lab.replace("KG", "LB") })) : SVR.colsOf(mt));
const svWTxt = v => (svLb() ? uWTxt(v) : `${String(Math.round(v * 100) / 100).replace(".", ",")} kg`);
// écrire dans la séance (même format que l'app iPhone : lignes à faire dans pend, marqueur pendV = 2)
const svPend = (i, pend, extra) => svUp(o => { if (!o.ex[i]) return; o.ex[i].pend = pend; o.pendV = 2; if (extra) extra(o); });

// ---------- écran avant la séance (iPhone : Choose) ----------
function svChooseHTML() {
  const I = typeof progInfo === "function" ? progInfo() : null, nx = I && I.next, P = program(), names = Object.keys(P);
  const hab = typeof lieuHabituel === "function" ? lieuHabituel() : null, sl = S.svLieu && S.svLieu.day === todayKey() ? S.svLieu.lieu : hab;
  const lieuOn = !!hab && typeof lieuJourSet === "function", lieuN = k => (SALLE_LIEUX.find(x => x[0] === k) || [k, k])[1];
  const pills = `<div class="svpills">${I ? `<button class="pchip svchip" data-act="tab" data-v="progs" aria-label="Programme actif : ${esc(progVu(I.name))}. Changer de programme">${esc(progVu(I.name))}${I.week ? ` · semaine ${I.week}` : ""} ${svChev()}</button>` : ""}
    ${lieuOn ? `<button class="svlieu" data-act="svLieuAsk" aria-haspopup="dialog" aria-label="Lieu de la prochaine séance : ${esc(lieuN(sl))}. Changer">${MS_EMO[sl] || ""} ${esc(lieuN(sl))} ▾</button>` : ""}</div>`;
  const card = n => { const k = (P[n].ex || []).length; return `<div class="phero svcard" data-u="muscu"><div class="pname">${esc(seaVu(n))}</div>
    ${k ? `<button class="svvoir" data-act="svPreview" data-v="${esc(n)}">${k} exercice${k > 1 ? "s" : ""} · <u>voir les exercices ›</u></button>` : `<div class="psub">0 exercice</div>`}
    <button class="pgo" data-act="startW" data-v="${esc(n)}" aria-label="Commencer la séance ${esc(seaVu(n))}">Commencer</button></div>`; };
  const when = nx && nx.rest ? `Repos aujourd'hui · prochaine séance ${nx.rest === 1 ? "demain" : `dans ${nx.rest} jours`}` : "Prochaine séance";
  const dur = nx ? pdDurHTML(nx.name, nx.min) : ""; // moins de temps (pendant.js)
  const hero = I && nx ? `<div class="phero" data-u="muscu"><div class="psup">${when}</div><div class="pname">${esc(seaVu(nx.name))}</div>
      <button class="svvoir" data-act="svPreview" data-v="${esc(nx.name)}">${nx.ex} exercice${nx.ex > 1 ? "s" : ""}${nx.min && !dur ? ` · ~${nx.min} min` : ""}${I.week ? ` · semaine ${I.week}` : ""} · <u>voir ›</u></button>${dur}
      ${I.deload ? `<div class="psub">Semaine légère : ${slWhat()}</div>` : ""}
      <div class="svstart"><button class="pgo" data-act="startW" data-v="${esc(nx.name)}" aria-label="Commencer la séance ${esc(seaVu(nx.name))}">Commencer</button>
      <button class="svcal" data-act="pastOpen" aria-label="Noter une séance passée" title="Noter une séance passée"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7.5 13h1M11.5 13h1M15.5 13h1M7.5 16.5h1M11.5 16.5h1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div></div>` : "";
  const others = nx ? names.filter(n => n !== nx.name) : [];
  const chg = I && nx ? `<button class="svline" data-act="pChg" aria-expanded="${!!S.pChg}" aria-label="Changer de séance, ${others.length} autre${others.length > 1 ? "s" : ""}"><b>⇄&nbsp; Changer de séance</b><span>${others.length ? `${others.length} autre${others.length > 1 ? "s" : ""} ` : ""}${S.pChg ? "▴" : "›"}</span></button>${S.pChg ? others.map(card).join("") : ""}`
    : names.map(card).join("") + `<button class="svline" data-act="pastOpen"><b>Noter une séance passée</b><span>›</span></button>`;
  const gen = ACT.genOpen ? `<button class="svline svgen" data-act="genOpen" aria-label="Programme fait pour moi. Ton matériel, tes jours, ton niveau"><span class="grow"><span class="svgenh"><b>✨ Programme fait pour moi</b><i>PLUS</i></span><span class="svgens">Ton matériel, tes jours, ton niveau</span></span><b>›</b></button>` : "";
  return `${statusBanner()}${typeof spBarHTML === "function" ? spBarHTML() : ""}<h1 class="svh1">Séance</h1>${typeof autoClosedHTML === "function" ? autoClosedHTML() : ""}${typeof suCreatHTML === "function" ? suCreatHTML() : ""}${typeof painFollowHTML === "function" ? painFollowHTML() : ""}
    ${pills}${hero}${deloadCardHTML()}${chg}${gen}`; // carte « Récupération des muscles » : retirée de l'affichage le 05/12, code gardé (recoveryCardHTML)
}
// aperçu d'une séance sans la commencer (iPhone : /apercu)
function svPreviewSheet() {
  const n = S.svPrev, t = program()[n] || { ex: [] };
  return `<div data-u="muscu"><div class="row between" style="align-items:flex-start"><div><h2 style="margin:0">${esc(seaVu(n))}</h2><div class="xs mut">${t.ex.length} exercice${t.ex.length > 1 ? "s" : ""}${t.ex.length ? " · touche un exercice pour sa fiche" : ""}</div></div><button class="ghost" data-act="closeSheet">Fermer</button></div>
    ${t.ex.length ? `<div class="svprevl">${t.ex.map(id => { const x = getEx(id), rr = repRange(id), img = exImgOf(id); return `<button class="svprow" data-act="ficheOpen" data-v="${esc(id)}"><span class="svth">${svThumb(id, img)}</span><span class="grow"><b>${esc(x.name)}</b><span class="xs mut">${rr[0]}-${rr[1]} reps · repos ${fmtRestFr(restDefault(id))}</span></span><span class="mut">›</span></button>`; }).join("")}</div>`
      : `<p class="sm mut">Pas encore d'exercice dans cette séance : ajoute-les pendant la séance.</p>`}
    <button style="width:100%;margin-top:12px" data-act="svPrevGo" data-v="${esc(n)}">Commencer</button></div>`;
}
const svNomLu = id => { const n = getEx(id).name; return typeof i18nTr === "function" && I18N.chain.length ? i18nTr(n, I18N.chain, I18N.lang) : n; }; // initiale quand l'image manque : celle du nom lu à l'écran, pas du nom français
const svThumb = (id, img) => `<b translate="no">${esc((svNomLu(id) || "?").charAt(0).toUpperCase())}</b>${img ? `<img src="${esc(exThumb(img))}" alt="" loading="lazy" data-imgko="">` : ""}`;
// lieu avant de commencer : pour la prochaine séance d'aujourd'hui seulement (jamais enregistré ; iPhone : StartLieu)
function svLieuSheet() {
  const hab = lieuHabituel(), cur = S.svLieu && S.svLieu.day === todayKey() ? S.svLieu.lieu : hab;
  return `<div data-u="muscu"><h2 style="margin:0 0 4px">Où t'entraînes-tu aujourd'hui ?</h2><p class="xs mut" style="margin:0 0 10px">Pour ta prochaine séance. Ton lieu habituel ne change pas.</p>
    <div class="wmenu">${SALLE_LIEUX.map(([k, n]) => `<button data-act="svLieuSet" data-v="${k}" aria-pressed="${k === cur}">${k === cur ? "✓ " : ""}${MS_EMO[k] || ""} ${esc(n)}${k === hab ? ` <span class="xs mut">· habituel</span>` : ""}</button>`).join("")}
    ${ACT.msOpen ? `<button data-act="msOpen">Ma salle : mon matériel…</button>` : ""}<button data-act="svGym">Salle 3D</button></div>
    <button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button></div>`;
}

// ---------- séance en cours (iPhone : Live) ----------
const svClock = ms => { const x = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), s = x % 60, p = v => String(v).padStart(2, "0"); return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`; };
const svRestTxt = s => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s} s`);
function svLiveHTML(w) {
  const st = svSt(), now = Date.now(), dur = wDurMs(w), shown = w.ex.map((e, i) => ({ e, i })).filter(x => !x.e.hidden && !pdHide(w, x.i));
  const tot = SVR.liveTotals(shown.map(({ e }) => ({ sets: e.sets || [], mt: mtOf(e.id) }))), day = dateKey(new Date(w.start));
  const hdr = `<div class="svhdr" data-u="muscu"><button class="svtitle" data-act="svMenu" aria-label="${esc(seaVu(w.name))}, ${fmtDurMin(dur)}. Pause, durée, note, réglages"><b>${esc(seaVu(w.name))} ▾</b><span id="svClock" class="${w.paused ? "paused" : ""}">${w.paused ? "❙❙ en pause" : svClock(dur)}</span></button>
    <button class="svtimer" data-act="svTimer" aria-label="Minuteur de repos"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l2.5 2M9.5 2.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    <button class="svfin" data-act="svFinish">Terminer</button></div>`;
  const pills = `<div class="svpills">${day !== todayKey() ? `<button class="svlieu" data-act="svDate" aria-label="Date de la séance : ${esc(fmtDay(day))}. Changer">📅 ${esc(fmtDay(day))} ▾</button>` : ""}
    ${typeof lieuJourHTML === "function" && typeof lieuJourSet === "function" ? `<button class="svlieu" data-act="ljOpen" aria-haspopup="dialog" aria-label="Lieu d'aujourd'hui : ${lieuNom(lieuDuJour(), 2)}. Changer">${MS_EMO[lieuDuJour()] || ""} Aujourd'hui : ${lieuNom(lieuDuJour(), 2)} ▾</button>` : ""}</div>`;
  const stats = `<div class="svstats" aria-label="Durée ${svDurTxt(dur)}, volume ${svLb() ? `${uWVol(tot.raw)} livres` : `${tot.vol} kilos`}, ${tot.n} séries"><div><span>Durée</span><b id="svDur">${svDurTxt(dur)}</b></div><div><span>Volume</span><b>${svLb() ? `${uWVol(tot.raw).toLocaleString("fr-FR")} lb` : `${tot.vol.toLocaleString("fr-FR")} kg`}</b></div><div><span>Séries</span><b>${tot.n}</b></div></div>`;
  const warm = wuLineHTML(w); // l'échauffement (echauf.js, lot 5 du 31/12) : une ligne à la place de la case ; ses 8 mouvements à la poulie sont dans « Ajouter »
  S._svC = { w: w._id, x: {} }; const ssSeen = {}; // (cache du dessin : lignes de chaque exercice, relues par la carte superset et la ligne en cours)
  const blocks = shown.map(({ e, i }) => { const g = e.ss && !svEdit() ? sxGroup(w.ex, i).filter(k => !w.ex[k].done) : null;
    if (g && g.length > 1 && g.includes(i)) { if (ssSeen[e.ss]) return ""; ssSeen[e.ss] = 1; return pdSepHTML(w, i) + svSSHTML(w, g); }
    return pdSepHTML(w, i) + svBlockHTML(w, i); }).join("");
  const note = w.notes ? `<button class="svnote" data-act="wNote"><span class="xs mut">📝 Note de séance</span><span>${esc(w.notes)}</span></button>` : "";
  return `${hdr}${statusBanner()}<div class="svlive" data-u="muscu">${w.ten ? "" : pills + stats}${typeof sxTopHTML === "function" ? sxTopHTML(w) : ""}${pdTopHTML(w)}${slBandHTML(w)}${warm}${blocks}${pdPutHTML(w)}
    <button class="svaddex" data-act="addEx">+ Ajouter un exercice</button>${note}<div class="wend" aria-hidden="true"></div>${st.focus ? `<div style="height:440px" aria-hidden="true"></div>` : ""}</div>${svPadHTML(w)}${svUndoHTML()}`;
}
// une ligne de série. c = { cols, recs, ch, nextTodo, st, mt, fmt, sets, cur } ; tour = ligne d'un tour de superset (vignette et nom à la place de SÉRIE | PRÉCÉDENT)
// superset : un nom trop long pour la colonne prend sa propre ligne (jugé dans la langue affichée ; même règle : sxNomLong, superset-tours.ts)
const svNomLong = (nom, badge) => { const t = typeof I18N !== "undefined" && I18N.chain.length ? (I18N.chain.find(d => d[nom]) || {})[nom] || nom : nom; return t.length > (badge ? 12 : 30) || t.split(/[\s-]+/).some(m => m.length > 11); };
function svRowHTML(w, i, X, rows, k, c, tour) {
  const { cols, recs, ch, nextTodo, st, mt, fmt, sets } = c, row = rows[k];
    const rec = row.logged ? recs[row.idx] : null, on = st.focus && st.focus.i === i && st.focus.row === k, chr = ch && ch.row === k ? ch : null;
    const prevTxt = row.prev ? fmt(row.prev) : "—", kl = SVR.kindSay(row);
    const cells = cols.map((c, ci) => { const cellOn = on && st.focus.field === c.f, typed = row.logged || row.typed[c.f], v = row.vals[c.f];
      const txt = chr && chr.on ? SVR.fmtNum(chr.goal || v) : cellOn && st.pad && !st.pad.fresh ? st.pad.text : svPdc(mt, c.f, v) ? "PDC" : svCellShow(row, c.f, c.pf);
      return `<button class="svcv ${mt === "time" ? "t" : cols.length === 1 ? "wide" : ""}" data-act="svCell" data-i="${i}" data-r="${k}" data-f="${c.f}" ${chr && chr.on ? "disabled" : ""} aria-label="${c.lab} : ${esc(txt === "PDC" ? "poids du corps" : txt || "vide")}${typed ? "" : ", proposé"}. Toucher pour taper"><span class="svbox ${row.logged ? "lg" : ""} ${cellOn ? "on" : ""} ${typed || (cellOn && st.pad && !st.pad.fresh) ? "typed" : ""}${String(txt).length > 4 ? " long" : ""}">${chr && chr.on ? `<span class="svchrlive" data-t0="${chr.t0}" data-goal="${chr.goal || 0}">${svClock((Date.now() - chr.t0))}</span>` : esc(txt || "–")}${row.up && ci === cols.length - 1 ? `<i class="svup" aria-label="mieux que la dernière fois">▲</i>` : ""}${!row.logged && c.f === "w" && X.sug && X.sug.up && mt === "wr" && row.kind === "n" && !typed && !row.fol && !cellOn ? `<i class="svup" aria-label="plus lourd que la dernière fois">▲</i>` : ""}</span></button>`; }).join("");
    const go = mt === "time" ? (!(chr && chr.on) && k !== nextTodo ? `<span class="svcg"></span>` : `<button class="svcg" data-act="${chr && chr.on ? "svChStop" : "svChGo"}" data-i="${i}" data-r="${k}" aria-label="${chr && chr.on ? "Arrêter le chrono" : chr ? "Reprendre le chrono" : "Lancer le chrono"}"><span class="svplay">${chr && chr.on ? "■" : "▶"}</span></button>`) : "";
    const isCur = !row.logged && !svEdit() && c.cur && c.cur.i === i && c.cur.row === k, cls = `svrw${row.logged ? " done" : ""}${isCur ? " cur" : ""}`;
    if (tour) return `<div class="${cls} svtl" data-i="${i}" data-r="${k}"><div class="svtr svrow ${row.logged ? "ok" : ""}${c.xr || svNomLong(svShort(w, i), row.kind !== "n" || !!rec) ? " svlong" : ""}" aria-label="${esc(X.name)}. ${esc(kl)}. La dernière fois : ${esc(row.prev ? prevTxt : "rien")}.">
      <button class="svtlx" data-act="exInfo" data-v="${esc(X.e.id)}" data-i="${i}" aria-label="${esc(X.name)} : ouvrir la fiche"><span class="svth">${svThumb(X.e.id, X.img)}</span><span class="svtln"><b>${esc(svShort(w, i))}</b><i>${esc(row.prev ? prevTxt : X.mt !== "time" && X.mt !== "dist" ? `${X.rr[0]}-${X.rr[1]} reps` : "")}</i></span></button>
      ${row.kind !== "n" || rec ? `<button class="svcn svtlk" data-act="svNum" data-i="${i}" data-r="${k}" aria-label="${esc(kl)}${rec ? ` · record : ${esc(recordLabel(rec, sets[row.idx]))}` : ""}. Type de série${rec ? " et record" : ""}"><span class="svnum k-${row.kind}${SVR.TECH.some(x => x[0] === row.kind) ? " kt" : ""}">${rec ? "🏆" : esc(row.label)}</span></button>` : ""}${cells}${go}${c.xr ? xrPill(i, rows, k) : ""}
      <button class="svco" data-act="svOk" data-i="${i}" data-r="${k}" role="checkbox" aria-checked="${row.logged}" aria-label="${row.logged ? "Série validée. Toucher pour la remettre à faire" : chr && chr.on ? "Arrêter le chrono et noter la série" : "Valider cette série telle quelle"}"><span class="svok ${row.logged ? "on" : ""}">✓</span></button></div>
      <button class="svdel" data-act="svDel" data-i="${i}" data-r="${k}" aria-label="Retirer cette série de ${esc(X.name)}" tabindex="-1">Retirer</button></div>
      ${st.bubble && st.bubble.i === i && st.bubble.row === k && rec ? svBubbleHTML(X, row, rec) : ""}`;
    return `<div class="${cls}" data-i="${i}" data-r="${k}"><div class="svtr svrow ${row.logged ? "ok" : ""}" aria-label="${esc(kl)}. La dernière fois : ${esc(row.prev ? prevTxt : "rien")}.">
      <button class="svcn" data-act="svNum" data-i="${i}" data-r="${k}" aria-label="${esc(kl)}${rec ? ` · record : ${esc(recordLabel(rec, sets[row.idx]))}` : ""}. Type de série${rec ? " et record" : ""}"><span class="svnum k-${row.kind}${SVR.TECH.some(x => x[0] === row.kind) ? " kt" : ""}">${rec ? "🏆" : esc(row.label)}</span></button>
      <span class="svcp svprev">${esc(prevTxt)}</span>${cells}${go}${c.xr ? xrPill(i, rows, k) : ""}
      <button class="svco" data-act="svOk" data-i="${i}" data-r="${k}" role="checkbox" aria-checked="${row.logged}" aria-label="${row.logged ? "Série validée. Toucher pour la remettre à faire" : chr && chr.on ? "Arrêter le chrono et noter la série" : "Valider cette série telle quelle"}"><span class="svok ${row.logged ? "on" : ""}">✓</span></button></div>
      <button class="svdel" data-act="svDel" data-i="${i}" data-r="${k}" aria-label="Retirer la série ${esc(row.label)}" tabindex="-1">Retirer</button></div>
      ${st.bubble && st.bubble.i === i && st.bubble.row === k && rec ? svBubbleHTML(X, row, rec) : ""}`;
}
// un exercice (iPhone : ExerciseBlock)
function svBlockHTML(w, i) {
  const X = svEx(w, i), e = X.e, mt = X.mt, cols = svCols(mt), rows = svRowsOf(X), st = svSt(), sets = e.sets || [], worked = sets.filter(z => !z.wu);
  const fmt = s => svFmt(s, mt), ss = e.ss ? `<div class="sstag">⛓ Superset ${esc(e.ss)}${(k => k != null ? ` · puis ${esc(getEx(w.ex[k].id).name)}` : " · repos après celui-ci")(typeof sxNextInGroup === "function" ? sxNextInGroup(w.ex, i) : null)}</div>` : "";
  if (e.done && worked.length) return `<button class="svblk svfold ${e.ss ? "ss" : ""}" data-act="exReopen" data-i="${i}" aria-label="${esc(X.name)}, fini, ${worked.length} séries. Rouvrir"><span class="grow"><b><span class="svgreen">✓ </span>${esc(X.name)}</b><span class="xs mut">${worked.length} série${worked.length > 1 ? "s" : ""} · ${worked.map(z => esc(fmt(z))).join(" · ")}</span></span><span class="svacc">Modifier</span></button>`;
  const tag = SVR.goalTag(X.hint, sets), note = svEdit() ? e.note || lastNote(e.id, w._id) || "" : pdNote(w, e);
  const extra = SVR.moreLastTime(rows, X.prev && X.prev.sets, fmt), vline = SVR.variantLine(X.sib, X.eq, X.prev && X.prev.sets, fmt), sline = SVR.startLine(X.start, mt, sets, X.prev && X.prev.sets, svWTxt);
  const recs = svRecs(w, i, mt), todo = rows.map((r, k) => (r.logged ? -1 : k)).filter(k => k >= 0), ch = svChOf(w, i, rows), nextTodo = ch && ch.row >= 0 ? ch.row : todo[0];
  const head = rows.length ? `<div class="svtr svthd"><span class="svcn">SÉRIE</span><span class="svcp">PRÉCÉDENT</span>${cols.map(c => `<span class="svcv ${mt === "time" ? "t" : cols.length === 1 ? "wide" : ""}">${c.lab}</span>`).join("")}${mt === "time" ? `<span class="svcg"></span>` : ""}${xrShow(mt) ? `<span class="svxr">RIR</span>` : ""}<span class="svco">✓</span></div>` : "";
  const ru = svEdit() ? null : mtEx(w, i, { X, rows }); // la montée en charge (monteevue.js, mode expert)
  const ctx = { xr: xrShow(mt), cols, recs, ch, nextTodo, st, mt, fmt, sets, cur: svCur(w) };
  const body = rows.map((row, k) => svRowHTML(w, i, X, rows, k, ctx)).join("");
  return `<div class="svblk ${e.ss ? "ss" : ""}">${ss}<div class="svexh"><button class="svexn" data-act="exInfo" data-v="${esc(e.id)}" data-i="${i}" aria-label="${esc(X.name)} : ouvrir la fiche"><span class="svth">${svThumb(e.id, X.img)}</span><span class="svname">${esc(X.name)}</span></button>
      ${svEdit() ? "" : pdBookBtn(i)}<button class="svdots" data-act="svExMenu" data-i="${i}" aria-label="Options de ${esc(X.name)}">⋯</button></div>
    <div class="svsub"><button class="svrest" data-act="svRestAsk" data-i="${i}" aria-label="Repos ${svRestTxt(X.rest)}. Changer">⏱ ${svRestTxt(X.rest)}</button>${mtBtnHTML(ru, i)}${svEdit() ? "" : pdTags(w, i)}${mt !== "time" && mt !== "dist" ? `<span class="xs mut">${X.rr[0]} à ${X.rr[1]} reps visées${tag ? ` · ${esc(tag)}` : ""}</span>` : ""}</div>
    ${typeof riskLineHTML === "function" ? riskLineHTML(e.id, i) : ""}${typeof lieuLineHTML === "function" ? lieuLineHTML(e.id, i) : ""}${cdLineHTML(w, i, X.sug)}
    ${note ? `<button class="svnoteex xs mut" data-act="${svEdit() ? "svExNote" : "pdBook"}" data-i="${i}">✎ ${esc(note)}</button>` : ""}${mtPanHTML(ru, i)}${rows.length ? `<div class="svpan${ctx.xr ? " xr" : ""}">${head}${body}</div>` : ""}
    ${sline ? `<div class="svgrey">${esc(sline)}</div>` : ""}${vline ? `<div class="svgrey">${esc(vline)}</div>` : ""}${extra ? `<div class="svgrey">${esc(extra)}</div>` : ""}
    ${svEdit() ? "" : pdNextHTML(w, i, rows)}<button class="svaddset" data-act="svAddRow" data-i="${i}">+ Ajouter une série</button>${!rows.length && !extra && !vline ? `<div class="svgrey">Aucune série prévue</div>` : ""}</div>`;
}
// ---------- lot 1 du 28/12 : ligne en cours, superset tour par tour ----------
// lignes d'un exercice pendant un dessin (gardées le temps du dessin : la carte superset et la ligne en cours les relisent)
function svXR(w, k) { const C = S._svC && S._svC.w === w._id && !svEdit() ? S._svC.x : null; if (C && C[k]) return C[k]; const X = svEx(w, k), o = { X, rows: svRowsOf(X) }; if (C) C[k] = o; return o; }
// total(k) pour sxTourEnd / sxTours : lignes de travail (notées + à faire), sans l'échauffement
function svTotalOf(w) { const m = {}; return k => (k in m ? m[k] : (m[k] = w.ex[k] ? svRowsOf(svEx(w, k)).filter(r => r.kind !== "w").length : 0)); }
const svWorkRow = (rows, t) => rows.map((r, k) => k).filter(k => rows[k].kind !== "w")[t];
// la ligne « en cours » (elle s'allume) : la suite de l'exercice de la dernière série cochée, sinon le premier exercice qui a encore une ligne
function svCur(w) {
  if (S._svC && S._svC.w === w._id && "cur" in S._svC) return S._svC.cur;
  let last = 0, lt = -1; w.ex.forEach((e, k) => (e.sets || []).forEach(s => { if ((s.t || 0) >= lt) { lt = s.t || 0; last = k; } }));
  const n = w.ex.length, ok = k => { const e = w.ex[k]; return e && !e.hidden && !e.put && !e.dropped && !e.swapped && !e.done; }, tot = k => svXR(w, k).rows.filter(r => r.kind !== "w").length;
  let cur = null;
  for (let d = 0; d < n && !cur; d++) { const k = (last + d) % n; if (!ok(k)) continue; const rows = svXR(w, k).rows;
    if (w.ex[k].ss && sxGroup(w.ex, k).filter(ok).length > 1) { const wu = rows.findIndex(r => !r.logged && r.kind === "w"); if (wu >= 0) { cur = { i: k, row: wu }; break; }
      const T = sxTours(w.ex, k, tot).find(x => x.lines.some(l => !l.logged && ok(l.i))); if (!T) continue; const l = T.lines.find(l => !l.logged && ok(l.i)), r = svWorkRow(svXR(w, l.i).rows, T.t); if (r != null) cur = { i: l.i, row: r }; }
    else { const r = rows.findIndex(x => !x.logged); if (r >= 0) cur = { i: k, row: r }; } }
  if (S._svC && S._svC.w === w._id) S._svC.cur = cur; return cur;
}
// petite flèche dessinée (le caractère « ⌄ » tombait trop bas sur Windows) ; up : vers le haut
const svChev = up => `<svg class="svchv${up ? " up" : ""}" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 4.2 6 8l3.8-3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// « baisser le clavier » : un clavier et une flèche vers le bas (29/12 : la simple flèche ne se voyait pas)
const svKbd = () => `<svg class="svkbd" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="22" height="13" rx="3"/><path d="M7.5 8.5h.01M12 8.5h.01M16.3 8.5h.01M20.5 8.5h.01M10 13h8M10 21.5l4 3.5 4-3.5"/></svg>`;
// les trois dessins de la touche du bas (dessinés : selon la police, « ↓ » était maigre)
const svGoIco = go => `<svg class="svkbd" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${go === "ok" ? "M5 12.5l4.5 4.5L19 7.5" : go === "down" ? "M12 5v14M6 13l6 6 6-6" : "M5 12h14M13 6l6 6-6 6"}"/></svg>`;
const svSSTitle = n => (n === 2 ? "Superset, repos après les deux" : n === 3 ? "Superset, repos après les trois" : `Superset, repos après les ${n}`);
// un superset : une seule carte, un tour = une ligne par exercice ; tours finis pliés (on touche pour changer un chiffre)
function svSSHTML(w, g) {
  const st = svSt(), G = w.ex[g[0]].ss, P = g.map(i => { const { X, rows } = svXR(w, i), e = X.e, mt = X.mt, sets = e.sets || [], ch = svChOf(w, i, rows), todo = rows.map((r, k) => (r.logged ? -1 : k)).filter(k => k >= 0);
    return { i, X, rows, c: { xr: xrShow(mt), cols: svCols(mt), recs: svRecs(w, i, mt), ch, nextTodo: ch && ch.row >= 0 ? ch.row : todo[0], st, mt, fmt: s => svFmt(s, mt), sets, cur: svCur(w) } }; });
  const by = {}; P.forEach(p => { by[p.i] = p; });
  const line = (i, k) => svRowHTML(w, i, by[i].X, by[i].rows, k, by[i].c, true), open = (st.ssOpen || {});
  const tours = sxTours(w.ex, g[0], k => (by[k] ? by[k].rows.filter(r => r.kind !== "w").length : 0)).map(T => Object.assign(T, { lines: T.lines.filter(l => by[l.i]) })).filter(T => T.lines.length);
  const warm = P.flatMap(p => p.rows.map((r, k) => (r.kind === "w" ? line(p.i, k) : "")).filter(Boolean));
  const body = tours.map(T => { const key = `${G}:${T.t}`, rowsOf = T.lines.map(l => [l.i, svWorkRow(by[l.i].rows, T.t)]).filter(x => x[1] != null), fin = rowsOf.every(([i, k]) => by[i].rows[k].logged);
    if (fin && !open[key] && !rowsOf.some(([i, k]) => st.focus && st.focus.i === i && st.focus.row === k)) return `<button class="svtf" data-act="ssFold" data-v="${key}" aria-expanded="false" aria-label="Tour ${T.t + 1}, fini. Toucher pour changer un chiffre"><span class="svok on">✓</span><b>Tour ${T.t + 1}</b><span class="svtfv">${rowsOf.length > 2 ? `${rowsOf.length} séries` : rowsOf.map(([i, k]) => esc(by[i].c.fmt(by[i].c.sets[by[i].rows[k].idx]))).join("&ensp;")}</span><i aria-hidden="true">${svChev()}</i></button>`;
    return `<div class="svtour${fin ? " fin" : ""}"><button class="svtt" data-act="${fin ? "ssFold" : "ssTour"}" data-v="${key}" data-g="${g[0]}" data-t="${T.t}" ${fin ? `aria-expanded="true"` : ""} aria-label="Tour ${T.t + 1}${fin ? ". Replier" : ". Type de série, retirer ce tour"}"><span>Tour ${T.t + 1}</span><i aria-hidden="true">${fin ? svChev(1) : "⋯"}</i></button>${rowsOf.map(([i, k]) => line(i, k)).join("")}</div>`; }).join("");
  const extra = P.map(p => { const e = p.X.e, note = pdNote(w, e); return `${typeof riskLineHTML === "function" ? riskLineHTML(e.id, p.i) : ""}${typeof lieuLineHTML === "function" ? lieuLineHTML(e.id, p.i) : ""}${cdLineHTML(w, p.i, p.X.sug, svShort(w, p.i))}${note ? `<div class="svnoteex xs mut">✎ ${esc(p.X.name)} : ${esc(note)}</div>` : ""}`; }).join("");
  return `<div class="svblk svss" data-ss="${esc(G)}"><div class="svssh"><span class="svsst">${svSSTitle(g.length)}</span><button class="svdots" data-act="ssMenu" data-i="${g[0]}" aria-label="Options du superset">⋯</button></div>${extra}
    <div class="svssb">${warm.length ? `<div class="svtour"><div class="svtt"><span>Échauffement</span></div>${warm.join("")}</div>` : ""}${body}
    <button class="svaddset" data-act="ssAddTour" data-i="${g[0]}">+ Ajouter un tour</button></div></div>`;
}
// menu ⋯ du superset : chaque exercice garde son menu (remplacer, note, réglage, retirer du superset…)
function ssMenuSheet() {
  const w = liveWorkout(), i = S.ssFrom; if (!w || !w.ex[i]) return `<h2>Pas de séance en cours</h2><button style="width:100%" data-act="closeSheet">OK</button>`;
  const g = sxGroup(w.ex, i);
  return svMenuSheet("Superset", g.map(k => `<button data-act="svExMenu" data-i="${k}">${esc(getEx(w.ex[k].id).name)}</button>`).concat([`<button data-act="ssAsk" data-i="${i}">Ajouter un exercice au superset</button>`, `<button data-act="ssUndo" data-i="${i}">Défaire le superset</button>`]), "Chaque exercice garde ses options.")();
}
// « Tour 3 ⋯ » : le type de série de chaque ligne (comme le numéro d'une ligne normale) et retirer le tour
function ssTourSheet() {
  const w = liveWorkout(), T = S.ssTour; if (!w || !T || !w.ex[T.g]) return `<h2>Pas de séance en cours</h2><button style="width:100%" data-act="closeSheet">OK</button>`;
  const L = sxGroup(w.ex, T.g).map(i => [i, svWorkRow(svRows(i), T.t)]).filter(x => x[1] != null);
  return svMenuSheet(`Tour ${T.t + 1}`, L.map(([i, k]) => `<button data-act="svNum" data-i="${i}" data-r="${k}">Type de série : ${esc(getEx(w.ex[i].id).name)}</button>`).concat([`<button class="danger" data-act="ssTourDel">Retirer ce tour</button>`]))();
}
// records de chaque série notée (mêmes règles que le message de record de logSet et que les Records de Progrès)
function svRecs(w, i, mt) {
  const e = w.ex[i], cnt = x => typeof statSets === "function" ? statSets(x) : workSets(x), wuS = !!profile().wuStats;
  const h = exerciseHistory(e.id, w._id, undefined, true).filter(x => x.sets.length), prior = h.length ? recordPrior(h.flatMap(x => x.sets)) : null;
  const same = hjSame(e.id), today = w.ex.flatMap((o, k) => (k !== i && same(o.id) ? cnt(o) : []));
  return (e.sets || []).map(s => { const counts = !s.wu || wuS; const k = counts && prior && svIsWork(Object.assign({}, s, { wu: false })) ? recordKindLive(s, prior, today, mt) : null; if (counts) today.push(s); return k; });
}
function svBubbleHTML(X, row, rec) {
  const s = X.e.sets[row.idx];
  return `<div class="svbub"><b>🏆 ${esc(recordLabel(rec, s))}</b><div class="sm">${esc(svFmt(s, X.mt))}</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="sec grow small" data-act="exInfo" data-v="${esc(X.id)}" data-i="${X.i}">Voir l'historique</button><button class="ghost small" data-act="svBubble" data-i="${X.i}" data-r="-1">Fermer</button></div></div>`;
}

// ---------- pavé numérique (iPhone : NumPad) ----------
// types de série : plus dans le pavé (décision Séance 8 du 18/12) ; ils se choisissent en touchant le numéro de la série (svTypeSheet)
// case des reps d'une série en rest-pause / myo-reps : « rp » (la touche « , » devient « + » : 6+3+2)
const svPfOf = (r, col) => (col.f === "r" && r && SVR.isMulti(r.kind) ? "rp" : col.pf || col.f);
function svPadHTML(w) {
  const st = svSt(), f = st.focus; if (!f || !st.pad || !w.ex[f.i]) return "";
  const X = svEx(w, f.i), rows = svRowsOf(X), r = rows[f.row]; if (!r) return "";
  const col0 = SVR.colsOf(X.mt).find(c => c.f === f.field) || { f: f.field, lab: "" }, lb = svLb() && svPfOf(r, col0) === "w", col = lb ? Object.assign({}, col0, { lab: col0.lab.replace("KG", "LB") }) : col0, pf = svPfOf(r, col), step = lb ? UNI.STEP : SVR.padStep(pf, X.step);
  const sl = d => (pf === "min" ? `${d < 0 ? "−" : "+"} ${step} s` : SVR.stepLabel(step, d)), int = pf === "r" || pf === "sec";
  const total = st.pad.fresh ? (lb ? uWShow(r.vals.w || 0) : r.vals.w || 0) : SVR.padNum(st.pad.text) || 0;
  let plate = "";
  if (X.mt === "wr" && X.bar && f.field === "w") { const bar = X.bar.kg == null ? null : lb ? uWShow(X.bar.kg) : X.bar.kg;
    if (bar == null) plate = "Poids de la barre pas réglé"; else if (total < bar) plate = total > 0 ? `Moins que la barre (${SVR.fmtNum(bar)} ${lb ? "lb" : "kg"})` : "";
    else if (total === bar) plate = "Barre seule"; // comme l'iPhone (plateView) : « Barre seule » seulement si charge = barre
    else { const p = lb ? UNI.plates(total, bar) : platesFor(total, bar); plate = !p ? "" : `Par côté :${p.out.length ? " " + p.out.map(SVR.fmtNum).join(" + ") : ""}${p.rest > 0 ? ` (+${SVR.fmtNum(p.rest)} à compléter)` : ""}`; } } // 21 kg sur 20 : « Par côté : (+0,5 à compléter) »
  const showRir = !svEdit() && (w.rirOn != null ? !!w.rirOn : progAdv().rir) && !(typeof progRirOff === "function" && progRirOff()) && X.mt !== "time" && X.mt !== "dist";
  const go = SVR.padAct(SVR.colsOf(X.mt).map(c => c.f), f.field, r.logged, svEdit()), goKey = `<button class="svkey go" data-act="svNext" data-k="${go}" aria-label="${go === "ok" ? "Valider la série" : go === "down" ? "Série suivante" : "Case suivante"}">${svGoIco(go)}</button>`;
  const kname = SVR.kindName(r); if (pf === "rp") plate = "Exemple : 6+3+2";
  const key = (k, lab, a11y, cls) => `<button class="svkey ${cls || ""}" data-act="svKey" data-v="${k}" aria-label="${a11y || lab}">${lab}</button>`;
  return `<div class="svpad" data-u="muscu" role="group" aria-label="Pavé numérique"><div class="svpadtop"><span>${col.lab} · ${esc(kname)}</span>${plate ? `<span class="svplate">${esc(plate)}</span>` : ""}</div>
    ${showRir && r.kind !== "w" ? `<div class="svrir"><span>RIR</span>${[0, 1, 2, 3, 4].map(v => `<button class="e${v}${r.rir === v ? " on" : ""}" data-act="svRir" data-v="${v}" role="radio" aria-checked="${r.rir === v}" aria-label="${v === 4 ? "4 ou plus" : v} répétitions en réserve">${v === 4 ? "4+" : v}</button>`).join("")}</div>` : ""}
    <div class="svgrid"><div class="svcol3">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(k => key(k, k)).join("")}${pf === "rp" ? key("+", "+", "plus : mini-série suivante") : int ? `<button class="svkey dim" disabled aria-label="virgule">,</button>` : key(",", pf === "min" ? ":" : ",", pf === "min" ? "deux points, puis les secondes" : "virgule")}${key("0", "0")}${key("⌫", "⌫", "effacer")}</div>
      <div class="svcol1"><button class="svkey" data-act="svPadClose" aria-label="Baisser le clavier">${svKbd()}</button><button class="svkey sm" data-act="svStep" data-v="-1" aria-label="moins ${SVR.fmtNum(step)}">${sl(-1)}</button><button class="svkey sm" data-act="svStep" data-v="1" aria-label="plus ${SVR.fmtNum(step)}">${sl(1)}</button>${goKey}</div></div></div>`;
}
function svCol(i, field) { const w = svW(); return SVR.colsOf(mtOf(w.ex[i].id)).find(c => c.f === field) || { f: field }; }
const svPf = (i, row, field) => svPfOf(svRows(i)[row], svCol(i, field));
// écrire la valeur du pavé dans la ligne ; renvoie les lignes à jour
function svCommit() {
  const st = svSt(), f = st.focus; if (!f) return null; const w = svW(); if (!w || !w.ex[f.i]) return null;
  const rows = svRows(f.i), r = rows[f.row]; if (!st.pad || st.pad.fresh || !r) return { i: f.i, rows };
  const c = svCol(f.i, f.field), pf = svPfOf(r, c), v0 = SVR.cellVal(pf, st.pad.text), v = f.field === "w" && v0 != null ? (svLb() ? uWIn(v0) : v0) : v0; st.pad = { text: st.pad.text, fresh: true };
  if (pf === "rp") { const p = SVR.parseReps(st.pad.text); // « 6+3+2 » : r = le total, rp = les mini-séries
    if (r.logged) { if (!p) return { i: f.i, rows }; svUp(o => { const s = o.ex[f.i] && o.ex[f.i].sets[r.idx]; if (!s) return; s.r = p.r; if (p.rp) s.rp = p.rp; else delete s.rp; }); if (svEdit()) mfBig(f.i, f.row, "r"); }
    else svPend(f.i, SVR.typeReps(rows, f.row, p));
    return { i: f.i, rows: svRows(f.i) }; }
  if (r.logged) { if (v == null) return { i: f.i, rows }; svUp(o => { const s = o.ex[f.i] && o.ex[f.i].sets[r.idx]; if (s) s[f.field] = v; }); if (svEdit()) mfBig(f.i, f.row, f.field); }
  else svPend(f.i, SVR.typePending(rows, f.row, f.field, v));
  return { i: f.i, rows: svRows(f.i) };
}
function svOpenCell(i, row, field) {
  const st = svSt(); if (st.focus && (st.focus.i !== i || st.focus.row !== row || st.focus.field !== field)) svCommit();
  const rows = svRows(i), r = rows[row]; if (!r) return; const c = svCol(i, field);
  st.focus = { i, row, field }; st.pad = { text: svCellShow(r, field, c.pf), fresh: true }; st.bubble = null; render();
  svSee(i, row);
}
// la ligne reste au-dessus du pavé et de la barre de repos, et sous l'en-tête
function svSee(i, row, ms) {
  setTimeout(() => { const el = document.querySelector(`.svrw[data-i="${i}"][data-r="${row}"]`); if (el) {
    const box = q => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.height ? r : null; }; let r = el.getBoundingClientRect();
    const haut = (box(".svhdr") || { bottom: 82 }).bottom + 4, pad = (box(".svpad") || { top: window.innerHeight }).top, barre = box("#restBar") || box("#chronoBar"); // la place vraiment libre, mesurée
    let h0 = haut, bas = Math.min(pad, barre ? barre.top : pad) - 4; const f = svSt().focus, c = f && f.i === i && f.row === row && box(`.svrw[data-i="${i}"][data-r="${row}"] [data-act=svCell][data-f="${f.field}"]`);
    if (c && r.height > bas - h0 && (!barre || r.height + 8 > pad - barre.bottom)) r = c; // ligne trop haute pour la place (superset, reps en réserve) : au moins la case touchée
    // écran court : pas de place au-dessus de la barre pour la plus haute des lignes, elles se mettent toutes entre elle et le clavier. Même côté d'une série à l'autre :
    // une ligne cochée est moins haute, seule elle tenait au-dessus, et l'écran sautait à chaque série
    const haute = Math.max(r.height, ...[...document.querySelectorAll(".svrw")].map(x => x.offsetHeight));
    if (barre && bas - h0 < haute && pad - barre.bottom >= r.height + 8) { h0 = barre.bottom + 4; bas = pad - 4; }
    if (r.bottom > bas || r.top < h0) window.scrollBy({ top: r.top - Math.max(h0, Math.min(140, bas - r.height)), behavior: "smooth" }); } }, ms || 30);
}
// écran tourné avec le clavier ouvert : la ligne qu'on remplit revient dans la place libre (la largeur seulement : la barre d'adresse change la hauteur en défilant)
let svLarg = window.innerWidth;
addEventListener("resize", () => { if (window.innerWidth === svLarg) return; svLarg = window.innerWidth;
  setTimeout(() => { const f = S.tab === "workout" && svSt().focus; if (f) svSee(f.i, f.row); }, 220); }); // relu après l'attente : une autre case a pu être ouverte
function svClose() { const res = svCommit(); const st = svSt(); st.focus = null; st.pad = null; render(); return res; }

let svGoAt = -1e9; const SV_GO_MS = 400;
// ↓ : la prochaine ligne à faire, dans l'ordre de l'écran (superset : échauffements, puis tour par tour) ; null = plus rien
function svDown(i, row) {
  const w = svW(), g = sxGroup(w.ex, i).filter(k => w.ex[k]), R = {}; (g.length > 1 ? g : [i]).forEach(k => { R[k] = svRows(k); });
  let L = R[i].map((r, k) => [i, k]);
  if (g.length > 1) { const n = k => (R[k] || svRows(k)).filter(r => r.kind !== "w").length;
    L = g.flatMap(k => R[k].map((r, j) => (r.kind === "w" ? [k, j] : null)).filter(Boolean)).concat(sxTours(w.ex, i, n).flatMap(T => T.lines.filter(l => R[l.i]).map(l => [l.i, svWorkRow(R[l.i], T.t)]).filter(x => x[1] != null))); }
  const at = L.findIndex(x => x[0] === i && x[1] === row), nx = L.slice(at + 1).find(([k, j]) => !R[k][j].logged); return nx ? { i: nx[0], row: nx[1] } : null;
}

// ---------- ✓, retirer, ajouter (iPhone : check, remove, add) ----------
// pad : validée depuis le pavé (touche ✓, Entrée) ; le pavé reste ouvert sur la série, qu'on peut encore corriger
function svLog(i, at, pad) {
  const st = svSt(), res = st.focus ? svCommit() : null, w = liveWorkout(); if (!w || !w.ex[i]) return;
  let rows = res && res.i === i ? res.rows : svRows(i), row = rows[at]; if (!row) return;
  const e = w.ex[i], mt = mtOf(e.id), C = svChCur();
  // ✓ pendant le chrono : arrêter et noter
  const byChrono = !!(C && C.run && C.i === i && !row.logged && C.idx === row.idx);
  if (byChrono) { const sec = Math.max(1, Math.round((Date.now() - C.t0) / 1000)); svPend(i, SVR.typePending(rows, at, "sec", sec)); S.chrono = null; rows = svRows(i); row = rows[at]; }
  st.focus = null; st.pad = null; st.bubble = null;
  if (row.logged) { // remettre à faire (la ligne garde ses valeurs, en noir)
    const s0 = e.sets[row.idx], back = { k: row.kind, w: s0.w, r: s0.r, rir: s0.rir ?? null }; if (s0.sec) back.sec = s0.sec; if (s0.km) back.km = s0.km; if (Array.isArray(s0.rp) && s0.rp.length > 1) back.rp = s0.rp.slice();
    if (C && C.i === i) C.idx += 1;
    updW(o => { o.ex[i].sets.splice(row.idx, 1); o.ex[i].pend = [back, ...SVR.pendOf(rows)]; o.pendV = 2; }); return;
  }
  if (!SVR.canLog(row.vals, mt)) { svOpenCell(i, at, SVR.colsOf(mt)[0].f); return; } // pas de charge connue : la taper d'abord
  // faute de frappe (décision 7, 18/12) : « C'est bon ? » avant de noter un chiffre énorme (pas pour un temps mesuré par le chrono)
  const okd = S.svBigOk && S.svBigOk.i === i && S.svBigOk.at === at; S.svBigOk = null;
  if (!okd && !byChrono) { const big = SVR.bigAsk(row.vals, mt, svPrior(w, e)); if (big) { S.svBig = { i, at, a: big, pad: !!pad }; openSheet(svBigSheet); return; } }
  const first = !(e.sets || []).length, { set, pend } = SVR.afterLog(rows, at);
  if (pad) { const fs = SVR.colsOf(mt), c = fs[fs.length - 1]; st.focus = { i, row: rows.filter(x => x.logged).length, field: c.f }; st.pad = { text: svCellShow(row, c.f, c.pf), fresh: true }; svGoAt = performance.now(); svSee(i, st.focus.row, 120); } // les séries notées sont toujours en haut
  svChAfterGone(i, rows, at);
  const full = Object.assign({ w: set.w ?? 0, r: set.r ?? 0, rir: set.wu || mt === "time" || mt === "dist" ? null : set.rir ?? null, wu: !!set.wu, t: Date.now() }, set.sec ? { sec: set.sec } : {}, set.km ? { km: set.km } : {}, set.k ? { k: set.k } : {}, set.rp ? { rp: set.rp } : {});
  if (w.paused && typeof wResume === "function") wResume();
  const ssSkip = typeof ssSkipRest === "function" && ssSkipRest(w, i, full.wu); if (!ssSkip) restOnCheck(e.id, full.wu);
  if (typeof sndSetDone === "function") sndSetDone(); // son / vibration quand je coche une série (Profil › Sons et vibrations, 19/12)
  updW(o => { o.ex[i].sets.push(full); o.ex[i].pend = pend; o.pendV = 2; });
  // record : même règle que logSet (message court) ; le numéro de la ligne devient 🏆
  const lw = liveWorkout(), cnt = x => typeof statSets === "function" ? statSets(x) : workSets(x), h = exerciseHistory(e.id, lw._id, undefined, true).filter(x => x.sets.length);
  const same = hjSame(e.id), today = lw.ex.flatMap((x, k) => !same(x.id) ? [] : cnt(k === i ? Object.assign({}, x, { sets: (x.sets || []).slice(0, -1) }) : x));
  const kind = !full.wu || !!profile().wuStats ? recordKindLive(full, h.length ? recordPrior(h.flatMap(x => x.sets)) : null, today, mt) : null;
  if (kind) { const ss = ssSkip ? ($(".toast") || {}).textContent || "" : ""; toast(`🏆 Nouveau record : ${recordLabel(kind, full)} !${ss ? ` · ${ss}` : ""}`); }
  // séries pas faites de l'exercice d'avant : demandées en passant à l'exercice suivant (une fois par exercice)
  if (first) { S.svAsked = S.svAsked || {}; for (let k = 0; k < i; k++) { const o = lw.ex[k], key = `${lw._id}:${k}:${o.id}`;
    if (o.hidden || o.dropped || o.put || S.svAsked[key] || !(o.sets || []).length || (o.ss && o.ss === e.ss)) continue;
    if (SVR.missing(svRows(k))) { S.svAsked[key] = 1; setTimeout(() => svAskMissing(k), 400); break; } } }
}
// maxima d'avant pour cet exercice (comme les records) + séries du jour de ce même exercice : « d'habitude »
function svPrior(w, e) {
  const same = hjSame(e.id), h = exerciseHistory(e.id, w._id, undefined, true).filter(x => x.sets.length), today = w.ex.flatMap(x => (same(x.id) ? (x.sets || []).filter(s => !s.wu) : [])); // sans l'échauffement du jour (relecture du 20/12)
  const p = h.length ? recordPrior(h.flatMap(x => x.sets)) : null; return today.length ? recordPrior(today, p) : p;
}
const svBigSheet = () => { const b = S.svBig, w = svW(), e = b && w && w.ex[b.i]; if (!e) return "";
  return `<div data-u="muscu"><h2 style="margin:0 0 4px">C'est bon ?</h2><p class="sm" style="margin:0 0 2px"><b>${esc(getEx(e.id).name)}</b></p><p class="sm mut" style="margin:0 0 14px">${esc(SVR.bigMsg(b.a, svWTxt))}</p>
    <div class="row" style="gap:8px"><button class="sec grow" data-act="svBigFix">Corriger</button><button class="grow" data-act="svBigOk">Oui, c'est bon</button></div></div>`; };
function svAskMissing(k) {
  const w = liveWorkout(); if (!w || !w.ex[k]) return; const n = SVR.missing(svRows(k)); if (!n) return;
  S.svMiss = k; openSheet(() => `<div data-u="muscu"><h2 style="margin:0">${n} série${n > 1 ? "s" : ""} pas faite${n > 1 ? "s" : ""}</h2><p class="xs mut">${esc(getEx(w.ex[k].id).name)} · retirées, elles ne sont pas enregistrées (ni comptées « moins bien »)</p>
    <div class="wmenu"><button data-act="svMissDo">Les faire</button><button class="dangertxt" data-act="svMissRm">Les retirer</button></div><button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button></div>`);
}
function svRemove(i, at) {
  const st = svSt(); if (st.focus) svCommit(); st.focus = null; st.pad = null; st.bubble = null;
  const w = svW(); if (!w || !w.ex[i]) return; const rows = svRows(i), row = rows[at]; if (!row) return; const e = w.ex[i];
  const name = SVR.kindSay(row);
  if (row.logged) { const s0 = clone(e.sets[row.idx]), pend = SVR.pendOf(rows);
    svUp(o => { o.ex[i].sets.splice(row.idx, 1); o.ex[i].pend = pend; o.pendV = 2; });
    svUndoShow(`${name} retirée`, () => svUp(o => { const x = o.ex[i]; if (!x) return; x.sets.splice(Math.min(row.idx, x.sets.length), 0, s0); x.pend = pend; })); return; }
  const old = SVR.pendOf(rows), C = svChCur(); if (C && C.i === i) { if (C.idx === row.idx) S.chrono = null; else if (C.idx > row.idx) C.idx -= 1; }
  svPend(i, SVR.removePending(rows, at)); svUndoShow(`${name} retirée`, () => svPend(i, old));
}
function svAddRow(i) { const st = svSt(); const res = st.focus ? svClose() : null; const rows = res && res.i === i ? res.rows : svRows(i); svPend(i, SVR.addRow(rows)); }
// « Annuler » après le retrait d'un exercice : remis à sa place (caché → visible, ou réinséré tel quel) si la séance est la même
function svUnremoveEx(wid, i, x0, kind) {
  const w = liveWorkout(); if (!w || w._id !== wid) return;
  updW(o => { if (kind === "hide") { const x = o.ex[i]; if (x && x.id === x0.id) delete x.hidden; } else o.ex.splice(Math.min(i, o.ex.length), 0, x0); });
  if (typeof livePlacesChanged === "function") livePlacesChanged();
}
// « Annuler » quelques secondes après « Retirer » (iPhone : bandeau du bas)
function svUndoShow(text, run) { S.svUndo = { text, run, at: Date.now() }; render(); clearTimeout(window._svUndo); window._svUndo = setTimeout(() => { S.svUndo = null; const u = document.getElementById("svUndo"); if (u) u.remove(); }, 5000); }
const svUndoHTML = () => S.svUndo && Date.now() - S.svUndo.at < 5000 ? `<div id="svUndo" class="svundo${S.svUndo.more ? " wumsg" : ""}" role="status"><span>${esc(S.svUndo.text)}</span><button data-act="svUndo">Annuler</button>${S.svUndo.more ? `<button data-act="${S.svUndo.moreAct || "wuNever"}">${S.svUndo.more}</button>` : ""}</div>` : ""; // more : « Ne plus le montrer » (echauf.js)

// ---------- chrono d'une série en durée (lot 3 : dans la barre du bas, choix B de Vuthy, 17/12) ----------
// S.chrono garde la forme de l'ancien web (i, exId, wid, t0, goal) + idx (la ligne à faire suivie) et held (arrêté : secondes gardées)
function svChCur() { const c = S.chrono, w = liveWorkout(); if (!c || !w || c.wid !== w._id || c.idx == null) return null; const i = chronoIdx(w); if (i < 0) return null; c.i = i; c.run = !c.held; return c; }
function svChOf(w, i, rows) { const c = svChCur(); if (!c || c.i !== i) return null; const row = rows.findIndex(r => !r.logged && r.idx === c.idx); return row < 0 ? null : { row, on: !c.held, t0: c.t0, goal: c.goal, sec: c.held ? c.held.sec : 0 }; }
// lignes qui partent avec un ✓ (règle d'afterLog) : le chrono suit sa ligne
function svChAfterGone(i, rows, at) {
  const C = svChCur(); if (!C || C.i !== i) return; const row = rows[at], todo = rows.filter(r => !r.logged), pos = todo.indexOf(row);
  const gone = todo.map((r, k) => (k === pos || (row.kind !== "w" && r.kind === "w" && k < pos) ? k : -1)).filter(k => k >= 0);
  if (gone.includes(C.idx)) { S.chrono = null; return; } C.idx -= gone.filter(k => k < C.idx).length;
}
function svChGo(i, at) {
  const st = svSt(); if (st.focus) svCommit(); st.focus = null; st.pad = null; st.bubble = null;
  const C = svChCur(); if (C && C.run) svChStop(true); // un seul à la fois : le temps de l'autre reste dans sa ligne
  if (typeof restStop === "function") restStop(); // la série commence : le repos est fini, le chrono prend sa place en bas
  const w = liveWorkout(), rows = svRows(i), row = rows[at]; if (!w || !row || row.logged) return;
  const H = S.chrono && S.chrono.held && S.chrono.wid === w._id && S.chrono.exId === w.ex[i].id && S.chrono.idx === row.idx && S.chrono.held.sec === row.vals.sec ? S.chrono : null;
  if (H) { H.t0 = Date.now() - H.held.sec * 1000; H.buzzed = !!H.goal && H.held.sec >= H.goal; H.held = null; }
  else S.chrono = { i, exId: w.ex[i].id, wid: w._id, t0: Date.now(), goal: row.vals.sec || 0, buzzed: false, idx: row.idx };
  render(); svChTick();
}
// ■ : le temps s'écrit dans la ligne (en noir, pas validée) ; ▶ reprend de là
function svChStop(silent) {
  const C = svChCur(); if (!C || !C.run) return; const rows = svRows(C.i), at = rows.findIndex(r => !r.logged && r.idx === C.idx); if (at < 0) { S.chrono = null; render(); return; }
  const sec = Math.max(0, Math.round((Date.now() - C.t0) / 1000)); C.held = { sec }; svPend(C.i, SVR.typePending(rows, at, "sec", sec)); if (!silent) render();
}
// « Zéro » : rien n'est noté, la ligne retrouve son objectif
function svChReset() {
  const C = svChCur(); if (!C) return; const rows = svRows(C.i), at = rows.findIndex(r => !r.logged && r.idx === C.idx), goal = C.goal; S.chrono = null; if (at < 0) { render(); return; }
  let pend = SVR.typePending(rows, at, "sec", null); const back = svRowsOf(svEx(liveWorkout(), C.i), undefined, pend); if (goal && back[at] && back[at].vals.sec !== goal) pend = SVR.typePending(rows, at, "sec", goal);
  svPend(C.i, pend);
}
function svChFini() { const C = svChCur(); if (!C) return; const rows = svRows(C.i), at = rows.findIndex(r => !r.logged && r.idx === C.idx); if (at >= 0) svLog(C.i, at); }
function svChBarHTML() {
  const C = svChCur(); if (!C) return ""; const w = liveWorkout(), rows = svRows(C.i), at = rows.findIndex(r => !r.logged && r.idx === C.idx); if (at < 0) return "";
  const sec = C.held ? C.held.sec : Math.floor((Date.now() - C.t0) / 1000), hit = !!C.goal && sec >= C.goal, on = !C.held;
  const side = `${C.goal ? `/ ${svClock(C.goal * 1000)}` : ""}${on ? "" : `${C.goal ? " · " : ""}arrêté`}`, pct = C.goal ? Math.min(100, sec / C.goal * 100) : 0;
  return `<div class="restfill" style="width:${pct}%"></div><div class="restin svchin"><div class="grow"><span class="svchl">${esc(getEx(w.ex[C.i].id).name)} · série ${esc(rows[at].label)}</span><div class="svchrow"><b id="svChT">${svClock(sec * 1000)}</b>${side ? `<em>${side}</em>` : ""}</div></div>
    ${on ? `<button data-act="svChStopBar" aria-label="Arrêter le chrono, le temps reste dans la ligne">■</button>` : `<button data-act="svChResume" aria-label="Reprendre le chrono">▶</button><button data-act="svChReset" aria-label="Repartir de zéro">Zéro</button>`}
    <button class="main" data-act="svChFini" aria-label="Fini : noter ce temps et passer au repos">Fini</button></div>`;
}
function svChTick() {
  clearInterval(window._svch);
  const draw = () => { const C = svChCur(); let el = document.getElementById("chronoBar");
    if (!C) { if (el) el.remove(); clearInterval(window._svch); return; }
    if (!el) { el = document.createElement("div"); el.id = "chronoBar"; el.className = "restbar svchbar"; document.body.appendChild(el); }
    const sec = C.held ? C.held.sec : Math.floor((Date.now() - C.t0) / 1000), hit = !!C.goal && sec >= C.goal;
    el.classList.toggle("over", hit); const h = svChBarHTML(); if (el.dataset.h !== h.replace(/<b id="svChT">[^<]*<\/b>|width:[^%]*%/g, "")) { el.innerHTML = h; el.dataset.h = h.replace(/<b id="svChT">[^<]*<\/b>|width:[^%]*%/g, ""); }
    const t = document.getElementById("svChT"); if (t) t.textContent = svClock(sec * 1000); const f = el.querySelector(".restfill"); if (f && C.goal) f.style.width = Math.min(100, sec / C.goal * 100) + "%";
    document.querySelectorAll(".svchrlive").forEach(x => { const s = Math.floor((Date.now() - +x.dataset.t0) / 1000); x.textContent = svClock(s * 1000); x.classList.toggle("hit", +x.dataset.goal > 0 && s >= +x.dataset.goal); });
    if (!C.held && hit && !C.buzzed) { C.buzzed = true; if (typeof restBeep === "function") restBeep(); } };
  draw(); window._svch = setInterval(draw, 250);
}

// ---------- feuille « Type de série » (décision Séance 8 du 18/12 ; iPhone : app/type-serie.tsx) ----------
// chaque type écrit en entier avec une phrase ; les techniques avancées rangées en bas ; « Voir le record » et « Retirer la série »
function svTypeSheet() {
  const t = S.svType, w = svW(); if (!t || !w || !w.ex[t.i]) return ""; const rows = svRows(t.i), row = rows[t.row]; if (!row) return "";
  const rec = row.logged && !svEdit() ? svRecs(w, t.i, mtOf(w.ex[t.i].id))[row.idx] : null;
  const item = ([k, l, n, why]) => `<button class="svtype${row.kind === k ? " on" : ""}" data-act="svType" data-v="${k}" role="radio" aria-checked="${row.kind === k}"><span class="svnum k-${k}${SVR.TECH.some(x => x[0] === k) ? " kt" : ""}">${esc(l)}</span><span class="grow"><b>${esc(n)}</b><span class="xs mut">${esc(why)}</span></span>${row.kind === k ? `<span class="svtyok" aria-hidden="true">✓</span>` : ""}</button>`;
  return `<div data-u="muscu" class="svtypes"><h2 style="margin:0">Type de série</h2><p class="xs mut" style="margin:2px 0 10px">${esc(getEx(w.ex[t.i].id).name)} · ${esc(SVR.kindName(row))}</p>
    ${rec ? `<button class="svtyrec" data-act="svTypeRec">🏆 Voir le record <span class="xs mut">· ${esc(recordLabel(rec, w.ex[t.i].sets[row.idx]))}</span></button>` : ""}
    <div role="radiogroup" aria-label="Type de série">${SVR.TYPES.map(item).join("")}</div>
    <h3 class="svtyh">Techniques avancées</h3><div role="radiogroup" aria-label="Techniques avancées">${SVR.TECH.map(item).join("")}</div>
    <div class="wmenu" style="margin-top:12px"><button class="dangertxt" data-act="svTypeDel">Retirer la série</button></div><button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button></div>`;
}
// type choisi : la série déjà notée garde ses chiffres ; une ligne à faire en rest-pause / myo-reps ouvre ses reps (« 6+3+2 »)
function svSetType(k) {
  const t = S.svType; S.svType = null; closeSheet(); if (!t) return; const w = svW(); if (!w || !w.ex[t.i]) return;
  const rows = svRows(t.i), r = rows[t.row]; if (!r || r.kind === k) return;
  if (r.logged) { svUp(o => { const s = o.ex[t.i] && o.ex[t.i].sets[r.idx]; if (s) o.ex[t.i].sets[r.idx] = SVR.kindPatch(s, k); }); return; }
  svPend(t.i, SVR.setKindPending(rows, t.row, k));
  if (SVR.isMulti(k) && SVR.colsOf(mtOf(w.ex[t.i].id)).some(c => c.f === "r")) svOpenCell(t.i, t.row, "r");
}

// ---------- menus (iPhone : feuilles iOS) ----------
const svMenuSheet = (title, items, sub) => () => `<div data-u="muscu"><h2 style="margin:0 0 ${sub ? 2 : 10}px">${esc(title)}</h2>${sub ? `<p class="xs mut" style="margin:0 0 10px">${esc(sub)}</p>` : ""}<div class="wmenu">${items.join("")}</div><button class="ghost" style="width:100%;margin-top:6px" data-act="closeSheet">Annuler</button></div>`;
function svMenuOpen() {
  const w = liveWorkout(); if (!w) return; const it = [];
  if (typeof slMenuHTML === "function") it.push(slMenuHTML(w), wuMenuHTML(w)); // « Juste aujourd'hui » et l'échauffement (lot 5)
  it.push(`<button data-act="${w.paused ? "wResume" : "wPause"}">${w.paused ? "Reprendre la séance" : "Mettre en pause"}</button>`);
  it.push(`<button data-act="svDurFix">Corriger la durée</button>`, `<button data-act="svDate">Changer la date</button>`, `<button data-act="wNote">Note de séance</button>`);
  if (typeof workoutKcal === "function") it.push(`<button data-act="energyInfo">Calories de la séance <span class="xs mut">· ≈ ${r0(workoutKcal(w))} kcal</span></button>`); // web : la ligne « 🔥 Séance : ≈ … kcal » rangée ici (à valider)
  it.push(`<button data-act="wMoreGo2" data-v="today">Réglages de cette séance</button>`, `<button data-act="svGym">Salle 3D</button>`, `<button class="dangertxt" data-act="cancelW">Abandonner la séance</button>`);
  openSheet(svMenuSheet(`${seaVu(w.name)} · ${fmtDurMin(wDurMs(w))}`, it.filter(Boolean)));
}
function svExMenuOpen(i) {
  const w = liveWorkout(), e = w && w.ex[i]; if (!e) return; const x = getEx(e.id), mt = mtOf(e.id), bk = typeof barOf === "function" ? barOf(e.id) : null, note = e.note || lastNote(e.id, w._id);
  const it = [`<button data-act="editW">Réorganiser</button>`, `<button data-act="rpOpen" data-i="${i}">Remplacer…</button>`,
    typeof ssLinkLive === "function" ? (e.ss ? `<button data-act="ssUnlink" data-i="${i}">Retirer du superset</button>` : `<button data-act="ssAsk" data-i="${i}">Ajouter à un superset</button>`) : "",
    `<button data-act="svRestAsk" data-i="${i}">Repos de cet exercice</button>`, `<button data-act="svExNote" data-i="${i}">${note ? "Modifier la note" : "Ajouter une note"}</button>`,
    bk && mt === "wr" ? `<button data-act="svBarAsk" data-i="${i}">Poids de la ${BAR_LABEL[bk]}${barKg(bk) ? ` : ${svWTxt(barKg(bk))}` : ""}</button>` : "",
    (e.sets || []).some(s => !s.wu) ? `<button data-act="exDone" data-i="${i}">Exercice fini</button>` : "",
    `<hr class="svhr"><button data-act="hideAsk" data-i="${i}">Ne plus me le proposer</button>`, `<button class="dangertxt" data-act="svRmEx" data-i="${i}">Retirer de la séance</button>`];
  openSheet(svMenuSheet(x.name, it.filter(Boolean)));
}
const SV_REST = [60, 90, 105, 120, 150, 180, 240];
function svRestStart(sec) { REST.exId = "minuteur"; REST.total = sec; REST.end = Date.now() + sec * 1000; REST.done = false; restTick(); clearInterval(REST.iv); REST.iv = setInterval(restTick, 250); }

Object.assign(ACT, {
  // avant la séance
  svPreview: el => { S.svPrev = el.dataset.v; openSheet(svPreviewSheet); },
  svPrevGo: el => { closeSheet(); ACT.startW({ dataset: { v: el.dataset.v } }); },
  svLieuAsk: () => openSheet(svLieuSheet),
  svLieuSet: el => { S.svLieu = { day: todayKey(), lieu: el.dataset.v }; closeSheet(); render(); },
  svGym: () => { closeSheet(); S.wMode = "3d"; render(); },
  // pendant
  svMenu: () => svMenuOpen(),
  wMoreGo2: el => { S.wMoreV = el.dataset.v; openSheet(moreSheet); },
  svDurFix: () => { S.durFix = true; openSheet(durSheet); },
  svDate: () => { const w = liveWorkout(); if (!w) return; openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 4px">Changer la date</h2><p class="xs mut" style="margin:0 0 10px">Aujourd'hui ou avant ; l'heure et la durée ne changent pas.</p>
    <input type="date" id="svDay" value="${dateKey(new Date(liveWorkout().start))}" max="${todayKey()}" style="width:auto;padding:8px 10px"><div class="row" style="gap:8px;margin-top:12px"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="svDateOk">Enregistrer</button></div></div>`); },
  svDateOk: () => { const v = ($("#svDay") || {}).value; if (v && v <= todayKey() && typeof sxMoveDay === "function") updW(o => { sxMoveDay(o, v, Date.now()); }); closeSheet(); render(); },
  svTimer: () => openSheet(svMenuSheet("Minuteur de repos", [...[60, 90, 120, 180].map(x => `<button data-act="svTimerGo" data-v="${x}">${x % 60 ? `${Math.floor(x / 60)} min ${x % 60}` : `${x / 60} min`}</button>`), `<button class="dangertxt" data-act="svTimerStop">Arrêter le minuteur</button>`])),
  svTimerGo: el => { closeSheet(); svRestStart(+el.dataset.v); },
  svTimerStop: () => { closeSheet(); restStop(); },
  svFinish: () => { const st = svSt(); if (st.focus) svClose(); if (svChCur() && svChCur().run) svChStop(true); ACT.finishAsk(); },
  svWarm: () => updW(o => { o.warmDone = !o.warmDone; }),
  svWarmMore: () => { const st = svSt(); st.warmOpen = !st.warmOpen; render(); },
  svCell: el => svOpenCell(+el.dataset.i, +el.dataset.r, el.dataset.f),
  // toucher le numéro d'une série : la feuille « Type de série » (décision Séance 8 du 18/12), avec « Voir le record » si la ligne en a un
  svNum: el => { const i = +el.dataset.i, k = +el.dataset.r, rows = svRows(i); if (!rows[k]) return; const st = svSt(); if (st.focus) svClose(); st.bubble = null;
    S.svType = { i, row: k }; openSheet(svTypeSheet); },
  svType: el => svSetType(el.dataset.v),
  svTypeRec: () => { const t = S.svType; S.svType = null; closeSheet(); if (t) { svSt().bubble = { i: t.i, row: t.row }; render(); } },
  svTypeDel: () => { const t = S.svType; S.svType = null; closeSheet(); if (t) svRemove(t.i, t.row); },
  svBubble: () => { svSt().bubble = null; render(); },
  svOk: el => svLog(+el.dataset.i, +el.dataset.r),
  svDel: el => svRemove(+el.dataset.i, +el.dataset.r),
  // superset tour par tour (lot 1, 28/12)
  ssFold: el => { const st = svSt(); st.ssOpen = st.ssOpen || {}; st.ssOpen[el.dataset.v] = !st.ssOpen[el.dataset.v]; if (st.focus) svClose(); render(); },
  ssMenu: el => { S.ssFrom = +el.dataset.i; openSheet(ssMenuSheet); },
  ssTour: el => { S.ssTour = { g: +el.dataset.g, t: +el.dataset.t }; openSheet(ssTourSheet); },
  ssAddTour: el => { const w = liveWorkout(), i = +el.dataset.i; if (!w || !w.ex[i]) return; sxGroup(w.ex, i).filter(k => !w.ex[k].done).forEach(k => svAddRow(k)); },
  ssUndo: el => { const w = liveWorkout(), i = +el.dataset.i; if (!w || !w.ex[i]) return; const G = w.ex[i].ss; updW(o => { o.ex.forEach(x => { if (x.ss === G) delete x.ss; }); }); closeSheet(); toast("Superset défait"); },
  ssTourDel: () => { const w = liveWorkout(), T = S.ssTour; closeSheet(); if (!w || !T || !w.ex[T.g]) return; const st = svSt(); if (st.focus) svCommit(); st.focus = null; st.pad = null;
    const L = sxGroup(w.ex, T.g).map(i => { const rows = svRows(i); return { i, k: svWorkRow(rows, T.t), rows, sets: clone(w.ex[i].sets || []), pend: SVR.pendOf(rows) }; }).filter(x => x.k != null); if (!L.length) return;
    updW(o => { L.forEach(x => { const e = o.ex[x.i], row = x.rows[x.k]; if (row.logged) { e.sets.splice(row.idx, 1); e.pend = x.pend; } else e.pend = SVR.removePending(x.rows, x.k); }); o.pendV = 2; });
    svUndoShow(`Tour ${T.t + 1} retiré`, () => updW(o => { L.forEach(x => { if (o.ex[x.i]) { o.ex[x.i].sets = x.sets; o.ex[x.i].pend = x.pend; } }); o.pendV = 2; })); },
  svAddRow: el => svAddRow(+el.dataset.i),
  svBigFix: () => { const b = S.svBig; S.svBig = null; if (S.mf) S.mf.then = null; closeSheet(); if (b) svOpenCell(b.i, b.at, b.a.f); },
  svBigOk: () => { const b = S.svBig; S.svBig = null; closeSheet(); if (b && svEdit()) { mfBigOk(b); return; } if (b) { S.svBigOk = { i: b.i, at: b.at }; svLog(b.i, b.at, b.pad); } },
  svUndo: () => { const u = S.svUndo; S.svUndo = null; if (u) u.run(); render(); koRevient(); },
  svKey: el => { svGoAt = -1e9; const st = svSt(); if (!st.focus || !st.pad) return; st.pad = SVR.padKey(st.pad, el.dataset.v, svPf(st.focus.i, st.focus.row, st.focus.field)); render(); },
  svStep: el => { const st = svSt(), f = st.focus; if (!f) return; const w = svW(), X = svEx(w, f.i), rows = svRowsOf(X), r = rows[f.row], c = svCol(f.i, f.field), pf = svPfOf(r, c);
    if (pf === "rp") { const p = SVR.parseReps(st.pad && !st.pad.fresh ? st.pad.text : SVR.cellShow(r, "r")), L = p ? (p.rp || [p.r]) : [0]; // − / + : la dernière mini-série
      L[L.length - 1] = Math.max(0, L[L.length - 1] + +el.dataset.v); st.pad = { text: L.join("+"), fresh: false }; render(); return; }
    const lb = pf === "w" && svLb(), cur = st.pad && !st.pad.fresh ? SVR.cellVal(pf, st.pad.text) : lb ? uWShow(r.vals[f.field]) : r.vals[f.field]; st.pad = { text: SVR.cellTxt(pf, SVR.stepBy(cur ?? 0, lb ? UNI.STEP : SVR.padStep(pf, X.step), +el.dataset.v)), fresh: false, man: pf === "min" }; render(); },
  svKind: el => { const st = svSt(), f = st.focus; if (!f) return; const res = svCommit(), rows = res ? res.rows : svRows(f.i), r = rows[f.row], k = el.dataset.v; if (!r) return;
    if (r.logged) { svUp(o => { const s = o.ex[f.i].sets[r.idx]; if (s) o.ex[f.i].sets[r.idx] = SVR.kindPatch(s, k); }); return; }
    svPend(f.i, SVR.setKindPending(rows, f.row, k)); },
  svRir: el => { const st = svSt(), f = st.focus; if (!f) return; const res = svCommit(), rows = res ? res.rows : svRows(f.i), r = rows[f.row]; if (!r) return; const v = r.rir === +el.dataset.v ? null : +el.dataset.v;
    if (r.logged) { svUp(o => { const s = o.ex[f.i].sets[r.idx]; if (s) s.rir = v; }); return; } svPend(f.i, SVR.typePending(rows, f.row, "rir", v)); },
  svNext: () => { const st = svSt(), f = st.focus; if (!f) return; const fields = SVR.colsOf(mtOf(svW().ex[f.i].id)).map(c => c.f), r0 = svRows(f.i)[f.row], go = SVR.padAct(fields, f.field, !!(r0 && r0.logged), svEdit());
    if (go !== "next" && performance.now() - svGoAt < SV_GO_MS) return; // deux touchers rapides : ni série notée sans le vouloir, ni ligne sautée
    if (go === "ok") { svLog(f.i, f.row, true); return; }
    const res = svCommit(), rows = res ? res.rows : svRows(f.i); svGoAt = performance.now();
    if (go === "down") { const nx = svDown(f.i, f.row); if (!nx) { st.focus = null; st.pad = null; render(); return; } svOpenCell(nx.i, nx.row, SVR.colsOf(mtOf(svW().ex[nx.i].id))[0].f); return; }
    const todo = rows.map((r, k) => (!r.logged || k === f.row || svEdit() ? k : -1)).filter(k => k >= 0), nx = SVR.nextCell(fields, todo, { row: f.row, field: f.field });
    if (!nx) { st.focus = null; st.pad = null; render(); return; } svOpenCell(f.i, nx.row, nx.field); },
  svPadClose: () => svClose(),
  svExMenu: el => svExMenuOpen(+el.dataset.i),
  svRestAsk: el => { const i = +el.dataset.i, e = liveWorkout().ex[i], cur = restDefault(e.id);
    openSheet(svMenuSheet(`Repos après ${getEx(e.id).name}`, SV_REST.map(v => `<button data-act="svRestSet" data-i="${i}" data-v="${v}">${v === cur ? "✓ " : ""}${svRestTxt(v)}</button>`), "Pour cet exercice, à chaque séance")); },
  svRestSet: el => { const e = liveWorkout().ex[+el.dataset.i]; const v = setRest(e.id, +el.dataset.v); closeSheet(); toast(`Repos : ${svRestTxt(v)} pour cet exercice`); render(); },
  svExNote: el => { const i = +el.dataset.i, w = svW(), e = w.ex[i], ed = svEdit();
    openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 4px">Note de l'exercice</h2><p class="xs mut" style="margin:0 0 10px">Elle revient à la prochaine séance (ex. siège cran 4, prise neutre)</p><input id="svExNoteIn" maxlength="80" aria-label="Note de l'exercice" value="${esc(e.note || (ed ? "" : lastNote(e.id, w._id)) || "")}">
      <div class="row" style="gap:8px;margin-top:12px"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="svExNoteOk" data-i="${i}">Enregistrer</button></div></div>`); },
  svExNoteOk: el => { const i = +el.dataset.i, v = (($("#svExNoteIn") || {}).value || "").trim(); svUp(o => { if (!o.ex[i]) return; if (v) o.ex[i].note = v; else delete o.ex[i].note; }); closeSheet(); },
  svBarAsk: el => { const e = liveWorkout().ex[+el.dataset.i], bk = barOf(e.id), kg = barKg(bk);
    openSheet(() => `<div data-u="muscu"><h2 style="margin:0 0 4px">Poids de la ${BAR_LABEL[bk]}</h2><p class="xs mut" style="margin:0 0 10px">En ${svLb() ? "livres" : "kilos"}, barre seule. 0 si tu ne sais pas : on compte alors juste les disques.</p><input id="svBarIn" inputmode="decimal" value="${kg != null ? (svLb() ? uWNum(kg) : kgFr(kg)) : ""}">
      <div class="row" style="gap:8px;margin-top:12px"><button class="sec grow" data-act="closeSheet">Annuler</button><button class="grow" data-act="svBarOk" data-v="${bk}">Enregistrer</button></div></div>`); },
  svBarOk: el => { const x = parseFloat((($("#svBarIn") || {}).value || "").replace(",", ".")), kg = svLb() ? uWIn(x) : x; if (kg >= 0 && kg <= 60) setBarKg(el.dataset.v, kg); closeSheet(); },
  svRmEx: el => { const i = +el.dataset.i, e = liveWorkout().ex[i], n = (e.sets || []).length;
    openSheet(svMenuSheet(`Retirer ${pdName(e.id)} ?`, [`<button class="dangertxt" data-act="svRmExOk" data-i="${i}">Retirer</button>`], n ? "Ses séries déjà notées sont gardées dans la séance." : "")); },
  svRmExOk: el => { const i = +el.dataset.i, w0 = liveWorkout(), x0 = clone(w0.ex[i]), name = getEx(x0.id).name, r = removeExLive(i); closeSheet();
    if (!r) { toast("Exercice terminé : il reste dans la séance"); return; }
    svUndoShow(r.kind === "hide" ? `${name} retiré · séries gardées` : `${name} retiré`, () => svUnremoveEx(w0._id, i, x0, r.kind)); }, // « Annuler » 5 s (décision 7, 18/12)
  svMissDo: () => { closeSheet(); const el = document.querySelector(`.svrw[data-i="${S.svMiss}"]`); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); },
  svMissRm: () => { const k = S.svMiss, n = SVR.missing(svRows(k)), x = liveWorkout().ex[k], old = x && x.pend ? clone(x.pend) : null, sk = x && x.skip; closeSheet(); updW(o => { if (!o.ex[k]) return; o.ex[k].pend = []; o.pendV = 2; o.ex[k].skip = (o.ex[k].skip || 0) + n; });
    if (n) svUndoShow(`${n} série${n > 1 ? "s" : ""} retirée${n > 1 ? "s" : ""}`, () => updW(o => { const e = o.ex[k]; if (!e) return; if (old) e.pend = old; else delete e.pend; if (sk) e.skip = sk; else delete e.skip; })); },
  // chrono
  svChGo: el => svChGo(+el.dataset.i, +el.dataset.r),
  svChStop: () => svChStop(),
  svChStopBar: () => svChStop(),
  svChResume: svL(() => { const C = svChCur(); if (!C) return; const rows = svRows(C.i), at = rows.findIndex(r => !r.logged && r.idx === C.idx); if (at >= 0) svChGo(C.i, at); }),
  svChReset: () => svChReset(),
  svChFini: () => svChFini(),
});

// ✓ et chrono : toujours la séance en cours, même si une vieille séance est ouverte avec « Modifier » (modifseance.js)
svLog = svL(svLog); svAskMissing = svL(svAskMissing); svChCur = svL(svChCur); svChGo = svL(svChGo); svChStop = svL(svChStop); svChReset = svL(svChReset); svChFini = svL(svChFini); svChBarHTML = svL(svChBarHTML);

// l'onglet Séance : l'écran de l'app iPhone ; la Salle 3D garde son ancien écran (avec « Liste » pour revenir)
(function () {
  const vw0 = viewWorkout;
  viewWorkout = function () { if (S.wMode === "3d") return vw0.apply(this, arguments); const w = liveWorkout(); return w ? svLiveHTML(w) : svChooseHTML(); };
  // look de la séance (lot 1, 28/12) : les couleurs --sk-… et les reliefs (seancelook.css) ne s'appliquent que sur l'onglet Séance
  const rd0 = render; render = function () { const r = rd0.apply(this, arguments); document.body.classList.toggle("svlook", S.tab === "workout" && S.wMode !== "3d"); return r; };
  // barre de repos en grand : « Ensuite : … » = l'exercice de la prochaine ligne à faire (lu une fois, juste après l'enregistrement de la série)
  const rs0 = restStart; restStart = function () { const r = rs0.apply(this, arguments); REST.nx = ""; setTimeout(() => { const w = liveWorkout(); S._svC = null; const c = w && svCur(w); REST.nx = c ? svShort(w, c.i) : ""; if (REST.end) restTick(); }, 80); return r; };
  // commencer avec le lieu choisi avant (pour la prochaine séance du jour seulement)
  const sw0 = ACT.startW; ACT.startW = function (el) { const had = !!liveWorkout(), r = sw0.apply(this, arguments);
    if (!had && liveWorkout() && S.svLieu && S.svLieu.day === todayKey() && typeof lieuJourSet === "function") lieuJourSet(S.svLieu.lieu); if (!had) S.svLieu = null; svSt().focus = null; return r; };
  // durée de l'en-tête et du bandeau : chaque seconde, sans tout redessiner
  setInterval(() => { const w = liveWorkout(), c = document.getElementById("svClock"), d = document.getElementById("svDur"); if (!w || !c) return; c.textContent = w.paused ? "❙❙ en pause" : svClock(wDurMs(w)); c.classList.toggle("paused", !!w.paused); if (d) d.textContent = svDurTxt(wDurMs(w)); }, 1000);
  // le chrono (barre du bas) se redessine après chaque rendu de la page
  const r0_ = render; render = function () { const out = r0_.apply(this, arguments); if (svChCur()) svChTick(); else { const el = document.getElementById("chronoBar"); if (el) el.remove(); } return out; };
  // clavier de l'ordinateur sur le pavé : chiffres, virgule, effacer, Entrée (case suivante), Échap (fermer)
  document.addEventListener("keydown", ev => { const st = svEdit() ? S.mf.sv : S.sv; if (!st || !st.focus || (S.tab !== "workout" && !svEdit()) || (st.focus.field === "rir" && ev.key !== "Escape") || isEditing() || S.sheet) return; const k = ev.key;
    if (/^[0-9]$/.test(k) || k === "," || k === "." || k === ":" || k === "+") { ACT.svKey({ dataset: { v: /[.:]/.test(k) ? "," : k } }); ev.preventDefault(); }
    else if (k === "Backspace") { ACT.svKey({ dataset: { v: "⌫" } }); ev.preventDefault(); }
    else if (k === "Enter" || k === "Tab") { if (!ev.repeat) ACT.svNext(); ev.preventDefault(); } else if (k === "Escape") { svClose(); ev.preventDefault(); } });
  // glisser une ligne vers la gauche → « Retirer » (iPhone : ReanimatedSwipeable)
  let drag = null;
  document.addEventListener("pointerdown", ev => { const rw = ev.target.closest && ev.target.closest(".svrw"); if (!rw || ev.target.closest(".svdel")) { if (!ev.target.closest || !ev.target.closest(".svdel")) document.querySelectorAll(".svrw.open").forEach(x => x.classList.remove("open")); return; }
    drag = { rw, x: ev.clientX, y: ev.clientY, dx: 0, on: false }; });
  document.addEventListener("pointermove", ev => { if (!drag) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.on) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) { drag.on = true; drag.rw.classList.add("drag"); } else if (Math.abs(dy) > 12) { drag = null; return; } else return; }
    drag.dx = Math.min(0, Math.max(-110, dx + (drag.rw.classList.contains("open") ? -96 : 0))); drag.rw.querySelector(".svrow").style.transform = `translateX(${drag.dx}px)`; });
  document.addEventListener("pointerup", () => { if (!drag) return; const d = drag; drag = null; if (!d.on) return; const row = d.rw.querySelector(".svrow"); row.style.transform = ""; d.rw.classList.remove("drag");
    d.rw.classList.toggle("open", d.dx < -48); S._svNoClick = Date.now(); });
  document.addEventListener("click", ev => { if (S._svNoClick && Date.now() - S._svNoClick < 300 && ev.target.closest && ev.target.closest(".svrow")) { ev.stopPropagation(); ev.preventDefault(); } }, true);
})();
