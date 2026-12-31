// ===================== AMIS : « On a mangé pareil » (rangement du 31/12, lot D ; maquettes 13 à 15 du 3e tour) =====================
// Trois moments :
//   13. juste après avoir noté un plat (2 h au plus) : une carte sous le plat, « Quelqu'un a mangé pareil ? », des amis à toucher, « Envoyer à … » ;
//   14. « À table ! » : qui mange avec toi et la quantité de chacun, puis « Noter pour nous … » ;
//   15. plus tard, en touchant le plat dans le journal : la ligne « Quelqu'un a mangé pareil ».
// L'ami reçoit une invitation : « Ajouter à mon journal » (sur SON téléphone) ou « Non merci ». Celui qui envoie n'apprend pas un refus.
// Rien ne part sans Amis allumé ; hors ligne, l'envoi attend dans la file (frQueue). Serveur : migrations/2026-12-31-amis-repas.sql.
const MP_LS = "muscu_mp", MP_CARD_H = 2;
const MP = { inbox: [], t: 0, busy: false };
const mpMine = () => { const all = frLS.get(MP_LS, {}) || {}; return all[frMeId()] || { sent: {}, hide: {} }; };
function mpSave(m) { const all = frLS.get(MP_LS, {}) || {}; all[frMeId()] = m; frLS.set(MP_LS, all); }
const mpOk = () => frOn() && !!FR.me && frFriends().length > 0;
const mpWho = ids => { const n = ids.map(u => frName(FR.people[u])); return n.length <= 2 ? n.join(" et ") : `${n.length} amis`; };
// l'entrée de journal qu'on vient de noter (aujourd'hui, moins de 2 h, pas une huile de cuisson), une seule à la fois
function mpRecent(k) {
  if (k !== todayKey() || !mpOk()) return null; const m = mpMine();
  const e = (day(k).entries || []).filter(x => x.t && x.src !== "huile" && !x.oilOf).sort((a, b) => b.t - a.t)[0]; // seulement le dernier plat noté
  return e && Date.now() - e.t < MP_CARD_H * 36e5 && !m.sent[e.id] && !m.hide[e.id] ? e : null;
}
const mpAvs = (sel, act, id) => frFriends().slice(0, 4).map(p => `<button class="mpav${sel.includes(p.user_id) ? " on" : ""}" data-act="${act}" data-v="${p.user_id}" data-e="${esc(id)}" aria-pressed="${sel.includes(p.user_id)}">
    ${cmAv(p, "mpbig")}<span class="sm b">${esc(frName(p))}</span></button>`).join("") + (frFriends().length > 4 ? `<button class="mpav mpmore" data-act="mpTable" data-v="${esc(id)}" aria-label="Tous mes amis">${"…"}<span class="sm b">Autres</span></button>` : "");
// 13 : la carte sous le plat
function mpCardH(e) {
  const sel = S.mpSel && S.mpSel.e === e.id ? S.mpSel.u : [];
  return `<div class="card mpcard"><div class="row between"><h3 style="margin:0">Quelqu'un a mangé pareil ?</h3><button class="ghost mpx" data-act="mpHide" data-v="${esc(e.id)}" aria-label="Fermer">✕</button></div>
    <div class="mpavs">${mpAvs(sel, "mpPick", e.id)}</div>
    ${sel.length ? `<button style="width:100%" data-act="mpSendCard" data-v="${esc(e.id)}">Envoyer à ${esc(mpWho(sel))}</button>
      <button class="ghost small mpq" data-act="mpTable" data-v="${esc(e.id)}">Pas la même quantité ?</button>` : ""}</div>`;
}
function mpSend(e, to) { // to : [[ami, grammes], …]
  if (!e || !to.length) return; const m = mpMine(), id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : null; if (!id) { toast("Ce téléphone ne peut pas envoyer"); return; }
  const P = e.per100 || {}, dish = { name: String(e.name || "").slice(0, 80), per100: { kcal: +P.kcal || 0, p: +P.p || 0, c: +P.c || 0, f: +P.f || 0 } };
  const mi = MEALS.indexOf(e.meal);
  frQueue("fr_meal_send", { p_id: id, p_day: S.day, p_meal: mi < 0 ? 4 : mi, p_dish: dish, p_to: to.map(([u, g]) => ({ u, g: Math.round(g) })) }, "meal:" + id);
  m.sent[e.id] = 1; mpSave(m); S.mpSel = null;
  toast(`${navigator.onLine ? "Envoyé" : "Envoi dès qu'il y a internet"} : ${to.length > 1 ? "ils n'ont" : `${frName(FR.people[to[0][0]])} n'a`} plus qu'à dire oui`);
}
// 14 : « À table ! »
function mpTableSheet() {
  const T = S.mpT, e = (day(S.day).entries || []).find(x => x.id === T.e); if (!e) return "";
  const kimg = typeof KETTLE !== "undefined" && KETTLE.content ? `<img class="mpket" src="${KETTLE.content.src}" alt="" width="84" height="104">` : "";
  const all = frFriends(), rows = T.u.map(u => `<div class="entry"><span class="grow sm">${esc(frName(FR.people[u]))}</span><input type="number" inputmode="numeric" min="1" max="3000" value="${esc(T.g[u] || r0(e.g))}" data-mpg="${u}" style="width:86px" aria-label="Grammes pour ${esc(frName(FR.people[u]))}"><span class="xs mut">g</span></div>`).join("");
  return `<div class="row between"><span></span><button class="sec small" data-act="closeSheet">Fermer</button></div>
    <div class="mptop">${kimg}<h2>À table !</h2><p class="sm mut">${esc(e.name)}</p></div>
    <div class="card"><h3 style="margin:0 0 6px;text-align:center">Qui mange avec toi ?</h3><div class="mpavs mpwrap">${all.map(p => `<button class="mpav${T.u.includes(p.user_id) ? " on" : ""}" data-act="mpTPick" data-v="${p.user_id}" aria-pressed="${T.u.includes(p.user_id)}">${cmAv(p, "mpbig")}<span class="sm b">${esc(frName(p))}</span></button>`).join("")}</div></div>
    ${T.u.length ? `<div class="card"><div class="entry"><span class="grow sm b">Toi</span><input type="number" inputmode="numeric" min="1" max="3000" value="${esc(T.me || r0(e.g))}" id="mpMe" style="width:86px" aria-label="Tes grammes"><span class="xs mut">g</span></div>${rows}</div>
      <button style="width:100%" data-act="mpTableGo">Noter pour nous ${["", "", "deux", "trois", "quatre", "cinq", "six"][T.u.length + 1]}</button>
      <p class="xs mut" style="text-align:center">${esc(mpWho(T.u))} ${T.u.length > 1 ? "n'auront" : "n'aura"} plus qu'à dire oui.</p>` : `<p class="xs mut" style="text-align:center">Touche les amis qui ont mangé avec toi (5 au plus).</p>`}`;
}
function mpTableRead() { const T = S.mpT; if (!T) return; const me = $("#mpMe"); if (me) T.me = +me.value || T.me; document.querySelectorAll("[data-mpg]").forEach(i => { T.g[i.dataset.mpg] = +i.value || T.g[i.dataset.mpg]; }); }
// l'invitation reçue
async function mpLoad(force) {
  if (!mpOk() || MP.busy || (!force && Date.now() - MP.t < 6e4) || !navigator.onLine) return; MP.busy = true;
  try { MP.inbox = (await frCall("fr_meal_inbox")) || []; MP.t = Date.now(); } catch (e) {} MP.busy = false;
  if (S.tab === "today" || S.sheet === mpInboxSheet) { render(); if (S.sheet) renderSheet(); }
}
const mpDayTxt = k => k === todayKey() ? "aujourd'hui" : k === addDays(todayKey(), -1) ? "hier" : k;
function mpInboxSheet() {
  const L = MP.inbox || [];
  return `<div class="row between"><h2>On a mangé pareil</h2><button class="sec small" data-act="closeSheet">Fermer</button></div>
    ${L.map(x => `<div class="card mpinv"><p class="sm"><b>${esc(frName(FR.people[x.from]))}</b> a noté un repas avec toi</p>
      <p class="b" style="margin:4px 0">${esc(x.dish.name)}</p><p class="xs mut">${esc(MEALS[x.meal] || "Sans repas")}, ${esc(mpDayTxt(x.day))} · ${r0(x.g)} g · ${r0(x.dish.per100.kcal * x.g / 100)} kcal</p>
      <div class="row" style="margin-top:8px"><button class="sec grow" data-act="mpNo" data-v="${x.id}">Non merci</button><button class="grow" data-act="mpYes" data-v="${x.id}">Ajouter à mon journal</button></div></div>`).join("")
      || `<p class="sm mut">Rien en attente.</p>`}
    <p class="xs mut">Rien n'est ajouté sans ton oui. Celui qui t'a invité ne voit pas ta réponse.</p>`;
}
function mpInvCardH(k) {
  if (k !== todayKey() || !mpOk()) return ""; setTimeout(() => mpLoad(), 0);
  const L = MP.inbox || []; if (!L.length) return "";
  return `<button class="card mpinvc fr-rowbtn" data-act="mpInbox">🍽️ <span class="grow sm"><b>${esc(frName(FR.people[L[0].from]))}</b>${L.length > 1 ? ` et ${L.length - 1} autre${L.length > 2 ? "s" : ""}` : ""} ${L.length > 1 ? "ont" : "a"} noté un repas avec toi</span><span class="mut">›</span></button>`;
}
Object.assign(ACT, {
  mpHide: el => { const m = mpMine(); m.hide[el.dataset.v] = 1; mpSave(m); S.mpSel = null; render(); },
  mpPick: el => { const e = el.dataset.e, u = el.dataset.v; if (!S.mpSel || S.mpSel.e !== e) S.mpSel = { e, u: [] };
    const L = S.mpSel.u, i = L.indexOf(u); if (i >= 0) L.splice(i, 1); else if (L.length < 5) L.push(u); render(); },
  mpSendCard: el => { const e = (day(S.day).entries || []).find(x => x.id === el.dataset.v); if (!e || !S.mpSel) return; mpSend(e, S.mpSel.u.map(u => [u, e.g])); render(); },
  mpTable: el => { const id = el.dataset.v, sel = S.mpSel && S.mpSel.e === id ? S.mpSel.u.slice() : []; S.mpT = { e: id, u: sel, g: {}, me: 0 }; openSheet(mpTableSheet); },
  mpTPick: el => { mpTableRead(); const L = S.mpT.u, u = el.dataset.v, i = L.indexOf(u); if (i >= 0) L.splice(i, 1); else if (L.length < 5) L.push(u); else toast("5 amis au plus"); renderSheet(); },
  mpTableGo: () => { mpTableRead(); const T = S.mpT, e = (day(S.day).entries || []).find(x => x.id === T.e); if (!e || !T.u.length) return;
    const bad = [T.me || e.g, ...T.u.map(u => T.g[u] || e.g)].some(g => !(g >= 1 && g <= 3000)); if (bad) { toast("Une quantité entre 1 et 3000 g"); return; }
    if (T.me && Math.round(T.me) !== Math.round(e.g)) updDay(d => { const x = d.entries.find(y => y.id === e.id); if (x) { const ne = makeEntry(x, Math.round(T.me), x.meal); Object.assign(ne, { id: x.id, src: x.src, brand: x.brand, t: x.t }); Object.assign(x, ne); } }); // comme « Enregistrer » d'un plat
    mpSend(e, T.u.map(u => [u, T.g[u] || e.g])); closeSheet(); render(); },
  mpOpen: el => { closeSheet(); S.mpT = { e: el.dataset.v, u: [], g: {}, me: 0 }; openSheet(mpTableSheet); },
  mpInbox: () => { openSheet(mpInboxSheet); mpLoad(true); },
  mpYes: el => { const x = (MP.inbox || []).find(y => y.id === el.dataset.v); if (!x) return;
    const per100 = Object.assign({ fib: 0, sugar: 0, satfat: 0, salt: 0 }, x.dish.per100), e = makeEntry({ name: x.dish.name, per100, src: "ami" }, x.g, MEALS[x.meal] || "");
    const d = clone(day(x.day)); d.entries = d.entries || []; d.acts = d.acts || []; d.entries.push(e); saveDay(x.day, d);
    const m = mpMine(); m.hide[e.id] = 1; mpSave(m); // pas de « Quelqu'un a mangé pareil ? » sous un plat reçu
    frQueue("fr_meal_answer", { p_id: x.id, p_from: x.from, p_yes: true }, "mealok:" + x.id);
    MP.inbox = MP.inbox.filter(y => y !== x); toast(`Ajouté à ton journal (${mpDayTxt(x.day)})`); render(); renderSheet(); },
  mpNo: el => { const x = (MP.inbox || []).find(y => y.id === el.dataset.v); if (!x) return;
    frQueue("fr_meal_answer", { p_id: x.id, p_from: x.from, p_yes: false }, "mealok:" + x.id); MP.inbox = MP.inbox.filter(y => y !== x); render(); renderSheet(); },
});
(function mpHooks() {
  if (typeof nutEntryRow === "function") { const f = nutEntryRow; nutEntryRow = e => { const h = f(e); try { const r = mpRecent(S.day); return r && r.id === e.id ? h + mpCardH(e) : h; } catch (x) { return h; } }; }
  if (typeof editEntrySheet === "function") { const f = editEntrySheet; editEntrySheet = id => { const inner = f(id); return typeof inner === "function" ? () => { const h = inner(); return h && mpOk() ? h + `<button class="sec mprow" style="width:100%" data-act="mpOpen" data-v="${esc(id)}">🍽️ Quelqu'un a mangé pareil <span class="mut">›</span></button>` : h; } : inner; }; }
  if (typeof weekStripHTML === "function") { const f = weekStripHTML; weekStripHTML = k => { const h = f(k); try { return mpInvCardH(k) + h; } catch (x) { return h; } }; }
  if (typeof frForget === "function") { const f = frForget; frForget = async function (w) { const me = frMeId(), all = frLS.get(MP_LS, null); if (all && all[me]) { delete all[me]; frLS.set(MP_LS, all); } MP.inbox = []; return f.apply(this, arguments); }; }
})();
(function mpCss() {
  if (document.getElementById("mpcss")) return; const st = document.createElement("style"); st.id = "mpcss";
  st.textContent = `.mpcard{margin:8px 0 10px}.mpavs{display:flex;justify-content:center;gap:14px;margin:12px 0}.mpwrap{flex-wrap:wrap}
.mpav{display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;padding:0;min-width:64px;color:inherit;position:relative;cursor:pointer}
.mpav .cmav.mpbig{width:56px;height:56px;font-size:22px}.mpav.on .cmav.mpbig{box-shadow:0 0 0 3px var(--acc)}
.mpav.on::after{content:"✓";position:absolute;top:-4px;right:2px;width:22px;height:22px;border-radius:50%;background:var(--acc);color:#fff;font:700 13px/22px system-ui;text-align:center}
.mpmore{font-size:26px;line-height:56px}.mpq{width:100%;margin-top:4px}.mpx{min-width:44px;min-height:44px}.mptop{text-align:center}.mpket{display:block;margin:0 auto 4px}
.mptop h2{margin:2px 0}.mpinvc{display:flex;align-items:center;gap:10px;width:100%;text-align:left;margin:0 0 10px}.mprow{margin-top:8px;display:flex;justify-content:space-between}`;
  document.head.appendChild(st);
})();
