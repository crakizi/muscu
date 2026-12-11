// « Ma salle » : les objets 3D des images de la liste du matériel (cahier docs/superpowers/specs/2026-12-11-ma-salle-design.md § 9).
// OUTIL DE FABRICATION : ce fichier n'est pas dans l'app. tools/salle_images.py s'en sert pour rendre une petite image par ligne
// (mobile/assets/salle/<id>.webp et src/salleimg.js) ; la liste du matériel n'allume donc jamais le moteur 3D.
// Deux sources : SALLE_MODELE = une machine qui existe déjà dans buildMachine() (src/scene3d.js, la Salle 3D), rendue seule et sans
// autocollant ; SALLE_OBJ = les objets qui manquaient, modélisés simplement avec les mêmes briques (box, cyl, sph, tubeAB, barAB,
// rbox, plateDisc, matériaux gm()). Rien ici ne vient d'une salle précise.
const SALLE_MODELE = { rack: "rack", banc_lombaires: "hyper", m_dev_couche: "pl_chest", m_dev_incline: "pl_incline", m_dev_epaules: "pl_shoulder",
  m_pec_fly: "sel_pecdeck", m_tirage_vertical: "sel_pulldown", m_tirage_horizontal: "sel_row", m_tirage_iso: "pl_pulldown", m_rowing_iso: "pl_row",
  m_presse: "pl_legpress", m_hack: "pl_hack", m_leg_ext: "sel_legext", m_leg_curl: "sel_legcurl", m_adducteurs: "sel_adductor", m_pupitre: "pl_preacher",
  poulie_double: "dual_cable", multi_poste: "multistation" };

const SALLE_OBJ = (() => {
  const grp = () => new THREE.Group();
  const C = { rouge: 0xdc2626, jaune: 0xf4c20d, bleu: 0x2563eb, bois: 0xd9b382, corde: 0xc8a27a, pierre: 0x9aa0a8, fonce: 0x2b2e33 };
  const mat = (c, o) => M(c, Object.assign({ roughness: 0.6 }, o || {}));
  // anneau (tore) : debout face à nous, ou à plat (plat = true)
  const tore = (R, r, m, x, y, z, plat) => { const t = new THREE.Mesh(new THREE.TorusGeometry(R, r, 10, 28), m); t.position.set(x, y, z); if (plat) t.rotation.x = Math.PI / 2; t.castShadow = true; return t; };
  // tube souple qui passe par des points
  const souple = (pts, r, m, ferme) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!ferme); const t = new THREE.Mesh(new THREE.TubeGeometry(c, pts.length * 10, r, 8, !!ferme), m); t.castShadow = true; return t; };
  const pied = (g, w, d, m, x = 0, z = 0) => { [-1, 1].forEach(s => g.add(box(0.07, 0.06, d, m, x + s * (w / 2 - 0.035), 0.03, z))); [-1, 1].forEach(s => g.add(box(w, 0.06, 0.07, m, x, 0.03, z + s * (d / 2 - 0.035)))); };
  // carter de pile de charges, sans autocollant
  const carter = (g, x, z, h) => { const G = gm(); g.add(box(0.5, h, 0.34, G.shroud, x, h / 2, z)); g.add(box(0.12, h * 0.8, 0.012, G.black, x, h * 0.48, z + 0.172)); g.add(box(0.52, 0.06, 0.36, G.black, x, h, z)); };
  const haltere = (g, x, z, rot, r) => { const G = gm(), d = grp(); d.add(tubeAB([-0.1, 0, 0], [0.1, 0, 0], 0.017, G.chrome));
    [-1, 1].forEach(s => { const h = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.11, 6), G.plate); h.rotation.z = Math.PI / 2; h.position.x = s * 0.15; h.castShadow = true; d.add(h); });
    d.position.set(x, r * 0.87, z); d.rotation.y = rot; g.add(d); };
  const kettle = (g, r, m, x, z) => { const b = sph(r, m, x, r * 0.92, z); b.scale.y = 0.92; g.add(b); g.add(tore(r * 0.5, r * 0.15, m, x, r * 1.95, z)); };
  const ecran = (g, x, y, z, w = 0.3, h = 0.2) => { const G = gm(), e = box(w, h, 0.04, G.black, x, y, z); e.rotation.x = -0.35; g.add(e); const v = box(w * 0.82, h * 0.72, 0.01, M(0x3b82f6, { emissive: 0x1d4ed8, emissiveIntensity: 0.6 }), x, y + 0.008, z + 0.024); v.rotation.x = -0.35; g.add(v); };
  return {
    halteres() { const g = grp(); haltere(g, -0.05, 0.12, 0.25, 0.085); haltere(g, 0.12, -0.16, -0.45, 0.07); return g; },
    barre() { const g = grp(), G = gm(), y = 0.225; g.add(tubeAB([-0.92, y, 0], [0.92, y, 0], 0.014, G.chrome));
      [-1, 1].forEach(s => { g.add(tubeAB([s * 0.6, y, 0], [s * 0.92, y, 0], 0.025, G.chrome)); g.add(plateDisc(0.225, s * 0.66, y, 0)); g.add(plateDisc(0.19, s * 0.725, y, 0)); }); return g; },
    disques() { const g = grp(); g.add(plateDisc(0.225, 0, 0.025, 0, "y")); g.add(plateDisc(0.2, 0, 0.078, 0, "y")); g.add(plateDisc(0.17, 0, 0.13, 0, "y"));
      const d = plateDisc(0.225, 0, 0, 0, "x"); const p = grp(); p.add(d); p.rotation.z = -0.3; p.position.set(0.36, 0.215, 0.02); g.add(p); return g; },
    barre_ez() { const g = grp(), G = gm(), y = 0.125, P = [[-0.6, 0], [-0.26, 0], [-0.18, 0.05], [-0.06, -0.03], [0.06, -0.03], [0.18, 0.05], [0.26, 0], [0.6, 0]];
      for (let i = 0; i < P.length - 1; i++) g.add(tubeAB([P[i][0], y, P[i][1]], [P[i + 1][0], y, P[i + 1][1]], 0.014, G.chrome));
      [-1, 1].forEach(s => { g.add(tubeAB([s * 0.36, y, 0], [s * 0.6, y, 0], 0.024, G.chrome)); g.add(plateDisc(0.125, s * 0.41, y, 0)); g.add(plateDisc(0.1, s * 0.47, y, 0)); }); return g; },
    kettlebell() { const g = grp(), G = gm(); kettle(g, 0.13, G.plate, -0.06, -0.04); kettle(g, 0.095, mat(C.rouge), 0.16, 0.12); return g; },
    trap_bar() { const g = grp(), G = gm(), y = 0.225, H = [[-0.45, 0], [-0.26, 0.32], [0.26, 0.32], [0.45, 0], [0.26, -0.32], [-0.26, -0.32]];
      H.forEach((p, i) => { const q = H[(i + 1) % 6]; g.add(tubeAB([p[0], y, p[1]], [q[0], y, q[1]], 0.016, G.chrome)); });
      [-1, 1].forEach(s => { g.add(tubeAB([s * 0.45, y, 0], [s * 0.88, y, 0], 0.025, G.chrome)); g.add(plateDisc(0.225, s * 0.62, y, 0)); g.add(plateDisc(0.19, s * 0.685, y, 0));
        g.add(tubeAB([s * 0.2, y + 0.09, -0.1], [s * 0.2, y + 0.09, 0.1], 0.016, G.black)); g.add(tubeAB([s * 0.2, y + 0.09, -0.1], [s * 0.24, y, -0.3], 0.012, G.chrome)); g.add(tubeAB([s * 0.2, y + 0.09, 0.1], [s * 0.24, y, 0.3], 0.012, G.chrome)); }); return g; },
    landmine() { const g = grp(), G = gm(); g.add(box(0.34, 0.03, 0.34, G.black, -0.75, 0.015, 0)); g.add(cyl(0.05, 0.05, 0.09, G.silver, -0.75, 0.075, 0));
      const b = grp(); b.add(tubeAB([-0.82, 0, 0], [0.82, 0, 0], 0.015, G.chrome)); b.add(tubeAB([0.5, 0, 0], [0.82, 0, 0], 0.026, G.chrome)); b.add(plateDisc(0.2, 0.54, 0, 0)); b.add(plateDisc(0.16, 0.6, 0, 0));
      b.rotation.z = 0.27; b.position.set(0.04, 0.31, 0); g.add(b); return g; },
    banc() { const g = grp(), G = gm(); g.add(box(0.08, 0.06, 1.25, G.silver, 0, 0.06, 0)); g.add(tubeAB([0, 0.06, 0.3], [0, 0.42, 0.25], 0.04, G.silver)); g.add(tubeAB([0, 0.06, -0.35], [0, 0.38, -0.25], 0.04, G.silver));
      g.add(rbox(0.3, 0.07, 0.45, G.red, 0, 0.47, 0.32)); const bp = grp(); bp.add(rbox(0.3, 0.07, 0.8, G.red, 0, 0, -0.4)); bp.position.set(0, 0.47, 0.08); bp.rotation.x = 0.62; g.add(bp);
      g.add(tubeAB([0, 0.1, -0.45], [0, 0.78, -0.42], 0.03, G.silver)); g.add(tubeAB([-0.22, 0.06, 0.62], [0.22, 0.06, 0.62], 0.03, G.silver)); g.add(tubeAB([-0.22, 0.06, -0.6], [0.22, 0.06, -0.6], 0.03, G.silver)); return g; },
    smith() { const g = grp(), G = gm(); pied(g, 1.5, 1.2, G.black);
      [[-0.68, -0.5], [0.68, -0.5], [-0.68, 0.5], [0.68, 0.5]].forEach(([x, z]) => g.add(box(0.09, 2.3, 0.09, G.black, x, 1.15, z)));
      g.add(box(1.45, 0.09, 0.09, G.black, 0, 2.3, -0.5), box(1.45, 0.09, 0.09, G.black, 0, 2.3, 0.5), box(0.09, 0.09, 1.0, G.black, -0.68, 2.3, 0), box(0.09, 0.09, 1.0, G.black, 0.68, 2.3, 0));
      [-1, 1].forEach(s => { g.add(tubeAB([s * 0.56, 0.08, 0.18], [s * 0.56, 2.28, 0.18], 0.02, G.chrome)); g.add(box(0.1, 0.16, 0.1, G.silver, s * 0.56, 1.25, 0.18));
        g.add(plateDisc(0.225, s * 0.86, 1.25, 0.18)); g.add(plateDisc(0.19, s * 0.925, 1.25, 0.18)); for (let i = 0; i < 9; i++) g.add(box(0.03, 0.025, 0.06, G.silver, s * 0.68, 0.5 + i * 0.18, 0.44)); });
      g.add(tubeAB([-1.02, 1.25, 0.18], [1.02, 1.25, 0.18], 0.016, G.chrome)); return g; },
    barre_traction() { const g = grp(), G = gm(); [-1, 1].forEach(s => { g.add(box(0.08, 2.3, 0.08, G.black, s * 0.55, 1.15, 0)); g.add(box(0.08, 0.06, 1.1, G.black, s * 0.55, 0.03, 0)); g.add(barAB([s * 0.55, 0.06, 0.45], [s * 0.55, 0.7, 0.03], 0.05, G.black)); g.add(barAB([s * 0.55, 0.06, -0.45], [s * 0.55, 0.7, -0.03], 0.05, G.black)); });
      g.add(box(1.02, 0.06, 0.06, G.black, 0, 0.03, -0.5)); g.add(tubeAB([-0.72, 2.25, 0], [0.72, 2.25, 0], 0.02, G.chrome)); return g; },
    barres_dips() { const g = grp(), G = gm(); [-1, 1].forEach(s => { g.add(box(0.07, 0.06, 0.9, G.black, s * 0.32, 0.03, 0.05)); g.add(box(0.07, 1.22, 0.07, G.black, s * 0.32, 0.64, -0.3));
        g.add(tubeAB([s * 0.32, 1.25, -0.34], [s * 0.32, 1.25, 0.42], 0.028, G.chrome)); g.add(tubeAB([s * 0.32, 1.25, 0.12], [s * 0.32, 1.25, 0.43], 0.034, G.black)); });
      g.add(box(0.71, 0.06, 0.07, G.black, 0, 0.03, -0.36)); g.add(box(0.71, 0.07, 0.07, G.black, 0, 0.62, -0.3)); return g; },
    anneaux() { const g = grp(), G = gm(), bois = mat(C.bois, { roughness: 0.5 }); g.add(box(0.9, 0.07, 0.07, G.black, 0, 1.5, 0));
      [-1, 1].forEach(s => { g.add(box(0.035, 0.95, 0.006, G.yellow, s * 0.25, 1.0, 0)); g.add(tore(0.11, 0.017, bois, s * 0.25, 0.42, 0)); g.add(box(0.05, 0.06, 0.02, G.black, s * 0.25, 0.95, 0)); }); return g; },
    trx() { const g = grp(), G = gm(); g.add(box(0.12, 0.07, 0.07, G.black, 0, 1.5, 0)); g.add(box(0.035, 0.5, 0.006, G.yellow, 0, 1.24, 0)); g.add(box(0.06, 0.05, 0.03, G.black, 0, 0.99, 0));
      [-1, 1].forEach(s => { g.add(barAB([0, 0.98, 0], [s * 0.26, 0.42, 0], 0.016, G.yellow)); g.add(tubeAB([s * 0.26, 0.42, 0], [s * 0.18, 0.26, 0], 0.006, G.cable)); g.add(tubeAB([s * 0.26, 0.42, 0], [s * 0.34, 0.26, 0], 0.006, G.cable));
        g.add(tubeAB([s * 0.17, 0.26, 0], [s * 0.35, 0.26, 0], 0.02, G.black)); }); return g; },
    roue_abdo() { const g = grp(), G = gm(), y = 0.1; const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 30), G.rubber); w.rotation.z = Math.PI / 2; w.position.y = y; w.castShadow = true; g.add(w);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.055, 24), mat(C.rouge)); h.rotation.z = Math.PI / 2; h.position.y = y; g.add(h);
      g.add(tubeAB([-0.2, y, 0], [0.2, y, 0], 0.012, G.chrome)); [-1, 1].forEach(s => g.add(tubeAB([s * 0.1, y, 0], [s * 0.21, y, 0], 0.02, mat(C.rouge)))); g.rotation.y = 0.5; return g; },
    elastiques() { const g = grp(); [[C.rouge, 0.36, 0, 0.0, 0.02], [C.jaune, 0.3, 0.05, -0.03, 0.045], [C.bleu, 0.24, -0.04, 0.04, 0.07]].forEach(([c, R, x, z, y]) => { const t = tore(R, 0.014, mat(c, { roughness: 0.5 }), x, y, z, true); t.scale.y = 0.6; g.add(t); }); return g; },
    medecine_ball() { const g = grp(), r = 0.17; g.add(sph(r, mat(C.fonce, { roughness: 0.75 }), 0, r, 0)); const t = tore(r * 0.995, 0.02, mat(C.rouge), 0, r, 0, true); t.rotation.y = 0.2; t.rotation.z = 0.35; g.add(t); return g; },
    ballon() { const g = grp(), r = 0.32, b = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), M(0x3b82f6, { roughness: 0.35 })); b.position.y = r; g.add(b); return g; },
    box() { const g = grp(), bois = mat(C.bois, { roughness: 0.7 }), bord = mat(0xb98d5c, { roughness: 0.7 }); g.add(box(0.6, 0.5, 0.45, bois, 0, 0.25, 0));
      g.add(box(0.61, 0.02, 0.46, bord, 0, 0.5, 0)); g.add(box(0.61, 0.02, 0.46, bord, 0, 0.01, 0)); const t = cyl(0.045, 0.045, 0.02, mat(0x6b4a2b), 0, 0.3, 0.226); t.rotation.x = Math.PI / 2; g.add(t); return g; },
    corde_sauter() { const g = grp(), G = gm(); g.add(souple([[-0.3, 0.02, 0.2], [-0.42, 0.012, -0.05], [-0.15, 0.012, -0.28], [0.2, 0.012, -0.26], [0.42, 0.012, 0], [0.3, 0.02, 0.2]], 0.008, mat(C.rouge)));
      [-1, 1].forEach(s => { const h = tubeAB([s * 0.3, 0.022, 0.2], [s * 0.22, 0.022, 0.36], 0.018, G.black); g.add(h); }); return g; },
    cordes_ondul() { const g = grp(), G = gm(), m = mat(0x33363b, { roughness: 0.9 }); g.add(box(0.12, 0.28, 0.12, G.black, -0.95, 0.14, 0));
      [-1, 1].forEach(s => { const P = []; for (let i = 0; i <= 12; i++) { const x = -0.92 + i * 0.155; P.push([x, 0.03 + (i > 0 && i < 12 ? 0.07 * Math.abs(Math.sin(i * 1.05 + (s > 0 ? 0.8 : 0))) : 0.02), s * (0.03 + i * 0.012)]); }
        g.add(souple(P, 0.024, m)); const e = P[12]; g.add(tubeAB([e[0] - 0.02, e[1], e[2]], [e[0] + 0.14, e[1], e[2]], 0.028, mat(C.rouge))); }); return g; },
    rouleau() { const g = grp(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 30), M(0x2563eb, { roughness: 0.85 })); c.rotation.z = Math.PI / 2; c.position.y = 0.075; c.castShadow = true; g.add(c);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.462, 20), M(0x1e3a8a, { roughness: 0.85 })); t.rotation.z = Math.PI / 2; t.position.y = 0.075; g.add(t); g.rotation.y = 0.35; return g; },
    traineau() { const g = grp(), G = gm(); [-1, 1].forEach(s => { g.add(box(0.07, 0.05, 1.0, G.black, s * 0.26, 0.025, 0)); g.add(tubeAB([s * 0.26, 0.05, -0.42], [s * 0.26, 0.95, -0.42], 0.022, G.black)); });
      g.add(box(0.58, 0.03, 0.62, G.black, 0, 0.065, 0)); g.add(cyl(0.025, 0.025, 0.42, G.chrome, 0, 0.28, 0.05)); g.add(plateDisc(0.225, 0, 0.105, 0.05, "y")); g.add(plateDisc(0.225, 0, 0.158, 0.05, "y"));
      g.add(tubeAB([-0.26, 0.95, -0.42], [0.26, 0.95, -0.42], 0.022, G.black)); return g; },
    chaines() { const g = grp(), G = gm(), n = 15; for (let i = 0; i < n; i++) { const a = i / (n - 1), x = -0.42 + a * 0.84, z = 0.14 * Math.sin(a * Math.PI * 2);
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 16), G.grey); t.scale.x = 1.35; t.position.set(x, i % 2 ? 0.045 : 0.014, z); t.rotation.y = -Math.atan2(0.14 * 2 * Math.PI * Math.cos(a * Math.PI * 2), 0.84); if (!(i % 2)) t.rotation.x = Math.PI / 2; t.castShadow = true; g.add(t); } return g; },
    sac_frappe() { const g = grp(), G = gm(); g.add(box(0.5, 0.06, 0.08, G.black, 0, 1.75, 0)); g.add(tubeAB([0, 1.72, 0], [0, 1.52, 0], 0.01, G.chrome));
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([x, z]) => g.add(tubeAB([0, 1.52, 0], [x * 0.14, 1.3, z * 0.14], 0.008, G.chrome)));
      g.add(cyl(0.17, 0.17, 1.0, G.plate, 0, 0.8, 0, 28)); g.add(cyl(0.172, 0.172, 0.14, mat(C.rouge), 0, 0.95, 0, 28)); g.add(cyl(0.16, 0.13, 0.05, G.plate, 0, 0.28, 0, 28)); return g; },
    corde_grimper() { const g = grp(), G = gm(), m = mat(C.corde, { roughness: 0.9 }); g.add(box(0.5, 0.06, 0.08, G.black, 0, 1.75, 0)); g.add(cyl(0.032, 0.032, 1.5, m, 0, 0.98, 0));
      for (let i = 0; i < 9; i++) g.add(cyl(0.035, 0.035, 0.02, mat(0xa98558, { roughness: 0.9 }), 0, 0.3 + i * 0.16, 0)); g.add(sph(0.06, m, 0, 0.2, 0)); g.add(cyl(0.02, 0.035, 0.14, m, 0, 0.09, 0)); return g; },
    strongman() { const g = grp(), G = gm(); g.add(sph(0.23, mat(C.pierre, { roughness: 0.95 }), -0.3, 0.23, 0.1));
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.95, 26), mat(0x8a5a2b, { roughness: 0.8 })); l.rotation.z = Math.PI / 2; l.position.set(0.3, 0.13, -0.18); l.castShadow = true; g.add(l);
      [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.133, 0.133, 0.05, 26), G.black); b.rotation.z = Math.PI / 2; b.position.set(0.3 + s * 0.4, 0.13, -0.18); g.add(b); }); return g; },
    m_assiste() { const g = grp(), G = gm(); pied(g, 1.0, 1.3, G.silver); carter(g, 0, -0.45, 2.2); g.add(barAB([0, 2.25, -0.45], [0, 2.25, 0.2], 0.09, G.silver)); g.add(box(1.1, 0.08, 0.08, G.silver, 0, 2.25, 0.2));
      [-1, 1].forEach(s => { g.add(tubeAB([s * 0.55, 2.25, 0.2], [s * 0.62, 2.12, 0.42], 0.02, G.chrome)); g.add(tubeAB([s * 0.2, 2.25, 0.2], [s * 0.2, 2.2, 0.42], 0.02, G.chrome));
        g.add(barAB([s * 0.3, 0.06, -0.2], [s * 0.3, 1.25, -0.2], 0.07, G.silver)); g.add(tubeAB([s * 0.3, 1.25, -0.2], [s * 0.3, 1.25, 0.45], 0.022, G.chrome)); g.add(box(0.26, 0.04, 0.22, G.black, s * 0.36, 0.34, 0.42)); g.add(barAB([s * 0.36, 0.06, 0.42], [s * 0.36, 0.32, 0.42], 0.05, G.silver)); });
      g.add(tubeAB([0, 0.75, -0.28], [0, 0.72, 0.22], 0.035, G.silver)); g.add(rbox(0.5, 0.08, 0.24, G.red, 0, 0.78, 0.26)); return g; },
    tapis() { const g = grp(), G = gm(); g.add(rbox(0.8, 0.18, 1.9, G.black, 0, 0.12, 0.1)); g.add(box(0.62, 0.02, 1.5, G.rubber, 0, 0.22, 0.15));
      [-1, 1].forEach(s => { g.add(tubeAB([s * 0.35, 0.2, -0.8], [s * 0.35, 1.3, -0.65], 0.035, G.grey)); g.add(tubeAB([s * 0.35, 1.05, -0.68], [s * 0.35, 1.0, -0.15], 0.025, G.grey)); });
      ecran(g, 0, 1.45, -0.65, 0.7, 0.42); return g; },
    velo() { const g = grp(), G = gm(); g.add(box(0.55, 0.06, 0.08, G.black, 0, 0.03, -0.5)); g.add(box(0.55, 0.06, 0.08, G.black, 0, 0.03, 0.5)); g.add(box(0.08, 0.07, 1.0, G.grey, 0, 0.09, 0));
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 30), G.black); v.rotation.z = Math.PI / 2; v.position.set(0, 0.42, -0.3); v.castShadow = true; g.add(v);
      const v2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.11, 20), mat(C.rouge)); v2.rotation.z = Math.PI / 2; v2.position.set(0, 0.42, -0.3); g.add(v2);
      g.add(tubeAB([0, 0.12, 0.3], [0, 0.95, 0.38], 0.035, G.grey)); g.add(rbox(0.2, 0.06, 0.28, G.black, 0, 0.99, 0.4)); g.add(tubeAB([0, 0.6, -0.3], [0, 1.2, -0.42], 0.035, G.grey));
      g.add(tubeAB([-0.24, 1.2, -0.42], [0.24, 1.2, -0.42], 0.02, G.black)); [-1, 1].forEach(s => g.add(tubeAB([s * 0.24, 1.2, -0.42], [s * 0.24, 1.26, -0.3], 0.02, G.black))); ecran(g, 0, 1.33, -0.46, 0.2, 0.14);
      g.add(tubeAB([0, 0.2, 0.3], [0, 0.42, -0.1], 0.035, G.grey)); g.add(tubeAB([-0.16, 0.42, 0.02], [0.16, 0.42, 0.02], 0.014, G.chrome)); [-1, 1].forEach(s => { g.add(tubeAB([s * 0.16, 0.42, 0.02], [s * 0.16, 0.42 - s * 0.14, 0.1], 0.014, G.chrome)); g.add(box(0.1, 0.025, 0.07, G.black, s * 0.2, 0.42 - s * 0.14, 0.1)); }); return g; },
    rameur() { const g = grp(), G = gm(); g.add(box(0.5, 0.06, 0.08, G.black, 0, 0.03, -0.75)); g.add(box(0.4, 0.06, 0.08, G.black, 0, 0.03, 0.95)); g.add(barAB([0, 0.3, -0.6], [0, 0.26, 0.95], 0.07, G.silver));
      g.add(barAB([0, 0.06, 0.95], [0, 0.26, 0.95], 0.06, G.black)); g.add(barAB([0, 0.06, -0.75], [0, 0.3, -0.62], 0.06, G.black));
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 30), G.black); v.rotation.z = Math.PI / 2; v.position.set(0, 0.42, -0.72); v.castShadow = true; g.add(v);
      const v2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 24), G.grey); v2.rotation.z = Math.PI / 2; v2.position.set(0, 0.42, -0.72); g.add(v2);
      g.add(rbox(0.3, 0.05, 0.26, G.black, 0, 0.36, 0.3)); [-1, 1].forEach(s => { const p = box(0.12, 0.02, 0.28, G.black, s * 0.15, 0.36, -0.25); p.rotation.x = -0.9; g.add(p); });
      g.add(tubeAB([0, 0.6, -0.6], [0, 0.95, -0.35], 0.022, G.grey)); ecran(g, 0, 1.0, -0.33, 0.2, 0.14); g.add(tubeAB([-0.2, 0.5, -0.38], [0.2, 0.5, -0.38], 0.018, G.chrome)); return g; },
    elliptique() { const g = grp(), G = gm(); g.add(box(0.6, 0.06, 0.08, G.black, 0, 0.03, -0.7)); g.add(box(0.6, 0.06, 0.08, G.black, 0, 0.03, 0.75)); g.add(box(0.1, 0.07, 1.5, G.grey, 0, 0.09, 0));
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 30), G.black); v.rotation.z = Math.PI / 2; v.position.set(0, 0.42, -0.55); v.castShadow = true; g.add(v);
      g.add(tubeAB([0, 0.6, -0.45], [0, 1.45, -0.1], 0.04, G.grey)); ecran(g, 0, 1.55, -0.1, 0.28, 0.2);
      [-1, 1].forEach(s => { g.add(barAB([s * 0.2, 0.42 + s * 0.12, -0.5], [s * 0.2, 0.2 + s * 0.05, 0.6], 0.05, G.silver)); g.add(box(0.14, 0.03, 0.36, G.black, s * 0.2, 0.27 + s * 0.07, 0.38));
        g.add(tubeAB([s * 0.26, 0.3, 0.1 - s * 0.08], [s * 0.26, 1.55, 0.05 + s * 0.12], 0.022, G.chrome)); g.add(tubeAB([s * 0.26, 1.35, 0.06 + s * 0.1], [s * 0.26, 1.58, 0.05 + s * 0.12], 0.028, G.black)); }); return g; },
    escalier() { const g = grp(), G = gm(); g.add(box(0.8, 1.6, 0.6, G.black, 0, 0.8, -0.55)); g.add(box(0.8, 0.12, 1.2, G.black, 0, 0.06, -0.05));
      for (let i = 0; i < 6; i++) { const st = box(0.6, 0.05, 0.28, G.grey, 0, 0.25 + i * 0.22, 0.25 + i * -0.11); g.add(st); }
      [-1, 1].forEach(s => { g.add(tubeAB([s * 0.38, 0.12, 0.5], [s * 0.38, 1.9, -0.45], 0.025, G.grey)); g.add(tubeAB([s * 0.38, 0.12, 0.5], [s * 0.38, 0.12, 0.2], 0.025, G.grey)); });
      ecran(g, 0, 1.95, -0.4, 0.5, 0.32); return g; }
  };
})();
