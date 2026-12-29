// Fiche exercice › Instructions (idée d'une autre appli « How to », à notre sauce, maquettes validées par Vuthy le 06/12) :
// « Erreurs fréquentes » et « Pourquoi ça marche » des exercices principaux. Il n'y a aucune autre source de ces textes
// dans l'app : sans entrée ici, l'écran n'affiche PAS ces sections (jamais de contenu inventé à l'écran).
// Règles d'écriture : français simple, prudent, pas de chiffre inventé ; une étude seulement si elle est sûre
// (mêmes références que les notes de dev/src/data.js : Maeo 2021 leg curl assis, Maeo 2023 triceps au-dessus de la tête).
// Consignes « Étapes » : ailleurs (EX_CUES de l'app web, champ cues de la fiche).
//
// vars = variantes (clés « v_<origine>_<nom> » de l'app web) qui reprennent ces textes. Liste fermée, choisie une par une :
// une variante trop différente (ex. « Curl face à la poulie » pour le Bayesian curl, bras devant) n'hérite de rien,
// pour ne jamais afficher une explication fausse.
export type ExTips = { err: string[]; why: string; vars?: string[] };

export const EX_TIPS: Record<string, ExTips> = {
  // ── Pectoraux
  bench_press: {
    err: [
      'Décoller les fesses du banc pour pousser plus lourd',
      'Relâcher les omoplates : les épaules partent vers l’avant et prennent une partie du travail',
      'Faire rebondir la charge en bas au lieu de contrôler la descente',
      'Coudes écartés à angle droit du buste : moins confortable pour les épaules',
    ],
    why: 'L’exercice de base des pectoraux : les pecs, l’avant des épaules et les triceps poussent ensemble. On peut y charger lourd et monter par petits paliers, donc il est facile de voir ses progrès.',
    vars: ['v_bench_press_halteres', 'v_bench_press_smith'],
  },
  incline_press_machine: {
    err: [
      'Siège mal réglé : les poignées doivent arriver à hauteur du haut des pecs',
      'Décoller les épaules du dossier en poussant',
      'Descendre à peine : les pecs ne s’étirent pas',
    ],
    why: 'Le banc incliné met l’accent sur le haut des pectoraux. La machine guide le geste : on peut aller près de l’échec sans risque de perdre la charge.',
  },
  pec_fly_machine: {
    err: [
      'Plier les coudes de plus en plus : ça devient un développé',
      'Ouvrir si loin que l’avant de l’épaule force',
      'Laisser les bras s’ouvrir d’un coup au lieu de freiner',
    ],
    why: 'Les bras se ferment sans que les triceps aident : les pectoraux travaillent presque seuls. Pratique après les développés pour finir les pecs.',
  },

  // ── Dos
  pull_up: {
    err: [
      'Se balancer ou donner des coups de jambes',
      'Ne pas tendre les bras en bas : demi-tractions',
      'Tendre le cou vers la barre pour gagner les derniers centimètres',
    ],
    why: 'Tu soulèves ton propre poids : le grand dorsal surtout, avec les biceps et le bas des trapèzes. Quand les reps deviennent faciles, on ajoute du lest pour continuer à progresser.',
    vars: ['v_pull_up_chin_up_supination', 'v_pull_up_lestees'],
  },
  lat_pulldown_pron: {
    err: [
      'Se pencher loin en arrière et tirer avec l’élan du buste',
      'Remonter à moitié : le dos ne s’étire pas en haut',
      'Hausser les épaules au lieu de les garder basses',
    ],
    why: 'Le même travail que les tractions (grand dorsal surtout, biceps en renfort), mais avec une charge réglable : pratique quand les tractions sont encore trop dures, ou pour faire plus de reps.',
    vars: ['v_lat_pulldown_pron_prise_neutre_serree', 'v_lat_pulldown_pron_un_bras'],
  },
  row_neutral_close: {
    err: [
      'Se balancer d’avant en arrière avec le buste pour tirer',
      'Hausser les épaules en tirant',
      'Ne pas laisser les bras se tendre au retour : le dos ne s’étire pas',
    ],
    why: 'Coudes près du corps, c’est surtout le grand dorsal qui tire, avec le milieu du dos. Le siège et l’appui des pieds gardent le corps stable.',
  },
  db_row: {
    err: [
      'Tourner le buste pour faire monter l’haltère',
      'Arrondir le dos',
      'Ne pas laisser le bras se tendre en bas : le dos ne s’étire pas',
    ],
    why: 'Avec un appui sur le banc, le dos reste stable et chaque côté travaille seul : pratique pour corriger une différence entre les deux côtés. Il vise surtout le grand dorsal et le milieu du dos.',
  },

  // ── Épaules
  shoulder_press: {
    err: [
      'Cambrer fort le bas du dos pour pousser',
      'Descendre à peine : les épaules ne travaillent que sur une partie du mouvement',
      'Écarter complètement les coudes sur les côtés : moins confortable pour les épaules',
    ],
    why: 'Il travaille surtout l’avant des épaules, avec les triceps et un peu le côté de l’épaule. On y pousse plus lourd que sur les élévations : c’est un exercice de base pour les épaules.',
    vars: ['v_shoulder_press_smith_assis', 'v_shoulder_press_halteres_assis', 'v_shoulder_press_barre_debout_militaire'],
  },
  lat_raise_cable: {
    err: [
      'Donner de l’élan avec le buste',
      'Hausser l’épaule vers l’oreille : le trapèze prend le relais',
      'Charger trop lourd : le mouvement devient court et saccadé',
      'Laisser retomber le bras au lieu de freiner la descente',
    ],
    why: 'La poulie garde de la tension sur le côté de l’épaule (deltoïde moyen) même en bas du mouvement, là où les haltères n’en donnent presque pas. C’est ce muscle qui donne de la largeur aux épaules.',
    vars: ['v_lat_raise_cable_cable_derriere_le_dos', 'v_lat_raise_cable_penche_vers_la_poulie_lean_away'],
  },
  lat_raise_db: {
    err: [
      'Balancer le buste pour faire monter les haltères',
      'Hausser les épaules vers les oreilles : les trapèzes prennent le relais',
      'Charger trop lourd : l’amplitude raccourcit',
      'Laisser tomber les haltères à la descente',
    ],
    why: 'Il vise le côté de l’épaule (deltoïde moyen), qui donne de la largeur au haut du corps. C’est un petit muscle : une charge légère bien contrôlée le fait mieux travailler que de l’élan.',
    vars: ['v_lat_raise_db_assis'],
  },
  rear_delt_fly: {
    err: [
      'Serrer les omoplates à fond : ce sont alors les trapèzes qui travaillent',
      'Plier les coudes de plus en plus pour tirer plus lourd',
      'Charger trop lourd et raccourcir le mouvement',
    ],
    why: 'Il isole l’arrière de l’épaule (deltoïde postérieur), que les développés font peu travailler.',
  },

  // ── Bras
  tri_oh_cable: {
    err: [
      'Écarter les coudes en tendant les bras',
      'Laisser les coudes partir vers l’avant : les épaules aident',
      'Ne pas descendre les mains assez bas derrière la tête',
      'Cambrer le dos pour finir la rep',
    ],
    why: 'Bras au-dessus de la tête, le chef long du triceps est étiré. Une étude (Maeo et al., 2023) a trouvé plus de prise de muscle sur le triceps avec les extensions au-dessus de la tête qu’avec les extensions vers le bas (pushdown).',
    vars: ['v_tri_oh_cable_unilateral', 'v_tri_oh_cable_haltere_a_deux_mains'],
  },
  tri_push_uni: {
    err: [
      'Coude qui avance ou s’écarte du corps',
      'Se pencher sur la poignée pour pousser avec le poids du corps',
      'Ne pas tendre complètement le bras en bas',
    ],
    why: 'Bras le long du corps, l’accent est mis sur les chefs latéral et médial du triceps. Un bras à la fois, on se concentre mieux sur chaque côté. C’est le complément de l’extension au-dessus de la tête.',
  },
  bayesian_curl: {
    err: [
      'Ramener le coude vers l’avant en montant : on perd l’étirement',
      'Se placer trop près de la poulie : le bras n’est plus tiré derrière le corps',
      'Remonter avec l’élan du buste',
    ],
    why: 'Coude derrière le corps, le biceps travaille en position étirée, ce qui semble favorable à la prise de muscle d’après les études récentes. Viser le chef long en particulier est logique, mais peu prouvé.',
    vars: ['v_bayesian_curl_assis_sur_un_banc'],
  },
  hammer_rope: {
    err: [
      'Avancer les coudes en montant',
      'Balancer le buste pour faire monter la charge',
      'Ne pas redescendre jusqu’à tendre le bras',
    ],
    why: 'La prise neutre (pouces vers le haut) fait plus travailler le brachial (sous le biceps) et le brachio-radial (avant-bras) qu’un curl classique.',
    vars: ['v_hammer_rope_curl_marteau_halteres', 'v_hammer_rope_marteau_croise', 'v_hammer_rope_marteau_incline'],
  },

  // ── Abdos
  cable_crunch: {
    err: [
      'Tirer avec les bras au lieu d’enrouler le dos',
      'Bouger les hanches (s’asseoir sur les talons) au lieu d’enrouler la colonne',
      'Remonter d’un coup sans contrôler',
    ],
    why: 'Les abdos servent à enrouler la colonne : c’est exactement le mouvement demandé ici. Avec une charge réglable, on progresse en charge comme pour les autres muscles, pas seulement en ajoutant des reps.',
    vars: ['v_cable_crunch_avec_rotation', 'v_cable_crunch_crunch_machine'],
  },

  // ── Jambes
  squat: {
    err: [
      'Genoux qui rentrent vers l’intérieur en remontant',
      'Talons qui décollent du sol',
      'Dos qui s’arrondit en bas du mouvement',
      'Descendre à peine pour pouvoir charger plus lourd',
    ],
    why: 'Un exercice complet du bas du corps : quadriceps et fessiers surtout, avec les adducteurs et le gainage du tronc. Descendre bas fait davantage travailler les fessiers et les adducteurs qu’un demi-squat.',
    vars: ['v_squat_front_squat', 'v_squat_goblet_squat'],
  },
  leg_press: {
    err: [
      'Descendre si bas que le bas du dos se décolle du dossier',
      'Verrouiller les genoux en haut',
      'Genoux qui rentrent vers l’intérieur',
      'Descendre à peine pour charger très lourd',
    ],
    why: 'Le dos est calé : les quadriceps et les fessiers travaillent lourd sans avoir à garder l’équilibre ni à porter la charge sur le dos. Pratique pour aller près de l’échec en sécurité.',
    vars: ['v_leg_press_pieds_hauts_et_larges', 'v_leg_press_pieds_bas_et_serres'],
  },
  rdl: {
    err: [
      'Arrondir le bas du dos pour descendre plus bas',
      'Plier de plus en plus les genoux : les cuisses prennent le relais et les ischios s’étirent moins',
      'Laisser la charge s’éloigner des jambes',
    ],
    why: 'Il fait travailler l’arrière des cuisses (ischios) et les fessiers en position étirée, par un mouvement de la hanche, genoux presque fixes. Il complète bien le leg curl, qui fait travailler les ischios par le genou.',
    vars: ['v_rdl_halteres', 'v_rdl_smith'],
  },
  Barbell_Deadlift: {
    err: [
      'Dos qui s’arrondit, surtout en fin de série quand la fatigue arrive',
      'Barre qui s’éloigne des jambes',
      'Hanches qui montent avant les épaules au départ : le bas du dos force davantage',
      'Se pencher en arrière en haut du mouvement',
    ],
    why: 'Il fait travailler presque tout le corps en même temps : fessiers, ischios, muscles du dos, trapèzes et avant-bras (la prise). C’est en général l’exercice où l’on soulève le plus lourd, mais il fatigue beaucoup : mieux vaut garder des reps en réserve que forcer jusqu’à l’échec.',
  },
  hip_thrust: {
    err: [
      'Cambrer le bas du dos en haut au lieu de serrer les fessiers',
      'Pieds trop près ou trop loin : en haut, les tibias doivent être à peu près verticaux',
      'Ne pas monter jusqu’à l’alignement épaules-hanches-genoux',
    ],
    why: 'La charge pèse le plus sur les fessiers en haut du mouvement, hanche tendue. Il complète bien le squat ou le soulevé roumain, qui les font surtout travailler en bas, en étirement.',
    vars: ['v_hip_thrust_glute_bridge_au_sol', 'v_hip_thrust_unilateral', 'v_hip_thrust_machine_hip_thrust'],
  },
  seated_leg_curl: {
    err: [
      'Cuisse mal bloquée : les hanches se soulèvent pendant le mouvement',
      'Ne pas plier complètement le genou',
      'Laisser remonter la charge d’un coup',
    ],
    why: 'Assis, les ischios restent étirés au niveau de la hanche pendant qu’ils travaillent. Une étude (Maeo et al., 2021) a trouvé plus de prise de muscle sur les ischios avec le leg curl assis qu’avec le leg curl couché.',
  },
};

// Textes d'un exercice : les siens, sinon ceux de son exercice d'origine (rootId = la « version de départ » de la liste
// Variantes) si la variante est dans la liste « vars » de l'origine. null = rien à afficher.
export function tipsFor(id: string, rootId?: string | null): { err: string[]; why: string } | null {
  const own = EX_TIPS[id];
  if (own) return { err: own.err, why: own.why };
  const root = rootId && rootId !== id ? EX_TIPS[rootId] : undefined;
  if (root && root.vars?.includes(id)) return { err: root.err, why: root.why };
  return null;
}
