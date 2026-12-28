// ===================== LANGUE (17/12, choix de Vuthy) =====================
// Écran « Choisis ta langue » au premier lancement (langue du téléphone en tête, « Détectée »),
// puis Profil › « Langue · Language ». Gardé sur l'appareil (comme le thème), rien dans le compte.
function langLabel(code) { const l = langInfo(code); return `${l.name} (${l.region})`; }
function langRowsHTML(act, sel) {
  const det = langDetected();
  const list = [det, ...LANGS_READY.filter(c => c !== det)];
  return list.map(c => { const l = langInfo(c), on = c === sel;
    return `<button class="langopt${on ? " on" : ""}" data-act="${act}" data-v="${c}" translate="no" aria-pressed="${on}"><span><b>${esc(l.name)}</b><small>${esc(l.region)}</small></span>${c === det ? `<span class="langtag">${esc(act === "langPick" ? i18nIn(sel, "Détectée") : t("Détectée"))}</span>` : ""}${on ? '<span class="langck">✓</span>' : ""}</button>`; }).join("");
}
// Premier lancement
function langFirstSheet() {
  const sel = S.langSel || langDetected();
  return `<div class="langfirst" translate="no"><h1>${esc(i18nIn(sel, "Choisis ta langue"))}</h1><p class="mut">${esc(i18nIn(sel, "Tu pourras la changer dans le Profil."))}</p>
    <div class="langlist">${langRowsHTML("langPick", sel)}</div>
    <button class="langgo" data-act="langGo">${esc(i18nIn(sel, "Continuer"))}</button></div>`;
}
// Texte dans une langue précise (l'écran de départ parle déjà la langue touchée, avant de la valider).
// Ses 4 textes sont dans la page pour toutes les langues (I18N_SOCLE, build.py) : le reste se charge après le choix.
function i18nIn(code, s) { const ch = i18nChain(code, typeof I18N_SOCLE !== "undefined" ? I18N_SOCLE : {}); return ch.length ? i18nTr(s, ch, code) : s; }
// Profil › Réglages : ligne « Langue · Language », juste au-dessus d'« Unités » (kg / lb : unitesvue.js, seul endroit où on les change)
(function () { const vp0 = viewProfile; viewProfile = function () { const h = vp0.apply(this, arguments);
  const at = h.indexOf('<div class="prow-in" data-act="uGo" data-v="profile">'); if (at < 0) return h;
  return h.slice(0, at) + `<div class="prow-in" data-act="langOpen"><div class="grow b sm" translate="no">🌐 Langue · Language</div><span class="xs mut" translate="no">${esc(langLabel(curLang()))} ›</span></div>` + h.slice(at); }; })();
function langSheet() {
  return `<div class="langfirst"><div class="row between"><h2>Langue · Language</h2><button class="small sec" data-act="closeSheet">${esc(t("OK"))}</button></div>
    <div class="langlist">${langRowsHTML("langSet", curLang())}</div></div>`;
}
const LANG_ACT = {
  langPick: el => { S.langSel = el.dataset.v; renderSheet(); },
  langGo: async () => { const c = S.langSel || langDetected(); S.langSel = null; closeSheet(); await langChoose(c); },
  langOpen: () => openSheet(langSheet),
  langSet: el => langChoose(el.dataset.v)
};
// Choisir une langue : gardée sur l'appareil. On attend ses textes, puis tout l'écran change d'un coup.
// Pas de réseau et langue jamais chargée : on garde la langue d'avant et on le dit.
async function langChoose(code) {
  const prev = langPref(), set = v => { try { v ? localStorage.setItem("muscu_lang", v) : localStorage.removeItem("muscu_lang"); } catch (e) {} };
  const apply = async () => { i18nApply(); const ok = await I18N.ready; I18N.seen = new WeakMap(); render(); if (S.sheet) renderSheet(); return ok; };
  set(code); if (await apply()) return true;
  set(prev); await apply(); toast(t("Il faut internet une première fois pour cette langue.")); return false;
}
// App neuve = aucune donnée sur l'appareil. Une personne qui a déjà des données garde la langue de son téléphone sans question (à valider).
function langNeedsFirst() {
  if (langPref() || window.ReactNativeWebView || document.querySelector(".phone-stage")) return false;
  try { return !Store.ids("d-").length && !Store.ids("w-").length && !Object.keys(Store.get("profile", {}) || {}).length; } catch (e) { return false; }
}
Object.assign(ACT, LANG_ACT);
if (typeof document !== "undefined" && document.getElementById("app") && langNeedsFirst()) openSheet(langFirstSheet);
