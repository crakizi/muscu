// ===================== NOMS DES EXERCICES (31/12/2026, cahier « le nom des exercices et l'ordre des résultats », lot 1) =====================
// Un nom se comprend tout seul, sur tous les écrans : « Développé couché (haltères) », jamais « Haltères ».
// Rien n'est réécrit dans les données : les identifiants, l'historique, les programmes et les noms donnés par la personne ne bougent pas.
// Les anciens noms restent trouvables (recherche, import). Écrit à la main ; vérifié par dev/testnoms.py.

// 1. Nom complet de chaque variante de nos exercices. Son nom court reste dans EX_DB (program.js) : l'identifiant « v_… » en vient, ne jamais le changer.
const EX_NOM = {
  "v_lat_raise_cable_cable_derriere_le_dos": "Élévations latérales derrière le dos (poulie)",
  "v_lat_raise_cable_penche_vers_la_poulie_lean_away": "Élévation latérale penchée (poulie, lean-away)",
  "v_lat_raise_cable_allonge_sur_le_cote": "Élévation latérale allongé sur le côté (haltère)",
  "v_lat_raise_cable_machine_elevations_laterales": "Élévations latérales (machine)",
  "v_lat_raise_db_assis": "Élévations latérales assis (haltères)",
  "v_lat_raise_db_allonge_sur_le_cote": "Élévation latérale allongé sur le côté (haltère)",
  "v_lat_raise_db_machine_elevations_laterales": "Élévations latérales (machine)",
  "v_shoulder_press_smith_assis": "Développé épaules assis (Smith machine)",
  "v_shoulder_press_halteres_assis": "Développé épaules assis (haltères)",
  "v_shoulder_press_barre_debout_militaire": "Développé militaire debout (barre)",
  "v_shoulder_press_poulies_basses_assis": "Développé épaules assis (poulie)",
  "v_face_pull_assis_au_sol": "Face pull assis au sol (poulie)",
  "v_face_pull_oiseau_halteres_penche": "Oiseau penché (haltères)",
  "v_rear_delt_fly_unilateral": "Oiseau unilatéral (pec deck inversé)",
  "v_rear_delt_fly_oiseau_halteres_penche": "Oiseau penché (haltères)",
  "v_rear_delt_fly_oiseau_poulies_croisees": "Oiseau aux poulies croisées",
  "v_tri_oh_cable_unilateral": "Extension au-dessus de la tête unilatérale (poulie)",
  "v_tri_oh_cable_haltere_a_deux_mains": "Extension au-dessus de la tête (haltère, deux mains)",
  "v_tri_oh_cable_barre_ez_couche_skull_crusher": "Barre au front (barre EZ)",
  "v_tri_oh_cable_machine_triceps": "Extension triceps (machine)",
  "v_tri_push_uni_prise_inversee": "Extension poulie haute prise inversée",
  "v_tri_push_uni_kickback_haltere": "Kickback (haltère)",
  "v_tri_push_uni_dips_machine": "Dips (machine guidée)",
  "v_tri_push_rope_barre_en_v": "Extension poulie haute (barre en V)",
  "v_tri_push_rope_kickback_haltere": "Kickback (haltère)",
  "v_tri_push_rope_dips_machine": "Dips (machine guidée)",
  "v_dips_buste_penche": "Dips buste penché (pectoraux)",
  "v_dips_lestes": "Dips lestés",
  "v_dips_dips_machine": "Dips (machine guidée)",
  "v_dips_dips_assistes": "Dips assistés (machine)",
  "v_hammer_rope_curl_marteau_halteres": "Curl marteau (haltères)",
  "v_hammer_rope_marteau_croise": "Curl marteau croisé devant le corps (haltère)",
  "v_hammer_rope_marteau_incline": "Curl incliné marteau (haltères)",
  "v_bayesian_curl_assis_sur_un_banc": "Curl derrière le corps assis (poulie, bayesian)",
  "v_bayesian_curl_curl_face_a_la_poulie": "Curl (poulie basse, barre)",
  "v_bayesian_curl_curl_machine": "Curl (machine)",
  "v_incline_db_curl_prise_marteau_inclinee": "Curl incliné marteau (haltères)",
  "v_incline_db_curl_curl_machine": "Curl (machine)",
  "v_preacher_curl_unilateral_haltere": "Curl pupitre (haltère, un bras)",
  "v_preacher_curl_machine_pupitre": "Curl pupitre (machine)",
  "v_preacher_curl_pupitre_a_la_poulie": "Curl pupitre (poulie)",
  "v_cable_crunch_avec_rotation": "Crunch avec rotation (poulie haute)",
  "v_cable_crunch_crunch_machine": "Crunch (machine)",
  "v_cable_crunch_crunch_leste_au_sol": "Crunch lesté (disque)",
  "v_incline_press_machine_smith_incline": "Développé incliné (Smith machine)",
  "v_incline_press_machine_barre_inclinee": "Développé incliné (barre)",
  "v_incline_press_machine_developpe_incline_poulie": "Développé incliné (poulie)",
  "v_bench_press_halteres": "Développé couché (haltères)",
  "v_bench_press_prise_serree": "Développé couché prise serrée (barre)",
  "v_bench_press_smith": "Développé couché (Smith machine)",
  "v_bench_press_developpe_poulie_debout": "Chest press debout (poulie)",
  "v_db_incline_press_prise_neutre": "Développé incliné prise neutre (haltères)",
  "v_db_incline_press_developpe_incline_poulie": "Développé incliné (poulie)",
  "v_chest_press_unilateral": "Chest press unilatérale (machine)",
  "v_chest_press_halteres": "Développé couché (haltères)",
  "v_chest_press_developpe_poulie_debout": "Chest press debout (poulie)",
  "v_pec_fly_machine_poulies_vis_a_vis": "Écarté à la poulie vis-à-vis (poulies à mi-hauteur)",
  "v_pec_fly_machine_poulies_basses_vers_le_haut": "Écarté à la poulie vis-à-vis (poulies basses)",
  "v_pec_fly_machine_ecarte_halteres_couche": "Écarté couché (haltères)",
  "v_lat_pulldown_pron_prise_neutre_serree": "Tirage vertical prise serrée neutre (poulie, triangle)",
  "v_lat_pulldown_pron_un_bras": "Tirage vertical unilatéral (poulie)",
  "v_lat_pulldown_pron_bras_tendus_pull_over": "Tirage bras tendus (poulie, barre)",
  "v_lat_pulldown_pron_tirage_convergent": "Tirage vertical (machine guidée)",
  "v_pull_up_chin_up_supination": "Tractions supination (chin-up)",
  "v_pull_up_lestees": "Tractions lestées",
  "v_pull_up_tractions_assistees": "Tractions assistées (machine)",
  "v_row_neutral_close_unilateral": "Tirage horizontal unilatéral (poulie basse)",
  "v_row_neutral_close_rowing_barre_penche": "Rowing penché (barre, pronation)",
  "v_row_neutral_close_machine_appui_poitrine": "Rowing assis (machine guidée, poitrine appuyée)",
  "v_row_pron_wide_rowing_barre_prise_large": "Rowing penché prise large (barre)",
  "v_row_pron_wide_t_bar_avec_appui": "Rowing T-bar poitrine appuyée (machine)",
  "v_db_row_allonge_sur_banc_incline": "Rowing poitrine appuyée sur banc incliné (haltères)",
  "v_db_row_unilateral_poulie": "Tirage horizontal unilatéral (poulie basse)",
  "v_db_row_machine_appui_poitrine": "Rowing assis (machine guidée, poitrine appuyée)",
  "v_shrug_barre": "Shrug (barre)",
  "v_shrug_machine_smith": "Shrug (Smith machine)",
  "v_shrug_poulies_basses": "Shrug (poulie basse)",
  "v_squat_front_squat": "Front squat (barre)",
  "v_squat_goblet_squat": "Squat goblet (haltère)",
  "v_squat_smith": "Squat (Smith machine)",
  "v_leg_press_pieds_hauts_et_larges": "Presse à cuisses pieds hauts (fessiers, ischios)",
  "v_leg_press_pieds_bas_et_serres": "Presse à cuisses pieds serrés",
  "v_hack_squat_pieds_serres": "Hack squat pieds serrés (machine)",
  "v_leg_ext_unilateral": "Leg extension unilatéral (machine)",
  "v_leg_ext_buste_penche_en_arriere": "Leg extension buste en arrière (machine)",
  "v_leg_ext_poulie_basse_a_la_cheville": "Leg extension (poulie, cheville)",
  "v_bulgarian_au_smith": "Fente bulgare (Smith machine)",
  "v_lunges_fentes_arriere": "Fentes arrière (haltères)",
  "v_lunges_fentes_marchees": "Fentes marchées (barre)",
  "v_lunges_fente_au_smith": "Fentes (Smith machine)",
  "v_rdl_halteres": "Soulevé de terre roumain (haltères)",
  "v_rdl_smith": "Soulevé de terre roumain (Smith machine)",
  "v_rdl_pull_through": "Pull-through (poulie basse, corde)",
  "v_seated_leg_curl_buste_penche_en_avant": "Leg curl assis buste en avant (machine)",
  "v_seated_leg_curl_leg_curl_sur_ballon": "Leg curl sur Swiss ball",
  "v_lying_leg_curl_debout_unilateral": "Leg curl debout unilatéral (machine)",
  "v_lying_leg_curl_leg_curl_sur_ballon": "Leg curl sur Swiss ball",
  "v_hip_thrust_glute_bridge_au_sol": "Pont fessier (barre)",
  "v_hip_thrust_unilateral": "Hip thrust unilatéral",
  "v_hip_thrust_machine_hip_thrust": "Hip thrust (machine)",
  "v_hip_thrust_pull_through": "Pull-through (poulie basse, corde)",
  "v_adductor_machine_poulie_basse_a_la_cheville": "Adduction debout (poulie, cheville)",
  "v_adductor_machine_copenhagen_plank": "Copenhagen plank",
  "v_abductor_machine_buste_penche_en_avant": "Abduction assise buste penché (machine)",
  "v_abductor_machine_poulie_basse_debout": "Abduction debout (poulie, cheville)",
  "v_abductor_machine_elastique_aux_genoux": "Abduction (élastique aux genoux)",
  "v_calf_standing_presse_a_cuisses": "Mollets à la presse à cuisses",
  "v_calf_standing_une_jambe_sur_une_marche": "Mollets debout sur une jambe (marche)",
  "v_calf_seated_haltere_sur_le_genou": "Mollets assis sur une jambe (haltère sur le genou)",
  "v_back_ext_reverse_hyper": "Reverse hyperextension (machine)",
  "v_back_ext_good_morning": "Good morning (barre)",
  "v_back_ext_pull_through": "Pull-through (poulie basse, corde)",
  // pas des variantes : la fiche du catalogue ne donne pas le bon nom
  "chest_press": "Chest press (machine)",
  "f_Air_Bike": "Crunch bicyclette"
};
// Les autres exercices prennent le nom de leur fiche du catalogue, sauf ceux-ci : nom simple gardé, ou fiche d'un mouvement un peu différent.
const EX_NOM_GARDE = new Set(["dips", "pull_up", "f_Spider_Curl", "f_Calf_Raise_On_A_Dumbbell", "f_Lying_Cable_Curl", "f_Squat_with_Bands", "f_Deadlift_with_Bands", "f_Rope_Climb", "f_Hanging_Leg_Raise"]);

// 2. Le même exercice sous plusieurs identifiants (chaque groupe vérifié un par un) : une seule ligne dans les listes, rien n'est fusionné.
const EX_MEME = [
  ["f_cat_elevations_laterales_derriere_le_dos_poulie", "v_lat_raise_cable_cable_derriere_le_dos"],
  ["f_cat_elevations_laterales_assis_halteres", "v_lat_raise_db_assis"],
  ["v_lat_raise_cable_allonge_sur_le_cote", "v_lat_raise_db_allonge_sur_le_cote"],
  ["v_lat_raise_cable_machine_elevations_laterales", "v_lat_raise_db_machine_elevations_laterales"],
  ["f_Seated_Dumbbell_Press", "v_shoulder_press_halteres_assis"],
  ["f_Standing_Military_Press", "v_shoulder_press_barre_debout_militaire"],
  ["rear_delt_fly", "v_rear_delt_fly_unilateral"],
  ["v_face_pull_oiseau_halteres_penche", "v_rear_delt_fly_oiseau_halteres_penche"],
  ["f_cat_extension_au_dessus_de_la_tete_unilaterale_poulie", "v_tri_oh_cable_unilateral"],
  ["f_cat_extension_au_dessus_de_la_tete_haltere_deux_mains", "v_tri_oh_cable_haltere_a_deux_mains"],
  ["f_cat_barre_au_front_barre_ez", "v_tri_oh_cable_barre_ez_couche_skull_crusher"],
  ["f_cat_extension_poulie_haute_barre_en_v", "v_tri_push_rope_barre_en_v"],
  ["v_tri_push_rope_kickback_haltere", "v_tri_push_uni_kickback_haltere"],
  ["v_dips_dips_machine", "v_tri_push_rope_dips_machine", "v_tri_push_uni_dips_machine"],
  ["f_cat_dips_assistes_machine", "v_dips_dips_assistes"],
  ["f_cat_curl_poulie_basse_barre", "v_bayesian_curl_curl_face_a_la_poulie"],
  ["v_hammer_rope_marteau_incline", "v_incline_db_curl_prise_marteau_inclinee"],
  ["v_bayesian_curl_curl_machine", "v_incline_db_curl_curl_machine"],
  ["f_Incline_Dumbbell_Bench_With_Palms_Facing_In", "v_db_incline_press_prise_neutre"],
  ["v_db_incline_press_developpe_incline_poulie", "v_incline_press_machine_developpe_incline_poulie"],
  ["f_cat_chest_press_unilaterale_machine", "v_chest_press_unilateral"],
  ["v_bench_press_halteres", "v_chest_press_halteres"],
  ["v_bench_press_developpe_poulie_debout", "v_chest_press_developpe_poulie_debout"],
  ["f_cat_ecarte_a_la_poulie_vis_a_vis_poulies_a_mi_hauteur", "v_pec_fly_machine_poulies_vis_a_vis"],
  ["f_cat_ecarte_a_la_poulie_vis_a_vis_poulies_basses", "v_pec_fly_machine_poulies_basses_vers_le_haut"],
  ["f_cat_tirage_vertical_prise_serree_neutre_poulie_triangle", "v_lat_pulldown_pron_prise_neutre_serree"],
  ["f_cat_tirage_bras_tendus_poulie_barre", "v_lat_pulldown_pron_bras_tendus_pull_over"],
  ["f_Weighted_Pull_Ups", "v_pull_up_lestees"],
  ["f_cat_tractions_assistees_machine", "v_pull_up_tractions_assistees"],
  ["f_cat_tirage_horizontal_unilateral_poulie_basse", "v_db_row_unilateral_poulie", "v_row_neutral_close_unilateral"],
  ["f_cat_rowing_assis_machine_guidee_poitrine_appuyee", "v_db_row_machine_appui_poitrine", "v_row_neutral_close_machine_appui_poitrine"],
  ["f_cat_rowing_penche_prise_large_barre", "v_row_pron_wide_rowing_barre_prise_large"],
  ["f_cat_rowing_t_bar_poitrine_appuyee_machine", "v_row_pron_wide_t_bar_avec_appui"],
  ["f_cat_rowing_poitrine_appuyee_sur_banc_incline_halteres", "v_db_row_allonge_sur_banc_incline"],
  ["f_cat_squat_goblet_haltere", "v_squat_goblet_squat"],
  ["f_cat_presse_a_cuisses_pieds_hauts_fessiers_ischios", "v_leg_press_pieds_hauts_et_larges"],
  ["f_cat_pull_through_poulie_basse_corde", "v_back_ext_pull_through", "v_hip_thrust_pull_through", "v_rdl_pull_through"],
  ["f_cat_leg_curl_sur_swiss_ball", "v_lying_leg_curl_leg_curl_sur_ballon", "v_seated_leg_curl_leg_curl_sur_ballon"],
  ["f_Cable_Hip_Adduction", "v_adductor_machine_poulie_basse_a_la_cheville"],
  ["f_cat_abduction_assise_buste_penche_machine", "v_abductor_machine_buste_penche_en_avant"],
  ["f_cat_abduction_debout_poulie_cheville", "v_abductor_machine_poulie_basse_debout"],
  ["f_cat_mollets_a_la_presse_a_cuisses", "v_calf_standing_presse_a_cuisses"],
  ["f_Good_Morning", "v_back_ext_good_morning"],
  ["f_Svend_Press", "f_cat_svend_press_disque"],
  ["f_Air_Bike", "f_cat_crunch_bicyclette"]
];

// 3. Le mouvement de base de chaque famille : ce qu'on veut trouver en premier en tapant le nom de la famille, dans toutes les langues
// (sans accents ni majuscules, « ü » écrit « u »). Un seul exercice par famille.
const EX_BASE = {
  "bench_press": "developpe couche, bench press, bench, press de banca, press banca, bankdrucken, panca piana, supino, supino reto",
  "squat": "squat, squats, back squat, sentadilla, sentadillas, kniebeuge, kniebeugen, agachamento, agachamentos",
  "f_Barbell_Deadlift": "souleve de terre, deadlift, deadlifts, peso muerto, kreuzheben, stacco, stacchi, stacco da terra, levantamento terra",
  "rdl": "souleve de terre roumain, romanian deadlift, peso muerto rumano, rumanisches kreuzheben, stacco rumeno, levantamento terra romeno, stiff",
  "f_Barbell_Curl": "curl, curls, curl biceps, biceps curl, bicep curl, curl de biceps, bizepscurl, bizepscurls, curl bicipiti, rosca, rosca direta",
  "v_hammer_rope_curl_marteau_halteres": "curl marteau, hammer curl, hammer curls, curl martillo, hammercurl, hammercurls, curl a martello, rosca martelo",
  "lat_pulldown_pron": "tirage, tirage vertical, tirage poitrine, lat pulldown, pulldown, jalon, jalon al pecho, latzug, latziehen, lat machine, puxada, puxada frontal",
  "v_row_neutral_close_rowing_barre_penche": "rowing, rowing barre, row, rows, barbell row, bent over row, remo, rudern, rematore, remada, remada curvada",
  "row_neutral_close": "tirage horizontal, seated row, cable row, remo sentado, kabelrudern, pulley, remada baixa, remada sentada",
  "lat_raise_db": "elevation laterale, elevations laterales, lateral raise, lateral raises, side raise, elevacion lateral, elevaciones laterales, seitheben, alzata laterale, alzate laterali, elevacao lateral",
  "f_Standing_Military_Press": "developpe militaire, military press, overhead press, press militar, militardrucken, lento avanti, desenvolvimento militar",
  "f_Seated_Dumbbell_Press": "developpe epaules, shoulder press, press de hombros, press de hombro, schulterdrucken, spinte per le spalle, desenvolvimento, desenvolvimento de ombros",
  "f_Pushups": "pompe, pompes, push up, push ups, pushup, pushups, press up, press ups, flexiones, flexiones de brazos, lagartijas, liegestutz, liegestutze, piegamenti, flexao, flexoes, flexao de braco",
  "dips": "dip, dips, fondos, fondos en paralelas, parallele, mergulho, mergulhos, paralelas",
  "leg_press": "presse, presse a cuisses, leg press, prensa, prensa de piernas, prensa de pierna, beinpresse, pressa, pressa per le gambe",
  "leg_ext": "leg extension, leg extensions, extension de cuadriceps, extensiones de cuadriceps, beinstrecker, cadeira extensora, extensora",
  "hip_thrust": "hip thrust, hip thrusts, empuje de cadera, elevacao pelvica",
  "pull_up": "traction, tractions, pull up, pull ups, pullup, pullups, dominada, dominadas, klimmzug, klimmzuge, trazione, trazioni, barra fixa",
  "lunges": "fente, fentes, lunge, lunges, zancada, zancadas, desplante, desplantes, ausfallschritt, ausfallschritte, affondo, affondi, afundo, passada",
  "f_Crunches": "crunch, crunches, abdominal, abdominales",
  "calf_standing": "mollet, mollets, calf, calves, calf raise, calf raises, gemelo, gemelos, pantorrilla, pantorrillas, waden, wadenheben, polpaccio, polpacci, panturrilha, panturrilhas",
  "f_Plank": "gainage, planche, plank, planks, plancha, unterarmstutz, prancha",
  "seated_leg_curl": "leg curl, leg curls, curl femoral, beinbeuger, beincurl, beincurls, mesa flexora, cadeira flexora",
  "shrug": "shrug, shrugs, haussement d epaules, encogimiento, encogimientos, encogimientos de hombros, schulterheben, scrollata, scrollate, encolhimento, encolhimento de ombros",
  "bulgarian": "fente bulgare, squat bulgare, bulgarian split squat, bulgarian, sentadilla bulgara, bulgarische kniebeuge, affondo bulgaro, squat bulgaro, agachamento bulgaro",
  "hack_squat": "hack squat, hack",
  "f_cat_ecarte_a_la_poulie_vis_a_vis_poulies_a_mi_hauteur": "ecarte poulie, ecarte a la poulie, vis a vis, cable fly, cable flyes, cable crossover, crossover, cruce de poleas, aperturas en polea, fliegende am kabelzug, kabelzug fliegende, croci ai cavi, crucifixo na polia, cross over",
  "pec_fly_machine": "ecarte, ecartes, pec fly, pec deck, butterfly, fly, flyes, aperturas, fliegende, croci, crucifixo, voador, peck deck",
  "db_incline_press": "developpe incline, incline press, incline bench press, incline bench, press inclinado, press de banca inclinado, schragbankdrucken, panca inclinata, supino inclinado",
  "chest_press": "chest press, press de pecho, brustpresse",
  "face_pull": "face pull, face pulls",
  "f_cat_extension_poulie_haute_barre_droite": "extension triceps, triceps pushdown, pushdown, pushdowns, extension de triceps, trizepsdrucken, triceps na polia, triceps pulley, spinte in basso",
  "preacher_curl": "curl pupitre, preacher curl, curl predicador, scottcurl, scottcurls, curl alla panca scott, rosca scott",
  "f_Front_Dumbbell_Raise": "elevation frontale, elevations frontales, front raise, front raises, elevacion frontal, elevaciones frontales, frontheben, alzate frontali, elevacao frontal",
  "f_Upright_Barbell_Row": "rowing menton, upright row, remo al menton, aufrechtes rudern, tirate al mento, remada alta",
  "abductor_machine": "abduction, abducteurs, hip abduction, abductor, abductores, abduktion, abduktoren, abduttori, abdutora, cadeira abdutora",
  "adductor_machine": "adduction, adducteurs, hip adduction, adductor, aductores, adduktion, adduktoren, adduttori, adutora, cadeira adutora",
  "back_ext": "extension lombaire, lombaires, back extension, hyperextension, hiperextension, extension lumbar, ruckenstrecker, iperestensione, extensao lombar",
  "f_Good_Morning": "good morning, buenos dias",
  "f_Butt_Lift_Bridge": "pont fessier, glute bridge, puente de gluteos, gluteusbrucke, ponte per i glutei, ponte de gluteos",
  "f_Hanging_Leg_Raise": "releve de jambes, leg raise, leg raises, elevacion de piernas, elevaciones de piernas, beinheben, sollevamento gambe, elevacao de pernas",
  "f_cat_swing_a_deux_mains_kettlebell": "swing, swings, kettlebell swing"
};

// ---------- au chargement : nouveaux noms de nos exercices et du catalogue ----------
// anc = anciens noms (recherche et import). Sans effet la 2e fois.
function exNomsLoad() {
  Object.values(EX).forEach(x => { if (x.anc) return;
    const n = EX_NOM[x.id] || (!EX_NOM_GARDE.has(x.id) && x.fiche && x.fiche.nom) || x.name;
    if (n !== x.name) { x.anc = [x.name]; x.name = n; } });
}
if (typeof EX === "object") exNomsLoad();

// l'identifiant d'une variante vient de son nom court (varKey, program.js) : si le nom enregistré le redonne, la personne ne l'a pas changé
const exNomId = x => ("v_" + x.parent + "_" + exNorm(x.name).replace(/ /g, "_").slice(0, 40));
// variante déjà prise : on montre son nom complet sans toucher à ce qui est enregistré. Un nom changé par la personne reste le sien.
const EX_VU = new WeakMap();
function exNomme(x) {
  if (!x || !x.parent || !EX_NOM[x.id] || exNomId(x) !== x.id) return x;
  let y = EX_VU.get(x); if (!y) { y = Object.assign({}, x, { name: EX_NOM[x.id], anc: [x.name] }); EX_VU.set(x, y); }
  return y;
}

// Les calculs qui lisent le matériel dans le nom (barre, disques, poids à une ou deux mains, repos, mesure) gardent l'ancien nom :
// renommer un exercice ne change donc aucun poids conseillé ni aucun repos.
const exNomCalc = x => (x && x.anc && x.anc[0]) || (x && x.name) || "";

// ---------- le même exercice sous plusieurs identifiants ----------
const EX_JUM = EX_MEME.reduce((o, g) => { g.forEach(id => { o[id] = g; }); return o; }, {});
const exJumeaux = id => EX_JUM[id] || [id];
// import : l'exercice que la personne a déjà fait, plutôt que son double jamais fait
const exJumeauFait = (id, stats) => { const g = exJumeaux(id); return stats[id] || g.length < 2 ? id : g.filter(k => stats[k]).sort((a, b) => stats[b].n - stats[a].n)[0] || id; };
// fiche du catalogue d'un exercice, sinon celle de son double (même mouvement, même matériel)
const exFicheMeme = id => exFicheOf(id) || exJumeaux(id).map(k => exFicheOf(k)).find(Boolean) || null;

// ---------- ce que la recherche a besoin de savoir en plus, sur la liste de exPickItems ----------
// tr : nom affiché dans la langue ; mots : anciens noms et noms des doubles (recherche seulement) ; fam : famille ; base : mots de la famille ;
// mus : ses muscles (groupe et partie), en français et dans la langue ;
// meme : clé du groupe de doubles, prem = celui qu'on montre (photo et mannequin d'abord) ; eqn : le matériel est déjà dans le nom
const EX_EQ_NOM = { poulie: /poulie/, halteres: /haltere/, machine: /machine/, barre: /\bbarre/, corps: /poids du corps/, kettlebell: /kettlebell/, elastique: /elastique/ };
function exPickPlus(items) {
  const by = {}, C = typeof EX_CAT !== "undefined" ? EX_CAT : {}, tr = typeof I18N !== "undefined" && I18N.chain.length ? s => (I18N.chain.find(d => d[s]) || {})[s] || s : null;
  items.forEach(x => { by[x.id] = x; x.fam = (EX[x.id] && EX[x.id].fam) || (C[x.id] && C[x.id][0]) || null;
    if (tr) { x.tr = tr(x.name); const a = exAltNames(x.name).filter(n => n !== x.tr); if (a.length) x.alt = a; }
    const rx = EX_EQ_NOM[exEqOf(x)]; x.eqn = !!rx && rx.test(exNorm(x.name));
    const mu = [...new Set(x.prim.flatMap(m => [MUSCLES[m] && MUSCLES[m][1]].concat(EX_GROUPS.filter(k => k.muscles.includes(m)).map(k => k.label))).filter(Boolean))];
    x.mus = tr ? [...new Set(mu.concat(mu.map(tr)))] : mu;
    if (EX_BASE[x.id]) x.base = EX_BASE[x.id].split(", "); });
  const cu = typeof customEx === "function" ? customEx() : {}; // une variante déjà ajoutée par la personne passe devant son double
  EX_MEME.forEach((g, i) => {
    const l = g.map(id => by[id]).filter(x => x && (!x.va || x.name === EX_NOM[x.id])); if (!l.length) return; // variante au nom changé par la personne : sa propre ligne
    const avec = l.find(x => typeof x.pop === "number"), fam = l.map(x => x.fam).find(Boolean) || null, base = l.map(x => x.base).find(Boolean);
    const mots = [...new Set(l.flatMap(x => [x.name].concat(x.anc || [], x.en, x.syn)))];
    if (avec) l.forEach(x => { if (typeof x.pop !== "number") { x.pop = avec.pop; x.popNiv = avec.popNiv; x.rub = x.rub || avec.rub; x.lieux = x.lieux || avec.lieux; } });
    const pris = x => (cu[x.id] ? 4 : 0), prem = l.slice().sort((a, b) => pris(b) - pris(a) + (b.anim ? 2 : 0) + (b.img ? 1 : 0) - (a.anim ? 2 : 0) - (a.img ? 1 : 0) || g.indexOf(a.id) - g.indexOf(b.id))[0];
    l.forEach(x => { x.meme = i + 1; x.prem = x === prem; x.fam = x.fam || fam; if (base) x.base = base; x.mots = mots; });
  });
  items.forEach(x => { if (!x.mots && x.anc) x.mots = x.anc; });
  return items;
}
