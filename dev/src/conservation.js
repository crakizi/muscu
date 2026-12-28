
// ===================== CONSERVATION (25/12/2026) =====================
// Durées de conservation proposées par le frigo, toujours avec « ≈ » : la date imprimée sur le paquet passe avant.
// Seulement des sources officielles lues le 25/12/2026. Deux sources différentes ou une fourchette : la plus courte. Pas de source : null, jamais
// un chiffre inventé. 1 mois = 30 jours. Calculs purs : ni écran, ni données de la personne. Tests : dev/testreperes.mjs.
const CS_SRC = {
  F: { t: "FDA, Refrigerator & Freezer Storage Chart (mars 2018)", lic: "domaine public", url: "https://www.fda.gov/media/74435/download", lu: "2026-12-25" },
  G: { t: "FDA, What You Need to Know About Egg Safety", lic: "domaine public", url: "https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety", lu: "2026-12-25" },
  W: { t: "FDA, How to Cut Food Waste and Maintain Food Safety", lic: "domaine public", url: "https://www.fda.gov/food/consumers/how-cut-food-waste-and-maintain-food-safety", lu: "2026-12-25" },
  K: { t: "Food Standards Agency, How to chill, freeze and defrost food safely", lic: "Open Government Licence 3.0", url: "https://www.gov.uk/government/publications/how-to-chill-freeze-and-defrost-food-safely/how-to-chill-freeze-and-defrost-food-safely", lu: "2026-12-25" },
  L: { t: "Food Standards Agency, Listeria", lic: "Open Government Licence 3.0", url: "https://www.gov.uk/government/publications/listeria/listeria", lu: "2026-12-25" },
  R: { t: "Food Standards Agency, Home food fact checker (21/08/2026)", lic: "Open Government Licence 3.0", url: "https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker", lu: "2026-12-25" },
  N: { t: "NSW Government, Making food last longer", lic: "CC BY 4.0", url: "https://www.nsw.gov.au/health-and-wellbeing/healthy-living/healthy-eating/making-food-last-longer", lu: "2026-12-25" },
  M: { t: "Ministère de l'Agriculture (France), fiches de conservation", lic: "Licence Ouverte 2.0", url: "https://agriculture.gouv.fr/fruits-et-legumes-moches-et-guide-de-conservation-des-legumes", lu: "2026-12-25" }
};
// d : [frigo, congélateur, placard, ouvert ou entamé], chacun [jours, source] ou null ; k : sorte de date ; s : placard à 3 états ; z : endroit
const CS_T = {
  hache: { d: [[1, "F"], [60, "K"], null, null], k: "dlc" },            // F 1-2 j ; F viande à ragoût 1-2 j ; K viandes 2-3 mois
  volaille: { d: [[1, "F"], [60, "K"], null, null], k: "dlc" },         // F 1-2 j
  viande: { d: [[3, "F"], [60, "K"], null, [2, "L"]], k: "dlc" },       // F steaks, côtes, rôtis 3-5 j ; L ouvert, sans consigne : 2 j
  abats: { d: [[1, "F"], [60, "K"], null, null], k: "dlc" },            // F 1-2 j
  farci: { d: [[1, "F"], null, null, null], k: "dlc" },                 // F viandes farcies crues 1 j, ne pas congeler
  saucisse: { d: [[1, "F"], [30, "F"], null, null], k: "dlc" },         // F crue 1-2 j, 1-2 mois
  charcut: { d: [[3, "F"], [30, "F"], null, [2, "L"]], k: "dlc" },      // F jambon en tranches 3-4 j, charcuterie 1-2 mois
  viandecuite: { d: [[2, "K"], [60, "F"], null, null], k: "dlc" },      // K restes 48 h ; F 2-3 mois
  poisgras: { d: [[1, "F"], [60, "F"], null, null], k: "dlc" },         // F 1-2 j, 2-3 mois
  poismaigre: { d: [[1, "F"], [90, "N"], null, null], k: "dlc" },       // F 1-2 j ; N 3-4 mois
  mer: { d: [[1, "F"], [90, "F"], null, null], k: "dlc" },              // F crevettes, Saint-Jacques, calmar 1-2 j, 3-6 mois
  poiscuit: { d: [[2, "K"], [120, "F"], null, null], k: "dlc" },        // K 48 h ; F 4-6 mois
  poisfume: { d: [[3, "M"], [60, "F"], null, [2, "L"]], k: "dlc" },     // M très périssable sans date 3 j (F dit 14 j) ; F 2 mois
  poisboite: { d: [null, null, [1825, "F"], [2, "L"]], k: "ddm", s: 1 }, // F placard 5 ans, ouverte 3-4 j ; L 2 j
  oeuf: { d: [[21, "F"], null, null, null], k: "ddm" },                 // F 3-5 semaines, G 3 semaines ; pas au congélateur en coquille
  oeufdur: { d: [[4, "G"], null, null, null], k: "dlc" },               // F et G 1 semaine ; ramené à 4 j par prudence
  oeufcasse: { d: [[1, "F"], [365, "F"], null, null], k: "dlc" },       // F jaunes et blancs crus 2-4 j, 1 an ; ramené à 1 j par prudence
  oeufcru: { d: [null, null, null, null], k: "dlc" },                   // préparations maison à l'œuf cru : pas de source réutilisable
  lait: { d: [null, null, null, [2, "L"]], k: "dlc" },
  uht: { d: [null, null, null, [2, "L"]], k: "ddm" },
  frais: { d: [null, null, null, [2, "L"]], k: "dlc" },                 // yaourt, crème, desserts, tofu : fermé, la date est sur le pot
  fromfrais: { d: [null, null, null, [2, "L"]], k: "dlc" },
  fromdur: { d: [null, null, null, null], k: "ddm" },
  beurre: { d: [null, null, null, null], k: "ddm" },
  legume: { d: [[7, "M"], [90, "K"], null, null], k: "ddm" },           // M « dans la semaine » ; K fruits et légumes 3-4 mois
  legumeeau: { d: [[7, "M"], null, null, null], k: "ddm" },             // M tomate, concombre : congélation déconseillée
  feuille: { d: [[3, "M"], null, null, null], k: "ddm" },               // M chou kale 3 j, pris pour toutes les feuilles
  courgette: { d: [[3, "M"], [90, "K"], null, null], k: "ddm" },
  asperge: { d: [[3, "M"], [90, "K"], null, null], k: "ddm" },
  champignon: { d: [[4, "M"], [90, "K"], null, null], k: "ddm" },
  aubergine: { d: [[5, "M"], [90, "K"], null, null], k: "ddm" },
  betterave: { d: [[5, "M"], [90, "K"], null, null], k: "ddm" },
  courge: { d: [null, [90, "K"], null, [4, "M"]], k: "ddm", z: "placard" }, // M entamée 4 j ; entière « plusieurs mois », sans chiffre
  pdt: { d: [null, null, null, null], k: "ddm", z: "placard" },         // N, M « plusieurs mois », sans chiffre
  ail: { d: [null, null, null, [7, "N"]], k: "ddm", z: "placard" },     // N ail épluché 1 semaine
  oignon: { d: [null, [90, "K"], null, null], k: "ddm", z: "placard" },
  fruit: { d: [null, [90, "K"], null, [2, "L"]], k: "ddm", z: "placard" }, // L fruits coupés
  baie: { d: [null, [90, "K"], null, [2, "L"]], k: "ddm" },
  fruiteau: { d: [null, null, null, [2, "L"]], k: "ddm" },              // M fraise, melon, pastèque : congélation déconseillée
  pomme: { d: [[28, "W"], [90, "K"], [21, "W"], [2, "L"]], k: "ddm", z: "placard" }, // W 3 semaines, 4-6 semaines au frigo
  banane: { d: [null, [90, "K"], [2, "N"], null], k: "ddm", z: "placard" }, // N mûre 2-4 j, pas au frigo
  poire: { d: [null, [90, "K"], [5, "M"], [2, "L"]], k: "ddm", z: "placard" }, // M 5-6 j
  citron: { d: [[28, "N"], [90, "K"], [7, "N"], [2, "L"]], k: "ddm", z: "placard" }, // N 1 semaine, 4 semaines au frigo
  kiwi: { d: [[14, "M"], [90, "K"], null, [2, "L"]], k: "ddm" },        // M 2-3 semaines
  ananas: { d: [null, [90, "K"], [2, "M"], [2, "L"]], k: "ddm", z: "placard" },
  prune: { d: [[3, "M"], [90, "K"], null, [2, "L"]], k: "ddm" },        // M mirabelle 3-5 j
  grenade: { d: [[30, "W"], [90, "K"], [2, "W"], [2, "L"]], k: "ddm" }, // W 2-5 j, 1-3 mois au frigo
  riz: { d: [[1, "R"], null, null, null], k: "dlc" },                   // R riz cuit 24 h
  cuit: { d: [[2, "K"], [90, "K"], null, null], k: "dlc" },             // K restes 48 h ; légumes 3-4 mois
  fecuit: { d: [[2, "K"], null, null, null], k: "dlc" },                // K restes 48 h
  plat: { d: [[2, "K"], [60, "F"], null, null], k: "dlc" },             // K restes 48 h ; F plats et soupes 2-3 mois
  bouillon: { d: [[1, "F"], [60, "F"], null, null], k: "dlc" },         // F jus et bouillons de viande 1-2 j, 2-3 mois
  traiteur: { d: [[3, "M"], null, null, [2, "L"]], k: "dlc" },          // M traiteur, très périssable sans date 3 j
  patefraiche: { d: [[3, "M"], null, null, [2, "L"]], k: "dlc" },
  patcreme: { d: [[3, "M"], null, null, null], k: "dlc" },              // M pâtisseries à la crème 3 j
  pain: { d: [null, [90, "K"], null, null], k: "ddm", z: "placard" },   // K produits de boulangerie 3-4 mois
  jus: { d: [null, null, null, [2, "L"]], k: "ddm", z: "placard" },
  compote: { d: [null, null, null, [2, "L"]], k: "ddm", z: "placard" },
  soda: { d: [null, null, null, null], k: "ddm", z: "placard" },
  bebe: { d: [null, null, null, null], k: "dlc", z: "placard" },        // aliments pour bébé : seulement l'étiquette
  glace: { d: [null, null, null, null], k: "ddm", z: "congel" },
  conserve: { d: [null, null, null, [2, "L"]], k: "ddm", s: 1 },
  rizsec: { d: [[1, "R"], null, null, null], k: "ddm", s: 1 },          // « Riz » sans cru ni cuit : au frigo, c'est du riz cuit
  fecsec: { d: [[2, "K"], null, null, null], k: "ddm", s: 1 },
  epicerie: { d: [null, null, null, null], k: "ddm", s: 1 },            // sec, huile, condiments, épices : seulement l'étiquette
  "?": { d: [null, null, null, null], k: "ddm" }
};
const CS_STATE = {
  cru: / (crue?s?|a cuire) /, cuit: / (cuite?s?|rotie?s?|grille|grillee?s?|poelee?s?|bouillie?s?|braisee?s?|mijotee?s?|frite?s?|sautee?s?|vapeur|rechauffee?s?|rissolee?s?|pochee?s?|etuvee?s?|reconstituee?s?|frit|au four|cocido|cocida|cooked) /,
  sec: / (seche?s?|secs?|sechee?s?|en poudre|poudre|deshydratee?s?|lyophilisee?s?|instantanee?s?|soluble|confite?s?) /, boite: / (appertisee?s?|boites?|en conserve|bocal|bocaux|au sirop|au naturel|a l huile|en saumure) /,
  surg: / (surgelee?s?|congelee?s?|decongelee?s?) /, uht: / (uht|sterilisee?s?|longue conservation) /, frais: / (frais|fraiche?s?) /
};
// un état change la famille : [boîte, sec, cuit, sinon]
const csBy = (b, s, c, r) => (n, e) => e.boite && !e.cru ? b : e.sec && !/ (reconstitue|pret a boire)/.test(n) && !(e.cuit && c === "fecuit") ? s : e.cuit && !e.cru ? c : typeof r === "function" ? r(n, e) : r;
const csGrain = csBy("conserve", "epicerie", "fecuit", (n, e) => e.cru ? "epicerie" : e.frais ? "patefraiche" : "fecsec");
const csVeg = r => csBy("conserve", "epicerie", "cuit", (n, e) => !e.cru && CS_MET.test(n) ? "cuit" : / (souffle|soufflee)s? /.test(n) ? "epicerie" : typeof r === "function" ? r(n, e) : r);
const CS_POI = / (saumon|thon|cabillaud|colin|lieu|truite|espadon|poisson|morue)s? /, CS_MET = / (sauce|au vin|carottes|caramel|a la moutarde|navarin|osso|aux legumes|basquaise|curry|parmentier|bourguignon|chop suey|pastilla|farcie?s?|a la creme|a la grecque|provencale|en salade|au jambon|marinee?s?|puree) /;
const csViande = (n, e) => CS_POI.test(n) && !/ (tartare|carpaccio) /.test(n) ? csPoisson(n, e) : / (poudre|deshydratee?s?) /.test(n) ? "epicerie" : / (vegetale?s?|vegetarien\w*|soja|tofu|vegan) /.test(n) ? "frais" : e.boite && !e.cru ? "conserve" : e.sec ? "charcut" : e.cuit && !e.cru ? "viandecuite" : !e.cru && CS_MET.test(n) && !/ a bourguignon /.test(n) ? "plat" : / (hach\w+|a bourguignon|ragouts?|pot au feu|a braiser|a bouillir|cubes|emince\w*|tartare|boulettes?|carpaccio) /.test(n) ? "hache"
  : / (foies?|rognons?|coeurs?|langues?|cervelles?|ris|tripes?|gesiers?|abats?|poumons?|rates?|higado) /.test(n) ? "abats" : / (tranches?|fumee?s?|salee?s?|bacon) /.test(n) && / (dinde|poulet|volaille|porc) /.test(n) && !e.cru ? "charcut"
    : / (poul\w+|dind\w+|canards?|canette|oies?|cailles?|pintad\w+|pigeons?|faisans?|chapons?|volailles?|coquelets?|pollo|pavo|chicken|turkey|autruches?|escalopes?|emeu) /.test(n) ? "volaille" : / viande $/.test(n) ? "hache" : "viande";
const csPoisson = (n, e) => / semi conserve /.test(n) || / marine/.test(n) ? "traiteur" : (e.boite || / (a la tomate|a la moutarde|au vin blanc|a l escabeche|miettes) /.test(n)) && !e.cru ? "poisboite" : / fumee?s? /.test(n) ? "poisfume" : e.cuit && !e.cru ? "poiscuit" : e.sec ? "epicerie"
  : / (saumons?|thons?|sardines?|maquereaux?|harengs?|truites?|anguilles?|anchois|espadons?|bonites?|poissons?|salmon|atun|tuna) /.test(n) ? "poisgras" : "poismaigre";
const CS_DUR = / (emment\w+|gruyere|comte|parmesan|parmigiano|grana|cheddar|gouda|edam|cantal|salers|laguiole|tomme|beaufort|abondance|mimolette|manchego|pecorino|provolone|asiago|raclette|morbier|saint paulin|saint nectaire|ossau|appenzell\w*|fontina|colby|monterey|rapee?|pate pressee|pate dure|maasdam|leerdammer|edelpilz|caciocavallo)[sx]? /;
// Les noms français commencent par l'essentiel (« Beurre de cacahuète », « Sauce tomate ») : la règle trouvée le plus tôt dans le nom gagne, puis l'ordre.
const CS_R = [
  ["epicerie", "beurre d(?:e|es)? ?(?:cacah\\w+|arachide|amande|noisette|cajou|cacao)|puree d(?:e|es)? ?(?:cacah\\w+|amande|noisette|sesame|cajou)|tahini?|creme d(?:e|es) (?:riz|marron|pruneaux|cassis|menthe)|pate (?:a tartiner|d amande|de fruit|de coing|a sucre)|pate de curry|marrons? glace|noix de muscade|mousse a raser"],
  ["frais", "riz au lait|semoule au lait|gateau de (?:riz|semoule)|creme caramel|lait ferment\\w+|lait ribot|lait caille"],
  ["conserve", "(?:lait|creme) (?:de )?coco|lait concentre\\w*|sauce tomate|coulis|passata|pulpe de tomate|pesto|concentre de tomate"],
  ["oeufcru", "(?:mayonnaise|aioli|mousse au chocolat|tiramisu|ile flottante)(?= .*maison)"],
  ["compote", "puree de (?:fruit|pommes?(?! de)|poires?)|compote|gourde"], ["fruiteau", "salade de fruit"],
  ["charcut", "foie gras|mousse de (?:foie|canard)|fromage de tete|viande des grisons|poitrine fumee"], ["traiteur", "oeufs? de (?!poule|caille|cane|canes|oie|dinde)\\w+|caviar|tarama|houmous|hummus|guacamole|tzatziki|tapenade|tartinade|sushi|maki|sashimi"],
  ["mer", "noix de saint jacques|saint jacques|fruits? de mer"], ["patcreme", "oeufs? (?:au lait|a la neige)|iles? flottante|clafoutis|pain perdu|buche(?! glace)|patisserie|baba|canele|choux? a la creme|eclair|religieuse|mille ?feuille|paris brest|charlotte|cheesecake|saint honore|fraisier|tiramisu|profiterole|foret noire|gateau a la creme"],
  [(n, e) => e.boite ? "conserve" : e.sec && !/ (reconstitue|pret)/.test(n) ? "epicerie" : e.cru && / (veau|boeuf|porc|agneau|volaille|poulet|dinde|viande) /.test(n) || / a cuire /.test(n) || / (paupiette|cordons? bleu|brochettes?) /.test(n) && !e.cuit ? "farci" : / (bouillons?|fonds? de|fumets?) /.test(n) ? "bouillon" : "plat",
    "coq au vin|potee|riste|piperade|gougere|bouchee(?! chocolat| bonbon)|palette|ficelle|tielle|toast|crudite|galettes? ou|palets? ou|couscous de|pizza|quiche|tarte|tartelette|tourte|sandwich|sandwiches|burger|cheeseburger|hamburger|kebab|lasagne|cannelloni|gratin|paella|risotto|soupe|veloute|potage|gazpacho|bouillon|fonds? de (?:veau|volaille|boeuf)|fumet|ratatouille|puree|omelette|tortillas? (?:espagnole|espanola|de patatas?)|taboule|salade (?:de|d|cesar|nicoise|piemontaise|russe|compos\\w+|au|aux|a)|nem|samoussa|croque\\w*|hachis|blanquette|bourguignon|chili|wok|poelee|moussaka|tajine|cassoulet|choucroute|paupiette|brochette|cordons? bleu|nugget|panini|fajita|taco|burrito|feuillete|friand|croquette|falafel|plat|repas|reste|poke|bowl|hot dog|rouleaux? de printemps|farci|farcies|aligot|tartiflette|couscous (?:au|a|royal)|pates? (?:a la|en sauce|aux?)(?! oeuf)|ravioli|quenelle|pot au feu|souffle|accra|legumes? farci|curry de"],
  ["poiscuit", "surimi|poissons? pane|batonnets? de poisson"],
  [(n, e) => e.sec ? "epicerie" : e.cuit && !e.cru ? "plat" : "oeufcasse", "blancs? d oeuf|jaunes? d oeuf|oeufs? (?:entiers? )?(?:blanc|jaune|liquides?)"],
  [(n, e) => / (chocolat|kinder) /.test(n) || e.sec ? "epicerie" : / durs? /.test(n) ? "oeufdur" : e.cuit && !e.cru || / (brouille|plat|coque|mollet|mimosa) /.test(n) ? "plat" : "oeuf", "oeuf|huevo|egg"],
  [(n, e) => e.sec ? "epicerie" : e.uht ? "uht" : / (vegetale?s?|amande|avoine|soja|riz|noisettes?) /.test(n) ? "jus" : "lait", "lait|leche|milk"],
  [(n, e) => e.sec || / (marron|patissiere en|vegetale en) /.test(n) ? "epicerie" : e.uht ? "uht" : "frais", "yaourt|yogh?ourt|yogur|skyr|kefir|fromages? blanc|petits? suisse|faisselle|creme|mousse|flan|liegeois|dessert|entremets|panna cotta|babeurre|milk ?shake|tofu|tempeh|seitan|crumble|nata"],
  [(n, e) => CS_DUR.test(n) || e.sec ? "fromdur" : "fromfrais", "fromage|fromagere|carre de l est|saint marcellin|saint felicien|tome|tete de moine|cancoillotte|queso|cheese|mozzarella|mozza|burrata|ricotta|mascarpone|feta|cottage|camembert|brie|coulommiers|munster|livarot|pont l eveque|reblochon|vacherin|bleu|roquefort|gorgonzola|chevre|brousse|fourme|epoisses|maroilles|neufchatel|halloumi|boursin|crottin|rocamadour|" + CS_DUR.source.slice(2, -7)],
  ["beurre", "beurre|margarine|matieres? grasse|ghee|saindoux|graisse|lard gras|mantequilla|butter|suif"],
  [(n, e) => e.boite ? "conserve" : / (boudin|andouillette|quenelles?) /.test(n) && (e.cru || / a cuire /.test(n)) ? "saucisse" : "charcut", "jambon|jambonneau|saucisson|chorizo|salami|mortadelle|rosette|coppa|pancetta|speck|bresaola|terrine|rillette|rillon|cervelas|andouille|andouillette|boudin|charcuterie|pastrami|bacon|lardon|jamon|fuet|lomo|knack|pepperoni|galantine|museau|allumettes|confit de (?:foie|canard|porc)|prosciutto|bologne"],
  [(n, e) => e.boite ? "conserve" : e.sec ? "charcut" : / (francfort|strasbourg|cocktail|vegetale?s?) /.test(n) ? "charcut" : e.cuit && !e.cru ? "viandecuite" : "saucisse", "saucisse|merguez|chipolata|farce|chair a saucisse|crepinette|salchicha|sausage"],
  [csViande, "viande|boeuf|veau|porc|agneau|mouton|cheval|lapin|gibier|sanglier|chevreuil|cerf|biche|bison|steak|entrecote|bavette|rosbif|escalope|gigot|travers|filets? mignon|magret|aiguillette|poulet|poule|poularde|dinde|dindonneau|canard|canette|oie|caille|pintade|pigeon|faisan|chapon|volaille|coquelet|autruche|foie|rognon|coeur|langue|cervelle|ris de veau|tripe|gesier|abat|poumon|pollo|pavo|cerdo|ternera|cordero|chicken|turkey|beef|pork|carpaccio|tartare|cotelette|boulette"],
  [(n, e) => e.boite && !e.cru ? "poisboite" : / fumee?s? /.test(n) ? "poisfume" : e.cuit && !e.cru ? "poiscuit" : "mer", "crevette|ormeau|conque|gambas|langoustine|langouste|homard|crabe|tourteau|ecrevisse|moule|huitre|palourde|coque|bulot|bigorneau|calmar|calamar|encornet|seiche|poulpe|coquillage|crustace|petoncle|oursin|couteau|praire|araignee|clam|pieuvre|mollusque|amandes? de mer|escargot|grenouille|pecten"],
  [csPoisson, "poisson|cardine|bogue|corb|capelan|saupe|tacaud|coulirou|orphie|coregone|hoki|alose|brosme|tanche|gardon|croaker|menhaden|barramundi|thon|saumon|sardine|maquereau|hareng|truite|anguille|anchois|espadon|bonite|cabillaud|morue|colin|lieu|merlu|merlan|eglefin|haddock|sole|limande|carrelet|plie|turbot|barbue|fletan|bar(?! (?:a|de|chocolat|proteine))|loup|dorade|daurade|rouget|mulet|raie|lotte|baudroie|julienne(?! ou brunoise| de legumes)|lingue|perche|sandre|brochet|carpe|tilapia|panga|rascasse|sebaste|congre|roussette|saumonette|requin|empereur|grenadier|saint pierre|grondin|vive|chinchard|sprat|esturgeon|omble|vivaneau|merou|mahi\\w*|flet|silure|eperlan|maigre commun|dente|sabre|carangue|breme|lompe|lump|salmon|atun|tuna|merluza|bacalao|cod|shrimp|poisson chat"],
  [csVeg((n, e) => e.surg || e.frais || / (verte?s?|beurre|jaune|plat|mange tout|filets?) /.test(n) && !/ (soissons|flageolets?) /.test(n) ? "legume" : e.cru ? "epicerie" : "fecsec"), "haricot|judia"],
  [csBy("conserve", "epicerie", "fecuit", (n, e) => e.frais || e.surg ? "legume" : e.cru ? "epicerie" : "fecsec"), "lentille|pois chiche|pois casse|pois d angole|flageolet|feve|soja|edamame|lupin|azuki|mungo|niebe|legumineuse|legumes? sec|lentejas|garbanzos"],
  [(n, e) => e.sec || / (souffle|galettes?) /.test(n) && !e.cuit ? "epicerie" : e.boite ? "conserve" : e.cuit && !e.cru ? "riz" : e.cru ? "epicerie" : "rizsec", "riz|arroz|rice"],
  [(n, e) => e.cuit && !e.cru ? "fecuit" : "patefraiche", "feuilles? de brick|pates? (?:a (?!la|tartiner|l)\\w+|brisee|feuilletee|sablee|phyllo|filo|fraiches?)|gnocchi|tortellini|spaetzle|base de pizza"],
  [csGrain, "pate|pasta|spaghetti|macaroni|nouille|tagliatelle|penne|fusilli|coquillette|vermicelle|semoule|couscous|boulgour|bulgur|quinoa|ble|orge|epeautre|sarrasin|polenta|millet|sorgho|amarante|seigle|udon|soba|ramen|tapioca|gruau"],
  [(n, e) => / chips /.test(n) || e.sec || / flocons? /.test(n) && !e.cuit ? "epicerie" : e.boite ? "conserve" : / (puree|prefrite?s?|duchesse|noisette|frite|galette|sautees?) /.test(n) || e.cuit && !e.cru ? "cuit" : "pdt", "pommes? de terre|patates?(?: douces?)?|manioc|igname|taro|topinambour|frites|pommes? (?:noisette|duchesse|dauphines?)|patata|potatoes|potato"],
  ["feuille", "feuilles? de (?:laitue|vigne|chene)|melange de salade|jeunes pousses"],
  [csVeg("feuille"), "salade|laitue|mache|roquette|epinard|espinaca|blette|bette|cresson|endive|chicoree|chou kale|kale|batavia|romaine|iceberg|pourpier|oseille|mesclun|scarole|frisee|pissenlit|lechuga|spinach|moutarde (?:brune )?feuille|pak choi|feuille"],
  [csBy("epicerie", "epicerie", "cuit", (n, e) => e.frais || e.cru || !/ (graine|moulue?s?|grains?) /.test(n) ? "feuille" : "epicerie"), "persil|basilic|menthe|coriandre|ciboulette|aneth|cerfeuil|estragon|romarin|thym|sauge|origan|marjolaine|sarriette|herbe"],
  [csVeg("courgette"), "courgette|calabacin\\w*|zucchini"], [csVeg("asperge"), "asperge"], [csVeg("champignon"), "champignon|cepe|girolle|chanterelle|morille|pleurote|shiitake?s?|truffe|setas"], [csVeg("aubergine"), "aubergine|berenjena"], [csVeg("betterave"), "betterave"],
  [(n, e) => / (graine|pepins?) /.test(n) ? "epicerie" : csVeg("courge")(n, e), "courge|potiron|potimarron|butternut|citrouille|patisson|calabaza"], [csVeg("ail"), "ail|ajo"], [csVeg("oignon"), "oignon|echalote|cebolla"],
  [csVeg("legumeeau"), "tomate|concombre|pepino|radis"],
  [csVeg((n, e) => / vinaigre /.test(n) ? "epicerie" : "legume"), "carotte|zanahoria|poivron|pimiento|piment|brocoli|poireau|chou|navet|panais|celeri|celeri\\w*|fenouil|artichaut|petits? pois|pois|mais|gombo|okra|cardon|salsifis|rutabaga|germe(?! de ble)|pousse|legume|verdura|macedoine|jardiniere|chayotte|raifort|rhubarbe|algue|gingembre frais|brocoli\\w*|coeurs? de palmier"],
  [csVeg("banane"), "banane|platano|plantain"], [csVeg("pomme"), "pomme|manzana|apple"], [csVeg("poire"), "poire|nashi|pera"], [csVeg("citron"), "citron|lime|limones|limon"], [csVeg("kiwi"), "kiwi"], [csVeg("ananas"), "ananas|pina"],
  [csVeg("prune"), "prune|mirabelle|quetsche|reine claude"], [csVeg("grenade"), "grenade"], [csVeg("fruiteau"), "fraise|fresa|melon|pasteque|sandia"], ["epicerie", "fruits? a coques?|pruneau|raisins? sec|fruits? sec|datte|baies? de goji|cranberr\\w+ sech\\w+"],
  [csVeg("baie"), "framboise|myrtille|mure|groseille|cassis|cerise|raisin|airelle|canneberge|baie|cranberr\\w+|arandano|uva|sureau|bleuet|fruits? rouge"],
  [csVeg("fruit"), "fruit|orange|naranja|clementine|mandarine|pamplemousse|pomelo|peche|nectarine|brugnon|abricot|mangue|papaye|avocat|aguacate|figue|litchi|kaki|coing|goyave|kumquat|noix de coco|coco|fruits? de la passion|tangerine|chataigne|marron|olives? fraiche|pommes? cannelle"],
  [(n, e) => e.sec ? "epicerie" : "jus", "jus|nectar|smoothie|zumo|boissons? (?:au|a l|a la|aux|a base|lactee|vegetale|d|de) ?\\w*|citronnade"],
  [(n, e) => / (infuse|pret a boire|prete?s? a|glace|glacee|canette|noir pret|boisson|expresso|expreso|filtre|decafeine non|sans sucres? ajoutes?) /.test(n) && !e.sec ? "soda" : "epicerie", "cafe|the|tisane|infusion|chicoree|cacao|poudres? cacaotee|mate|rooibos"],
  ["soda", "boisson|limonade|soda|cola|coca\\w*|eau|agua|biere|cerveza|vin|cidre|champagne|whisky|rhum|vodka|gin|liqueur|pastis|aperitif|cocktail|punch|kir|sangria|panache|kombucha|alcool|eau de vie|cognac|porto|tequila|sake|tonic"],
  ["epicerie", "mayonnaise|ketchup|moutarde|vinaigr\\w+|cornichon|olive|capre|harissa|nuoc mam|tabasco|aioli|sauces? (?:soja|salade|nuoc|poisson|vinaigrette|worcester\\w*|barbecue|piquante|burger|aigre|pimentee?|teriyaki|hoisin|huitre|kebab|algerienne|samourai|andalouse|ketchup|mayo\\w*)|miso|wasabi|pickles|chutney|huile|aceite|oil"], ["conserve", "sauce|salsa"],
  [(n, e) => / (raisins|chapelure|biscotte|croutons?|craquante|croustillante) /.test(n) || e.sec ? / raisins /.test(n) ? "pain" : "epicerie" : / (poulet|viande|jambon|poisson|crudites|crevettes?|champignons?|legumes|garnie|thon|fromages?|bechamel|saumon|saint jacques|lardons?|bagnat) /.test(n) ? "plat" : "pain", "pain|pan|baguette|brioche|croissant|viennoiserie|chausson|naan|pita|bagel|muffin|crepe|galettes? de (?:sarrasin|ble noir)|blini|pancake|gaufre|donut|beignet|wrap|tortilla|focaccia|ciabatta|fougasse|bread|bun|churro|chouquette"],
  ["epicerie", "farine|sucre|sel|poivre|epice|miel|confiture|gelee|marmelade|chocolat|cereale|muesli|granola|biscuit|cookie|gateau|cake|quatre quart|madeleine|brownie|galette|cracker|biscotte|crouton|chapelure|chips|bonbon|barre|nougat|pop ?corn|noix(?! de (?:veau|jambon|porc|boeuf))|noisette|amande|cacah\\w+|arachide|pistache|pecan|graine|pignon|sesame|chia|lin|levure|bicarbonate|gelatine|maizena|amidon|fecule|whey|proteine|isolat|creatine|sirop|caramel|curcuma|gingembre|paprika|cumin|curry|cannelle|muscade|safran|vanille|girofle|cardamome|anis|laurier|avoine|flocon|son|germes? de ble|petale|corn flakes|speculoos|macaron|meringue|sable|praline|reglisse|guimauve|edulcorant|aspartame|stevia|fructose|galleta\\w*|bretzel|amuse gueule|substitut|tuile|petits? beurre|financier|genoise|pain d epice|langues? de chat|crepes? dentelle|gaufrette|spiruline|melange aperitif|cigarette|rocher|melasse|bretzel\\w*|vermicelles? au chocolat"]
];
let CS_RX = null; const CS_MEM = new Map();
const csFr = s => typeof s !== "string" ? "" : typeof alFr === "function" && typeof AL === "object" ? alFr(s) : s; // nom tapé dans une autre langue : aliments.js
const csN = s => " " + csFr(s).toLowerCase().replace(/p[âa]tés?/g, "terrine ").replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").replace(/ a l eau /g, " ").trim() + " ";
const csEtat = (n, cat) => { const e = {}; for (const k in CS_STATE) e[k] = CS_STATE[k].test(n); if (cat === "surgele") e.surg = true; return e; };
// famille d'un aliment (clé de CS_T) ; un nom inconnu prend la famille la plus courte de sa catégorie du frigo
const CS_CAT = { viande: "hache", poisson: "poisgras", oeufs: "oeuf", laitier: "lait", fromage: "fromfrais", legume: "feuille", fruit: "fruit", boisson: "jus", sauce: "conserve", feculent: "epicerie" };
function csGroup(name, cat) {
  const n = csN(name), m = n + "|" + (cat || ""); if (CS_MEM.has(m)) return CS_MEM.get(m);
  if (!CS_RX) CS_RX = CS_R.map(([k, r]) => [k, new RegExp(" (?:" + r + ")[sx]? ")]);
  const e = csEtat(n, cat); let best = null, at = 1e9;
  if (/ (glaces?|sorbets?|cremes? glacees?|desserts? glaces?|esquimaux?|buche glacee|coupe glacee|omelette norvegienne|peche melba|belle helene|nougat glace|barre glacee|givree?s?) /.test(n) && !/ (thes?|cafes?|marrons?|the glace|sucre glace) /.test(n)) best = "glace";
  else if (/ (?:[123](?:er?|e?re|eme) age|infantiles?|nourrissons?|bebes?|croissance|des [4-9]) /.test(n)) best = e.sec ? "epicerie" : "bebe";
  else if (/ germee?s? /.test(n) && !/ (ble|pain) /.test(n) && !e.boite) best = e.cuit && !e.cru ? "cuit" : "feuille"; // graines germées
  else for (const [k, r] of CS_RX) { const x = r.exec(n); if (x && x.index < at) { at = x.index; best = k; } }
  const g = typeof best === "function" ? best(n, e) : best || CS_CAT[cat] || "?";
  if (CS_MEM.size > 3000) CS_MEM.clear(); CS_MEM.set(m, g); return g;
}
const csSurg = (name, cat) => cat === "surgele" || CS_STATE.surg.test(csN(name));
// endroit deviné : frigo, congel ou placard
function csZone(name, cat) { if (csSurg(name, cat)) return "congel"; const t = CS_T[csGroup(name, cat)]; return t.z || (t.s || (t === CS_T["?"] && cat === "autre") ? "placard" : csGroup(name, cat) === "uht" ? "placard" : "frigo"); }
// placard à 3 états (plein, entamé, presque fini) : riz, pâtes, huile, conserves, épices… ; faux pour les frais du placard (bananes, pommes de terre…)
function csStaple(name, cat) { return !csSurg(name, cat) && !!CS_T[csGroup(name, cat)].s; }
// durée proposée. thawed (facultatif) : sorti du congélateur, à manger dans les 24 h
function csProp(name, o) {
  const { cat, opened, thawed } = o || {}, z = (o && o.zone) || csZone(name, cat), t = CS_T[csGroup(name, cat)], R = (x, k) => ({ days: x ? x[0] : null, kind: k, src: x ? CS_SRC[x[1]].t : "", approx: true });
  if (z === "congel") return R(t.d[1], "ddm"); // au congélateur, c'est la qualité qui baisse, pas la sécurité (F, AESAN)
  if (z === "frigo" && t !== CS_T.glace && (thawed || csSurg(name, cat))) return R([1, "K"], "dlc"); // décongelé : 24 h
  if (z === "placard" && !opened) return R(t.d[2], t === CS_T.lait ? "ddm" : t.k); // lait rangé au placard : longue conservation
  const f = z === "frigo" ? t.d[0] : null, v = opened || (t.s && z === "frigo" && !f) ? t.d[3] : null; // une conserve au frigo est déjà ouverte
  const x = f && v ? (v[0] < f[0] ? v : f) : v || f; return R(x, x && (x === v && t.d[3][0] <= 2 || t.s) ? "dlc" : t.k);
}
// « dlc » : à consommer jusqu'au ; « ddm » : de préférence avant
function csKind(name, cat, zone) { return csProp(name, { cat, zone }).kind; }
// les mots imprimés sur les paquets du pays
function csWords(pays) {
  const W = { FR: ["à consommer jusqu'au", "de préférence avant"], ES: ["consumir antes de", "consumir preferentemente antes de"], US: ["use by", "best by"], GB: ["use by", "best before"], DE: ["zu verbrauchen bis", "mindestens haltbar bis"] };
  const w = W[pays || (typeof pnRegion === "function" ? pnRegion() : "FR")] || W.FR; return { dlc: w[0], ddm: w[1] };
}
