// ===================== LANGUE ET UNITÉS (17/12, choix de Vuthy) =====================
// Écran « Choisis ta langue » au premier lancement (langue du téléphone en tête, « Détectée »),
// puis Profil › « Langue · Language » et « Unités ». Gardé sur l'appareil (comme le thème), rien dans le compte.
function langLabel(code) { const l = langInfo(code); return `${l.name} (${l.region})`; }
function langRowsHTML(act, sel) {
  const det = langDetected();
  const list = [det, ...LANGS_READY.filter(c => c !== det)];
  return list.map(c => { const l = langInfo(c), on = c === sel;
    return `<button class="langopt${on ? " on" : ""}" data-act="${act}" data-v="${c}" translate="no" aria-pressed="${on}"><span><b>${esc(l.name)}</b><small>${esc(l.region)}</small></span>${c === det ? `<span class="langtag">${esc(t("Détectée"))}</span>` : ""}${on ? '<span class="langck">✓</span>' : ""}</button>`; }).join("");
}
// Premier lancement
function langFirstSheet() {
  const sel = S.langSel || langDetected();
  return `<div class="langfirst" translate="no"><h1>${esc(i18nIn(sel, "Choisis ta langue"))}</h1><p class="mut">${esc(i18nIn(sel, "Tu pourras la changer dans le Profil."))}</p>
    <div class="langlist">${langRowsHTML("langPick", sel)}</div>
    <button class="langgo" data-act="langGo">${esc(i18nIn(sel, "Continuer"))}</button></div>`;
}
// Texte dans une langue précise (l'écran de départ parle déjà la langue touchée, avant de la valider).
function i18nIn(code, s) { const ch = i18nChain(code); return ch.length ? i18nTr(s, ch, code) : s; }
// Profil : carte « Langue et unités »
function langCardHTML() {
  const w = unitPref("w"), d = unitPref("d");
  return `<div class="card langcard"><h2>${esc(t("Langue et unités"))}</h2>
    <button class="langrow" data-act="langOpen"><span><b>Langue · Language</b><small translate="no">${esc(langLabel(curLang()))}${langPref() ? "" : " · " + esc(t("langue du téléphone"))}</small></span><span class="mut">›</span></button>
    <div class="langrow"><span><b>${esc(t("Poids"))}</b></span><span class="seg">${langUnitBtns("w", ["kg", "lb"], w)}</span></div>
    <div class="langrow"><span><b>${esc(t("Distance"))}</b></span><span class="seg">${langUnitBtns("d", ["km", "mi"], d)}</span></div>
    <p class="xs mut">${esc(t("Pris du pays de ta langue. Les livres et les miles arrivent bientôt."))}</p></div>`;
}
const langUnitBtns = (k, us, cur) => us.map(u => UNITS_READY[k].includes(u)
  ? `<button class="${cur === u ? "on" : ""}" data-act="unitSet" data-k="${k}" data-v="${u}" translate="no">${u}</button>`
  : `<button disabled title="${esc(t("bientôt"))}"><span translate="no">${u}</span> · ${esc(t("bientôt"))}</button>`).join("");
function langSheet() {
  return `<div class="langfirst"><div class="row between"><h2>Langue · Language</h2><button class="small sec" data-act="closeSheet">${esc(t("OK"))}</button></div>
    <div class="langlist">${langRowsHTML("langSet", curLang())}</div></div>`;
}
const LANG_ACT = {
  langPick: el => { S.langSel = el.dataset.v; renderSheet(); },
  langGo: () => { langChoose(S.langSel || langDetected()); S.langSel = null; closeSheet(); },
  langOpen: () => openSheet(langSheet),
  langSet: el => { langChoose(el.dataset.v); renderSheet(); render(); },
  unitSet: el => { try { localStorage.setItem("muscu_unit_" + el.dataset.k, el.dataset.v); } catch (e) {} render(); }
};
// Choisir une langue : gardée sur l'appareil ; revenir au français remet les textes d'origine (on redessine tout).
function langChoose(code) {
  try { localStorage.setItem("muscu_lang", code); } catch (e) {}
  const was = I18N.chain.length; i18nApply();
  if (was && !I18N.chain.length) I18N.seen = new WeakMap();
  render(); if (S.sheet) renderSheet();
  try { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: "lang", lang: code })); } catch (e) {}
}
// App neuve = aucune donnée sur l'appareil. Une personne qui a déjà des données garde la langue de son téléphone sans question (à valider).
function langNeedsFirst() {
  if (langPref() || window.ReactNativeWebView || document.querySelector(".phone-stage")) return false;
  try { return !Store.ids("d-").length && !Store.ids("w-").length && !Object.keys(Store.get("profile", {}) || {}).length; } catch (e) { return false; }
}
Object.assign(ACT, LANG_ACT);
if (typeof document !== "undefined" && document.getElementById("app") && langNeedsFirst()) openSheet(langFirstSheet);
