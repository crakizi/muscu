// ===================== « MA SALLE » : l'écran « Ton matériel » et Profil › Ma salle (lot B) =====================
// Cahier : docs/superpowers/specs/2026-12-11-ma-salle-design.md § 8.2, 8.3 et 9 ; maquette choisie par Vuthy : la B, à onglets.
// Idée de MyoAdapt et de Liftoff (une image, le nom, une coche ronde ; tout est coché au départ), à notre sauce : trois onglets au
// lieu d'une seule longue liste, nos propres images (nos modèles 3D rendus une fois : src/salleimg.js), et un lieu qui se change.
// Les données et la règle « faisable » sont dans src/salle.js (lot A). Ici : seulement l'affichage.
//   salleListeHTML(lieu, st)          les onglets et les lignes à cocher d'un lieu (sert aux deux écrans)
//   salleEtapeMaterielHTML(lieu, st)  l'étape « Ton matériel » avec son bouton « C'est bon » : une étape réutilisable, faite pour
//                                     entrer telle quelle dans le questionnaire du début (cahier § 8.5)
//   viewMaSalle()                     Profil › Ma salle : une seule ligne en haut (la pastille du lieu avec son menu, « Lieu habituel ·
//                                     46 sur 46 », « Changer » : décision de Vuthy du 11/12 à 13 h 10, la liste commence tout de suite),
//                                     puis la même liste ; chaque case est gardée tout de suite, sans bouton « Enregistrer »
// Le matériel ajouté par la personne (« Ajoutés par toi », cahier § 18) : src/sallemat.js.
// État : S.ms = { lieu (celui qu'on regarde), onglet, rare (les 4 lignes rares dépliées), q (dans l'étape du questionnaire), fin }
const MS_EMO = { salle: "🏋️", maison: "🏠", dehors: "🌳" };
const msSt = () => S.ms || (S.ms = { lieu: lieuHabituel(), onglet: "materiel", rare: false });
const MS_COCHE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.4 8.6l3 3 6.2-6.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// les images : posées une seule fois dans une feuille de style (une classe par ligne), pour ne pas les réécrire à chaque case cochée
function msImgs() {
  if (document.getElementById("msImgCss") || !window.SALLE_IMG) return;
  const s = document.createElement("style"); s.id = "msImgCss";
  s.textContent = Object.keys(window.SALLE_IMG).map(k => `.msi-${k}{background-image:url(${window.SALLE_IMG[k]})}`).join(""); document.head.appendChild(s);
}
// combien de lignes cochées dans un lieu : « 46 sur 46 » (les 4 lignes rares ne comptent dans le total que si on les a cochées)
function salleCompte(lieu) {
  const L = salleToutes(), on = L.filter(l => salleCoche(lieu, l.id)); // avec le matériel ajouté par la personne (cahier § 18.3)
  return { n: on.length, tot: L.filter(l => !l.rare).length + on.filter(l => l.rare).length };
}
const msChange = lieu => Object.keys((salleDoc().c || {})[lieu] || {}).length > 0; // la personne a déjà touché à la liste de ce lieu
function salleConseil(lieu) { return lieu === "salle" ? "Décoche seulement ce que ta salle n'a pas." : "Coche ce que tu as."; }
// sous le titre de l'étape : « En salle · tout est déjà coché (46 sur 46). Décoche seulement ce que ta salle n'a pas. »
function salleSousTitre(lieu) {
  const c = salleCompte(lieu), nom = lieuNom(lieu, 1);
  if (lieu === "salle") return `${nom} · ${c.n >= c.tot ? `tout est déjà coché (${c.n} sur ${c.tot})` : `${c.n} cochés sur ${c.tot}`}. ${salleConseil(lieu)}`;
  return `${nom} · ${msChange(lieu) ? `${c.n} coché${c.n > 1 ? "s" : ""}` : "on a coché le plus courant"}. ${salleConseil(lieu)}`;
}
function salleListeHTML(lieu, st) {
  msImgs();
  const on = id => salleCoche(lieu, id), tab = SALLE.onglets.some(o => o[0] === st.onglet) ? st.onglet : "materiel", perso = sallePerso();
  const tabs = `<div class="segtabs mstabs" role="tablist" aria-label="Familles de matériel">${SALLE.onglets.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? "on" : ""}" data-act="msTab" data-v="${k}">${l} <span class="msn">${SALLE.lignes.filter(x => x.onglet === k && !x.rare).length + perso.filter(x => x.onglet === k).length}</span></button>`).join("")}</div>`;
  const row = l => { const o = on(l.id); return `<button class="msrow${o ? "" : " off"}" role="checkbox" aria-checked="${o}" data-act="msToggle" data-v="${l.id}"><span class="msimg msi-${l.id}" aria-hidden="true"></span><span class="msnom">${esc(l.nom)}</span><span class="mschk" aria-hidden="true">${o ? MS_COCHE : ""}</span></button>`; };
  const bloc = ([nom, ls]) => `<div class="mscat"><span>${esc(nom)}</span><span class="msct">${ls.filter(l => on(l.id)).length} sur ${ls.length}</span></div>${ls.map(row).join("")}`;
  // « Ajoutés par toi » : en haut de l'onglet (cahier § 18.3). La ligne entière coche ; « Modifier » est un bouton à part, posé dessus.
  const rowP = l => { const o = on(l.id), n = salleExNoms(l.ex).length;
    return `<div class="msrow msp${o ? "" : " off"}"><button class="msp-t" role="checkbox" aria-checked="${o}" data-act="msToggle" data-v="${esc(l.id)}" aria-label="${esc(l.nom)}"></button>${msImgHTML(l)}<span class="msnom"><span class="msp-n">${esc(l.nom)}</span><span class="msx">ajouté par toi · ${n} exercice${n > 1 ? "s" : ""} · <button class="linkbtn msp-mod" data-act="msEdit" data-v="${esc(l.id)}" aria-label="Modifier ${esc(l.nom)}">Modifier</button></span></span><span class="mschk" aria-hidden="true">${o ? MS_COCHE : ""}</span></div>`; };
  const miens = perso.filter(l => l.onglet === tab), blocP = miens.length ? `<div class="mscat"><span>Ajoutés par toi</span><span class="msct">${miens.filter(l => on(l.id)).length} sur ${miens.length}</span></div>${miens.map(rowP).join("")}` : "";
  const cats = []; SALLE.lignes.filter(l => l.onglet === tab && !l.rare).forEach(l => { let c = cats.find(x => x[0] === l.cat); if (!c) cats.push(c = [l.cat, []]); c[1].push(l); });
  // « Plus rare · 4 » : replié en bas de l'onglet Matériel, décoché partout au départ
  const rares = SALLE.lignes.filter(l => l.onglet === tab && l.rare);
  const rare = !rares.length ? "" : st.rare ? bloc(["Plus rare", rares]) + `<button class="linkbtn msmoins" data-act="msRare" aria-expanded="true">Replier</button>`
    : `<button class="mscard" data-act="msRare" aria-expanded="false"><span class="grow"><b>Plus rare · ${rares.length}</b><span class="msx">${esc(rares.map((l, i) => (i ? l.nom.charAt(0).toLowerCase() + l.nom.slice(1) : l.nom)).join(", "))}</span></span><span class="mslink">Afficher ›</span></button>`;
  // « Il manque quelque chose ? Ajouter › » : la feuille « Ajouter un matériel » (cahier § 18 ; avant : un renvoi vers la recherche d'exercices)
  const manque = `<button class="mscard" data-act="msAjout" aria-haspopup="dialog"><span class="grow"><b>Il manque quelque chose ?</b><span class="msx">Ajoute ta machine ou ton matériel, avec tes exercices.</span></span><span class="mslink">Ajouter ›</span></button>`;
  return `${tabs}<div class="mslist" role="tabpanel">${blocP}${cats.map(bloc).join("")}${rare}${manque}</div>`;
}
// l'étape « Ton matériel » (cahier § 8.2) : un seul bouton, collé en bas, qui valide les trois onglets
function salleEtapeMaterielHTML(lieu, st) {
  return `<div class="msetape" data-u="muscu"><h2 class="mstitre">Ton matériel</h2><p class="xs mut mssub" id="msSub">${esc(salleSousTitre(lieu))}</p>
    <div id="msBody">${salleListeHTML(lieu, st)}</div>
    <div class="msfoot"><button class="msok" data-act="msOk">C'est bon</button><p class="xs mut">Tu changes quand tu veux dans Profil › Ma salle.</p></div></div>`;
}
// Profil › Ma salle (cahier § 8.3)
const msMention = (lieu, hab) => { const c = salleCompte(lieu); return lieu === hab ? `Lieu habituel · ${c.n} sur ${c.tot}` : `${c.n} coché${c.n > 1 ? "s" : ""} · habituel : ${lieuNom(hab, 2)}`; };
function viewMaSalle() {
  const st = msSt(); st.q = false; if (!lieuOk(st.lieu)) st.lieu = lieuHabituel();
  const lieu = st.lieu, hab = lieuHabituel();
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="profile" aria-label="Retour au profil">‹</button><h1 style="margin:0">Ma salle</h1></div>
    <div class="msligne" data-u="muscu"><button class="mspast" data-act="msLieuMenu" aria-haspopup="dialog" aria-label="Lieu affiché : ${lieuNom(lieu, 2)}. Changer">${lieuNom(lieu, 1)} <span aria-hidden="true">▾</span></button>
      <span class="msmention" id="msSub">${esc(msMention(lieu, hab))}</span><button class="linkbtn mschg" data-act="msHabMenu" aria-haspopup="dialog" aria-label="Changer de lieu habituel">Changer</button></div>
    <div id="msBody">${salleListeHTML(lieu, st)}</div>`;
}
// la feuille des trois lieux : « voir » (quel lieu afficher dans Ma salle) ou « hab » (changer de lieu habituel)
function msLieuSheet(mode) {
  return () => { const hab = lieuHabituel(), jour = mode === "jour", cur = jour ? lieuDuJour() : mode === "hab" ? hab : msSt().lieu;
    return `<div data-u="muscu"><h2 style="margin:0 0 4px">${jour ? "Où t'entraînes-tu aujourd'hui ?" : mode === "hab" ? "Ton lieu habituel" : "Quel lieu afficher ?"}</h2>
      <p class="xs mut" style="margin:0 0 10px">${jour ? "Seulement pour cette séance. Ton lieu habituel ne change pas." : mode === "hab" ? "Celui où tu t'entraînes le plus souvent. Tu pourras toujours changer de lieu pour une séance." : "Chaque lieu a sa propre liste de matériel."}</p>
      <div class="plist" role="radiogroup">${SALLE_LIEUX.map(([k, n]) => { const c = salleCompte(k).n; return `<button class="prow-in msopt" role="radio" aria-checked="${k === cur}" data-act="${jour ? "ljSet" : mode === "hab" ? "msHab" : "msLieu"}" data-v="${k}"><span class="msem" aria-hidden="true">${MS_EMO[k]}</span><span class="grow"><b>${n}</b>${k === hab ? ` <span class="msbadge">habituel</span>` : ""}<span class="msx">${c} matériel${c > 1 ? "s" : ""} coché${c > 1 ? "s" : ""}</span></span><span class="msradio${k === cur ? " on" : ""}" aria-hidden="true"></span></button>`; }).join("")}</div>
      <button class="sec" style="width:100%;margin-top:10px" data-act="closeSheet">Fermer</button></div>`; };
}
// après une case cochée ou un changement d'onglet : on ne refait que la liste (l'écran ne remonte pas)
function msDraw() {
  // dans une feuille (l'étape du questionnaire) d'abord : elle peut être ouverte par-dessus l'écran « Ma salle », qui a les mêmes cases
  const st = msSt(), b = document.querySelector(".sheet #msBody") || document.getElementById("msBody"), s = document.querySelector(".sheet #msSub") || document.getElementById("msSub");
  if (!b) { render(); return; }
  b.innerHTML = salleListeHTML(st.lieu, st); if (s) s.textContent = st.q ? salleSousTitre(st.lieu) : msMention(st.lieu, lieuHabituel());
}
Object.assign(ACT, {
  msOpen: () => { S.ms = { lieu: lieuHabituel(), onglet: "materiel", rare: false }; S.sheet = null; S.tab = "masalle"; window.scrollTo(0, 0); render(); },
  msTab: el => { msSt().onglet = el.dataset.v; msDraw(); },
  msToggle: el => { const st = msSt(), id = el.dataset.v; salleSet(st.lieu, id, !salleCoche(st.lieu, id)); msDraw(); },
  msRare: () => { const st = msSt(); st.rare = !st.rare; msDraw(); },
  msLieuMenu: () => openSheet(msLieuSheet("voir")),
  msHabMenu: () => openSheet(msLieuSheet("hab")),
  msLieu: el => { const st = msSt(); st.lieu = el.dataset.v; st.rare = false; closeSheet(); render(); },
  msHab: el => { const l = el.dataset.v, st = msSt(); if (!setLieuHabituel(l)) return; st.lieu = l; st.rare = false; closeSheet(); render(); toast(`Ton lieu habituel : ${lieuNom(l, 2)}`); },
  msOk: () => { const f = S.ms && S.ms.fin; closeSheet(); if (f) f("ok"); },
});
// Profil : la ligne « Ma salle › » en haut de la carte Séance (ajoutée d'ici, comme « Mes douleurs » : le fichier du Profil ne change pas)
(function () { const vp0 = viewProfile; viewProfile = function () { const h = lieuHabituel(), c = salleCompte(h);
  return vp0.apply(this, arguments).replace('<div class="card"><h2>Séance</h2>', `<div class="card"><h2>Séance</h2><button class="sec msentry" style="width:100%;margin-bottom:10px" data-act="msOpen">${MS_EMO[h]} Ma salle <span class="xs mut">· ${lieuNom(h, 2)}, ${c.n} sur ${c.tot}</span> ›</button>`); }; })();

// ===================== lot C : la question du lieu (§ 8.1) et son ouverture au premier besoin (§ 8.5) =====================
// Le questionnaire du premier lancement n'existe pas encore. En attendant, les deux étapes (le lieu, puis « Ton matériel ») s'ouvrent
// UNE SEULE FOIS, la première fois qu'on en a besoin : au premier « Remplacer… » ou à la première ouverture du générateur de programme.
// « Passer » = en salle, tout coché (rien n'est noté). Ensuite on arrive là où on allait (Remplacer ou le générateur).
// On note dans le document « salle » que la question a été vue (vu : la date), pour qu'elle ne revienne pas, ni sur un autre appareil.
// Elle ne s'ouvre pas non plus pour quelqu'un qui a déjà réglé quelque chose dans Profil › Ma salle (il a déjà répondu).
const MS_LIEUX_Q = [["salle", "En salle", "machines, poulies, barres, haltères"], ["maison", "À la maison", "ton matériel à toi"], ["dehors", "Dehors", "poids du corps, barre de traction"]];
// Une case posée toute seule par un matériel ajouté depuis « Nouvel exercice » ([1, quand, 1]) ne compte pas : la personne n'a rien réglé.
function salleQuestionDue() { const d = salleDoc(), c = d.c || {}; return !d.vu && !lieuOk(d.lieu) && !Object.keys(c).some(l => Object.keys(c[l] || {}).some(id => !(c[l][id] || [])[2])); }
function salleVu() { const d = clone(salleDoc()) || {}; if (d.vu) return false; d.vu = Date.now(); Store.set("salle", d); return true; }
// l'étape « Où t'entraînes-tu le plus souvent ? » : une étape réutilisable (elle entrera telle quelle dans le questionnaire du début)
function salleEtapeLieuHTML(st) {
  const cur = lieuOk(st.choix) ? st.choix : "salle";
  return `<div class="msetape" data-u="muscu"><h2 class="mstitre">Où t'entraînes-tu le plus souvent ?</h2><p class="xs mut mssub">C'est juste ton lieu habituel.</p>
    <div class="msq" role="radiogroup" aria-label="Ton lieu habituel">${MS_LIEUX_Q.map(([k, n, d]) => `<button class="msqopt${k === cur ? " on" : ""}" role="radio" aria-checked="${k === cur}" data-act="msqLieu" data-v="${k}"><span class="msem" aria-hidden="true">${MS_EMO[k]}</span><span class="grow"><b>${n}</b><span class="msx">${d}</span></span><span class="msradio${k === cur ? " on" : ""}" aria-hidden="true"></span></button>`).join("")}</div>
    <p class="msnote xs"><b>Tu t'entraînes à plusieurs endroits ?</b> Choisis le plus fréquent. Tu pourras changer de lieu pour une séance, et la recherche montre toujours tous les exercices.</p>
    <button class="msok" data-act="msqOk">Continuer</button><button class="sec msskip" data-act="msqPasser">Passer</button></div>`;
}
const salleQuestionSheet = () => { const st = msSt(); return st.etape === 2 ? salleEtapeMaterielHTML(st.lieu, st) : salleEtapeLieuHTML(st); };
// suite : ce qu'on allait faire (ouvrir Remplacer, ouvrir le générateur)
function salleQuestionOuvrir(suite) {
  S.ms = { q: true, etape: 1, choix: "salle", lieu: "salle", onglet: "materiel", rare: false, suite };
  S.ms.fin = r => { const f = S.ms && S.ms.suite; S.ms = null; return f ? f(r) : undefined; };   // r : "ok" (« C'est bon », « Passer ») ou "chercher"; la suite rend true si elle s'occupe de tout (app iPhone)
  salleVu(); openSheet(salleQuestionSheet);
}
Object.assign(ACT, {
  msqLieu: el => { msSt().choix = el.dataset.v; renderSheet(); },
  // « Continuer » : le lieu habituel est noté. Une séance déjà en cours le prend aussi (son lieu n'avait pas été choisi : c'était « en salle » par défaut).
  msqOk: () => { const st = msSt(), l = lieuOk(st.choix) ? st.choix : "salle"; setLieuHabituel(l); if (liveWorkout()) updW(w => { w.lieu = l; });
    st.lieu = l; st.etape = 2; renderSheet(); const sh = $(".sheet"); if (sh) sh.scrollTop = 0; },
  msqPasser: () => { const f = S.ms && S.ms.fin; closeSheet(); if (f) f("ok"); },
});
// toucher à côté de la feuille = « Passer » (on arrive quand même là où on allait, au lieu de rester devant rien)
(function () { const bg0 = ACT.closeSheetBg; ACT.closeSheetBg = function (el, ev) { if (ev.target === el && S.ms && S.ms.q && S.ms.suite && S.sheet === salleQuestionSheet) { ACT.msqPasser(); return; } return bg0.apply(this, arguments); }; })();
// les deux entrées « au premier besoin » : le bouton « Remplacer… » et l'ouverture du générateur de programme
(function () { ["rpOpen", "genOpen"].forEach(k => { const a0 = ACT[k]; if (typeof a0 !== "function") return;
  ACT[k] = function (el) { if (salleQuestionDue()) { salleQuestionOuvrir(r => { if (r === "ok") a0(el); }); return; } return a0(el); }; }); })();

// ===================== lot D : le lieu du jour sur la séance (§ 8.4) =====================
// Sous le titre de la séance, la pastille « Aujourd'hui : en salle ▾ » ; un toucher ouvre « Où t'entraînes-tu aujourd'hui ? » (les trois lieux,
// « habituel » sur le lieu habituel). Le choix vaut pour cette séance seulement (w.lieu) : la suivante repart du lieu habituel (startW).
// Un exercice de la séance qui n'est pas faisable dans le lieu du jour porte la ligne « Pas faisable dehors · Remplacer › » ; rien n'est
// jamais remplacé tout seul. Idée de MyoAdapt (« Training environment » sur la séance) ; chez nous : trois lieux fixes, et on signale au lieu de changer.
const lieuJourHTML = w => w && w.live ? `<button class="mspast msjour" data-act="ljOpen" aria-haspopup="dialog" aria-label="Lieu d'aujourd'hui : ${lieuNom(lieuDuJour(), 2)}. Changer">${MS_EMO[lieuDuJour()]} Aujourd'hui : ${lieuNom(lieuDuJour(), 2)} <span aria-hidden="true">▾</span></button>` : "";
function lieuLineHTML(exId, i) { const L = lieuDuJour(); if (exFaisable(exId, L)) return "";
  return `<button class="rpline xs msnf" data-act="rpOpen" data-i="${i}" aria-label="${lieuTxt(L).pas}. Remplacer"><span>${lieuTxt(L).pas}</span><b>Remplacer ›</b></button>`; }
function lieuJourSet(l) { const w = liveWorkout(); if (!w || !lieuOk(l)) return false; if (w.lieu !== l) updW(x => { x.lieu = l; }); return true; }
Object.assign(ACT, {
  ljOpen: () => openSheet(msLieuSheet("jour")),
  ljSet: el => { if (!lieuJourSet(el.dataset.v)) return; closeSheet(); render(); },
});
