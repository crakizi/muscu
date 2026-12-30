// ===================== NUTRITION · LOT L3 (18/12) : Profil › Mon profil nutrition =====================
// Décision de Vuthy du 18/12 (Nutrition 2) : sexe, « Je ne mange pas », allergies, régime, budget, magasins, matériel de cuisine.
// Dès maintenant : le sexe sert aux besoins (dépense au repos, repères) ; « Je ne mange pas » et le régime rangent ces aliments en bas
// de la recherche ; les allergies marquent les aliments (« contient : lait ») — jamais cachés en silence (conseil Q43), un repère,
// jamais une garantie, aucun conseil médical. Budget, magasins, matériel : enregistrés, repliés (recettes et courses plus tard).
// Données : document « profile » du Store, nouveaux champs seulement (diet, avoid, avoidTxt, allergies, budget, stores, kitchen, pv) ;
// aucune clé renommée.
//
// Profil de départ (point sensible) : jusqu'ici, un champ absent prenait des chiffres écrits dans le code. Depuis le 24/12, plus aucun.
// - Compte d'avant la mise à jour (profil déjà enregistré, ou jours notés avant le 19/12) : son profil est marqué « pv: 2 » une fois
//   (pnMigrate), après la 1re synchro ; ce qui y manque devient vide et l'app invite à le remplir (seul l'objectif de départ est gardé).
// - Nouveau compte : valeurs neutres (PROFILE_NEUTRAL, core.js) et une invitation à remplir ; sa 1re écriture du profil reçoit « pv: 2 ».
// Les listes et le texte sont ici ; l'écran natif de l'app iPhone les lit par le pont (pnState / pnSave).

// ---------- profil de départ ----------
// Fonctions seulement en haut de ce fichier (pas de const) : le 1er dessin de l'app (actions.js) passe avant la fin de ce fichier.
function profileBase() {
  const sp = Store.get("profile", null);
  if (sp && sp.pv) return PROFILE_NEUTRAL;
  if (sp && Object.keys(sp).length) return PROFILE_ANCIEN; // profil d'avant la mise à jour
  return Store.ids("d-").some(k => k < "d-2026-12-19") ? PROFILE_ANCIEN : PROFILE_NEUTRAL; // jours notés avant : compte d'avant
}
// Recopie des valeurs utilisées jusque-là dans le profil d'un compte d'avant. Jamais avant la 1re synchro (un téléphone neuf écraserait
// le profil du compte), jamais sur un appareil sans compte qui n'a pas encore de profil (il écraserait celui du compte à la connexion).
function pnMigrate() {
  try {
    const sp = Store.get("profile", null);
    if ((sp && sp.pv) || profileBase() !== PROFILE_ANCIEN) return false;
    if (Store.loaded === false || Store.offline) return false;
    if (Store.mode === "cloud") { if (Store.syncing || (Store.meta && !Store.meta.lastPull)) return false; }
    else if (!sp) return false;
    Store.set("profile", Object.assign({}, PROFILE_ANCIEN, sp || {}, { pv: 2 }));
    return true;
  } catch (e) { return false; }
}
// champs de base pas encore remplis (pour l'invitation) : ceux du profil enregistré, pas les valeurs par défaut
function pnMissing() {
  const sp = Store.get("profile", {}) || {};
  return [["sex", "sexe"], ["age", "âge"], ["height", "taille"], ["weight", "poids"]].filter(([k]) => !sp[k]).map(([, l]) => l);
}

// ---------- listes ----------
// mots cherchés dans le nom de l'aliment, sans accents : « mot » = mot entier, « mot* » = début de mot, « deux mots » = expression ;
// x = expressions retirées avant de chercher (« lait de coco » n'est pas du lait) ; « !expr » = le nom annonce l'absence (« sans gluten »).
function PN() {
  if (PN.d) return PN.d;
  const POISSON = ["poisson*", "nuoc mam", "nuoc nam", "nuoc cham", "thon*", "saumon*", "sardine*", "cabillaud*", "colin*", "merlu*", "maquereau*", "truite*", "anchois", "hareng*", "dorade*", "daurade*", "surimi*", "espadon*", "tilapia", "fletan*", "atun", "salmon*", "bacalao", "merluza", "pescado*", "sardina*", "lubina", "sole", "soles", "eglefin*", "haddock*", "carpe*", "plie*", "carrelet*", "brochet", "brochets", "sandre*", "lotte*", "raie", "raies", "turbot*", "limande*", "lieu noir", "lieu jaune", "lieu d alaska", "filet de lieu", "filet de bar", "filets de bar", "bar grille", "loup de mer", "rascasse*", "sebaste*", "anguille*", "congre*", "sprat*", "eperlan*", "perche*", "omble*", "mulet*", "grondin*", "rouget*", "barbue*", "vivaneau*", "panga*", "merlan*", "hoki", "roussette*", "lingue*", "brosme*", "tarama*", "rollmops", "stockfisch", "fish and chips", "morue*", "bonite*", "breme*", "merou*", "chinchard*", "pilchard*", "flet", "esturgeon*", "requin*", "mahi mahi", "bar commun", "bar raye", "oeufs de lompe", "oeufs de lump"];
  const POISSON_X = ["groseille a maquereau", "groseilles a maquereau", "groseilles a maquereaux", "al sole"];
  const CRUST = ["crevette*", "crabe*", "homard*", "langoustine*", "langouste*", "gambas", "gamba", "ecrevisse*", "langostino*", "cangrejo*", "bogavante", "scampi*", "fruits de mer", "araignee de mer", "tourteau*", "krill"];
  const MOLL_X = ["courge d ete saint jacques"];
  const MOLL = ["moule*", "huitre*", "calamar*", "encornet*", "poulpe*", "seiche*", "saint jacques", "escargot*", "palourde*", "bulot*", "bigorneau*", "pulpo", "sepia", "mejillon*", "almeja*", "chipiron*", "calmar*", "petoncle*", "ormeau*", "praire*", "mye", "myes", "pecten*", "coque cuite*", "coque crue*", "coques cuites", "coques crues", "coquillage*", "clam", "clams", "telline*", "patelle*", "amande de mer", "amandes de mer", "couteau de mer", "couteaux de mer", "fruits de mer", "buccin*"];
  const OEUF = ["oeuf*", "omelette*", "mayonnaise*", "mayo", "brioche*", "meringue*", "huevo*", "tortilla espanola", "tortilla de patata*", "flan", "flans", "quiche*", "genoise*", "lait de poule"];
  const OEUF_X = [];
  const LAIT = ["paneer", "lait*", "laitier*", "fromage*", "yaourt*", "yoghourt*", "yogourt*", "yogur*", "skyr", "beurre", "creme*", "emmental", "mozzarella", "parmesan", "feta", "ricotta", "mascarpone", "comte", "camembert", "brie", "raclette", "gruyere", "cheddar", "chevre", "burrata", "gouda", "roquefort", "whey", "lactoserum", "caseine*", "kefir", "cottage", "petit suisse", "petits suisses", "queso*", "leche*", "latte", "cappuccino", "glace*", "nata", "mantequilla", "chantilly", "babeurre", "lactose", "veloute*", "lacte*", "bechamel", "flan", "flans", "milk shake*", "milkshake*", "cheesecake*", "ghee", "quark*", "speisequark*", "edam", "halloumi", "port salut", "bleu danois", "bleu d auvergne", "cantal", "reblochon", "munster", "maroilles", "morbier", "beaufort", "gorgonzola", "stilton", "tomme*", "saint nectaire", "livarot", "pont l eveque", "provolone", "pecorino", "grana padano", "manchego", "quiche*"];
  const LAIT_X = ["laitue*", "laitance*", "haricot beurre", "haricots beurre", "sucre glace", "sucre a glacer", "mais glace au sucre", "mais glaces au sucre", "cereales glacees au sucre", "riz souffle glace au sucre", "corn flakes sucres glaces au sucre", "vin de glace", "marron glace", "marrons glaces", "lait de coco", "lait d amande", "lait de soja", "lait d avoine", "lait de riz", "beurre de cacahuete", "beurre de cacahouete", "beurre d amande", "beurre de noix", "creme de coco", "leche de coco", "leche de almendra*", "leche de soja", "leche de avena", "latte di cocco", "latte di mandorl*", "latte di soia", "latte di avena", "latte d avena", "latte di riso", "sans lait", "the glace", "cafe glace", "creme de marron*", "creme de coco"];
  const PORC = ["porc*", "jambon*", "lardon*", "bacon", "chorizo*", "saucisson*", "jamon", "serrano", "salami*", "rillette*", "pancetta", "lard", "saucisse*", "boudin*", "andouille*", "rosette", "coppa", "prosciutto", "cochon*", "cerdo", "chistorra", "sobrasada", "fuet", "mortadelle", "cervelas"];
  const PORC_X = ["jambon de dinde", "jambon de poulet", "jambon de volaille", "blanc de dinde", "blanc de poulet", "saucisse de volaille", "saucisse de poulet", "saucisse vegetale*"];
  const BOEUF_X = ["steak vegetal*", "steak vegetarien*", "steak de soja", "steak de thon", "steak de saumon", "steak de tofu"];
  const BOEUF = ["boeuf*", "steak*", "bavette*", "entrecote*", "veau*", "rumsteck", "faux filet", "viande hachee", "ternera", "vacuno", "carne picada", "hamburguesa*"];
  const VOL = ["poulet*", "dinde*", "volaille*", "canard*", "magret*", "pintade*", "pollo", "pavo", "pato"];
  const VIANDE = [...PORC, ...BOEUF, ...VOL, "agneau*", "mouton*", "lapin*", "viande*", "kebab*", "burger*", "cheval", "gibier", "cordero", "carne*", "conejo"];
  const ALCOOL = ["biere*", "vin", "vins", "cerveza*", "alcool*", "whisky", "vodka", "rhum", "cidre", "champagne", "cocktail*", "gin", "tequila", "sangria", "vino", "pastis", "liqueur*", "kir"];
  const d = {
    sexes: [["m", "Homme"], ["f", "Femme"], ["", "Non précisé"]],
    diets: [["tout", "De tout"], ["vege", "Végétarien"], ["vegan", "Végétalien"], ["pesco", "Pescétarien"], ["halal", "Halal"]],
    // régime → aliments rangés en bas (comme « Je ne mange pas »)
    dietAvoid: { vege: ["viande", "poisson", "mer"], vegan: ["viande", "poisson", "mer", "oeufs", "laitiers", "miel"], pesco: ["viande"], halal: ["porc", "alcool"] },
    avoid: [ // o = étiquettes d'Open Food Facts : un produit scanné alerte même si son nom ne dit rien (28/12)
      { id: "porc", l: "Porc", w: PORC, x: PORC_X }, { id: "boeuf", l: "Bœuf", w: BOEUF, x: BOEUF_X }, { id: "volaille", l: "Volaille", w: VOL },
      { id: "viande", l: "Toute viande", w: VIANDE, x: ["saucisse vegetale*", ...BOEUF_X] },
      { id: "poisson", l: "Poisson", o: ["en:fish"], w: POISSON, x: POISSON_X }, { id: "mer", l: "Fruits de mer", o: ["en:crustaceans", "en:molluscs"], w: [...CRUST, ...MOLL], x: MOLL_X },
      { id: "oeufs", l: "Œufs", o: ["en:eggs"], w: OEUF, x: OEUF_X }, { id: "laitiers", l: "Produits laitiers", o: ["en:milk"], w: LAIT, x: LAIT_X },
      { id: "champignons", l: "Champignons", w: ["champignon*", "setas", "champinon*", "cepe*", "girolle*"] },
      { id: "alcool", l: "Alcool", w: ALCOOL }, { id: "miel", l: "Miel", w: ["miel"], hide: true }
    ],
    // les 14 allergènes à déclarer en Europe (règlement UE 1169/2011, annexe II) ; o = étiquette d'Open Food Facts
    allergens: [
      { id: "gluten", l: "Gluten", c: "du gluten", o: "en:gluten", w: ["ble", "bles", "farine*", "pain*", "pates", "semoule*", "couscous", "boulgour", "bulgur", "seigle", "orge", "epeautre", "avoine", "biscuit*", "gateau*", "pizza*", "croissant*", "brioche*", "baguette*", "cereale*", "muesli*", "granola", "chapelure", "crepe*", "quiche*", "biere*", "seitan", "wrap*", "nouille*", "lasagne*", "spaghetti*", "macaroni*", "ravioli*", "gnocchi*", "burger*", "sandwich*", "kebab*", "cookie*", "madeleine*", "galleta*", "pan", "pasta*", "cerveza*", "tarte*", "gaufre*", "panure", "pane*", "naan*", "bread", "cake*", "muffin*", "scone*", "crumpet*", "bretzel*", "biscotte*", "tourte", "tourtes", "feuillete*", "viennoiserie*", "beignet*", "strudel*", "genoise*", "tortellini*", "tortelloni*", "petit beurre", "petits beurre", "tartine", "tartines", "pate sablee", "pate feuilletee", "pate brisee", "pate levee", "pate battue", "pate a choux", "pate a frire", "pate a beignet*", "fish and chips", "tortilla de ble", "trigo", "harina*"], x: ["paneer", "courge spaghetti", "courges spaghetti", "courge d hiver spaghettis", "fruit a pain", "fruits a pain", "chicoree pain de sucre", "farine manioc", "farine de manioc", "farine pomme de terre", "farine de pomme de terre", "farine de pommes de terre", "pan fried", "without fat pan", "pasta blanda", "pasta prensada", "pasta molle", "pasta pressata", "pasta filata", "!sans gluten", "!sin gluten", "!gluten free", "!senza glutine", "!glutenfrei"] },
      { id: "crustaces", l: "Crustacés", c: "des crustacés", o: "en:crustaceans", w: CRUST },
      { id: "oeufs", l: "Œufs", c: "des œufs", o: "en:eggs", w: OEUF, x: OEUF_X },
      { id: "poisson", l: "Poisson", c: "du poisson", o: "en:fish", w: POISSON, x: POISSON_X },
      { id: "arachides", l: "Arachides", c: "des arachides", o: "en:peanuts", w: ["arachide*", "cacahuete*", "cacahouete*", "cacahuate*", "mani", "peanut*"] },
      { id: "soja", l: "Soja", c: "du soja", o: "en:soybeans", w: ["soja", "soy*", "tofu", "tempeh", "edamame", "miso"] },
      { id: "lait", l: "Lait", c: "du lait", o: "en:milk", w: LAIT, x: LAIT_X },
      { id: "coque", l: "Fruits à coque", c: "des fruits à coque", o: "en:nuts", w: ["amande*", "noisette*", "noix", "cajou", "pistache*", "pecan", "macadamia", "praline*", "pate a tartiner", "almendra*", "nuez", "nueces", "avellana*", "anacardo*", "pistacho*"], x: ["noix de coco", "noix de muscade", "noix de saint jacques", "nuez de coco", "nuez moscada"] },
      { id: "celeri", l: "Céleri", c: "du céleri", o: "en:celery", w: ["celeri*", "apio"] },
      { id: "moutarde", l: "Moutarde", c: "de la moutarde", o: "en:mustard", w: ["moutarde*", "mostaza"] },
      { id: "sesame", l: "Sésame", c: "du sésame", o: "en:sesame-seeds", w: ["sesame*", "tahin*", "houmous", "hummus", "humus"] },
      { id: "sulfites", l: "Sulfites", c: "des sulfites", o: "en:sulphur-dioxide-and-sulphites", w: ["vin", "vins", "vino", "abricot sec", "abricots secs", "raisins secs", "sulfite*"] },
      { id: "lupin", l: "Lupin", c: "du lupin", o: "en:lupin", w: ["lupin*", "susslupin*", "altramuz*"] },
      { id: "mollusques", l: "Mollusques", c: "des mollusques", o: "en:molluscs", w: MOLL, x: MOLL_X }
    ],
    kitchen: [["plaques", "Plaques"], ["four", "Four"], ["microondes", "Micro-ondes"], ["airfryer", "Friteuse sans huile"], ["mixeur", "Mixeur"], ["robot", "Robot cuiseur"], ["autocuiseur", "Autocuiseur"], ["riz", "Cuiseur à riz"], ["grillepain", "Grille-pain"], ["barbecue", "Barbecue"]],
    stores: {
      FR: ["Lidl", "Aldi", "Carrefour", "E.Leclerc", "Intermarché", "Auchan", "Super U", "Monoprix", "Picard", "Marché"],
      ES: ["Mercadona", "Lidl", "Carrefour", "Dia", "Alcampo", "Aldi", "Eroski", "Mercado"],
      US: ["Walmart", "Costco", "Trader Joe's", "Kroger", "Target", "Aldi", "Whole Foods"],
      DE: ["Edeka", "Rewe", "Aldi", "Lidl", "Kaufland", "Penny", "Netto"],
      GB: ["Tesco", "Sainsbury's", "Asda", "Aldi", "Lidl", "Morrisons"],
      _: ["Lidl", "Aldi", "Carrefour", "Marché"]
    },
    cur: { US: "USD", GB: "GBP", CH: "CHF", CA: "CAD", MX: "MXN", AU: "AUD", JP: "JPY", BR: "BRL", MA: "MAD", DZ: "DZD", TN: "TND", SN: "XOF", CI: "XOF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN" }
  };
  // plats dont l'allergène fait partie de la recette, sans être dans leur nom (28/12). Pignon de pin : hors de la liste européenne, mais signalé par prudence.
  // « nem » n'y est pas (galette de riz) : il reste « à vérifier », comme tout plat composé.
  const PLUS = {
    gluten: ["pate phyllo", "pates phyllo", "pate filo", "pates filo", "phyllo", "filo", "feuille de brick", "feuilles de brick", "brick a l oeuf", "brick a la*", "brick au*", "brick garni*", "cracker*", "samossa*", "samoussa*", "samosa*", "bagel*", "patisserie", "patisseries", "bohmische knodel", "knodel de boheme", "semmelknodel", "serviettenknodel", "speckknodel", "germknodel", "profiterole*", "chou a la creme*", "choux a la creme*", "eclair au*", "eclairs au*", "crumble*", "far breton*", "flan patissier*", "sable patissier*", "barre cerealiere*", "barres cerealieres*", "jambon en croute", "pate en croute", "gougere*"],
    lait: ["pesto*", "tzatziki*", "gougere*", "salade grecque*", "bohmische knodel", "knodel de boheme", "far breton*"],
    oeufs: ["aioli*", "ailloli*", "bohmische knodel", "knodel de boheme", "surimi*", "gougere*", "far breton*", "salad cream"],
    poisson: ["worcestershire*", "worcester", "produit de la mer", "produits de la mer", "bouillabaisse*"],
    crustaces: ["surimi*", "fruit de mer", "produit de la mer", "produits de la mer"],
    mollusques: ["fruit de mer", "produit de la mer", "produits de la mer"],
    coque: ["fruit a coque*", "fruits a coque*", "pignon*", "pesto*"],
    sulfites: ["marsala", "porto", "madere", "xeres", "champagne", "vermouth*", "sangria"]
  };
  const COQUE_X = ["sans fruit a coque*", "sans fruits a coque*"];
  d.allergens.forEach(a => { if (PLUS[a.id]) a.w.push(...PLUS[a.id]); if (a.id === "coque") a.x.push(...COQUE_X); if (a.id === "gluten") a.x.push("margarine de patisserie", "ginger ale*", "ginger ales"); });
  const mer = d.avoid.find(g => g.id === "mer"); mer.w.push(...PLUS.crustaces, ...PLUS.mollusques);
  [...d.allergens, ...d.avoid].forEach(g => [g.w, g.x].forEach(l => { if (l && !l.av) l.av = l.slice(); })); // listes d'avant le 29/12 : pnHit les lit toujours, une alerte ne peut pas se perdre
  // plats, pains, pâtes, panures et sauces dont l'allergène fait partie de la recette, sans être dans le nom (29/12) : seulement les recettes sûres.
  // Les mots étrangers valent dans toutes les langues de l'app : un produit scanné en Espagne se lit aussi dans l'app en français.
  const RECETTES = [
    // panures, fritures, pains, pizzas, sandwichs
    ["gluten", "panko, breadcrumb*, breaded, battered, empanad*, rebozad*, impanat*, infarinat*, paniert, panierte, panierten, panierter, paniertes, paniermehl, panade, nugget*, tempura*, accras, acras, calamar a la romaine, calamars a la romaine, calmars a la romaine, encornets a la romaine, a la romana, calamares a la andaluza, escalope viennoise, escalopes viennoises, escalope a la viennoise, escalope milanaise, escalopes milanaises, escalope a la milanaise, wiener schnitzel*, chicken schnitzel*, pork schnitzel*, veal schnitzel*, turkey schnitzel*, milanesa*, escalope de ternera, escalope de pollo, escalope de cerdo, flamenquin*, onion ring*, hush pupp*, corn dog*, pain bun, bun, buns, toast, toasts, toastbrot*, hamburger*, cheeseburger*, hamburguesa con queso, hot dog*, hotdog*, perrito caliente, perritos calientes, bocadillo*, bocata*, montadito*, burrito*, panini*, crostini*, bruschetta*, focaccia*, fougasse*, ciabatta*, chapata*, pita, pitas, chapati*, paratha*, pretzel*, pumpernickel*, breadstick*, gressin*, grissini*, colines, reganas, salzstange*, frisell*, fette biscottate, crouton*, picatoste*, migas, sourdough*, challah*, durum, doner, calzone*, pizzett*, flammekueche*, flammkuchen*, bao, baos, blini*, azyme*, panzanell*, salmorejo*, stuffing, frikadelle*"],
    // pâtes, céréales, malt
    ["gluten", "lasagna*, lasana*, penne, pennes, fusilli*, farfalle*, linguine*, linguini*, rigatoni*, bucatini*, tagliatelle*, fettuccine*, fettuccini*, fettucine*, pappardelle*, capellini*, orecchiette*, conchiglie*, tortiglioni*, cannelloni*, canelloni*, canelon*, cappelletti*, agnolotti*, raviole*, vermicelle*, vermicelli*, coquillette*, espagueti*, tallarin*, fideo*, fideua*, noqui*, orzo, orzotto*, udon*, ramen*, chow mein*, lo mein*, gyoza*, wonton*, won ton*, pot sticker*, potsticker*, dumpling*, mac and cheese, mac n cheese, taboule*, tabule*, tabouli*, tabbouleh*, semolina*, semola, semole, semolino, semolini, farro*, graupen*, frik, freekeh, kamut, khorasan, porridge*, multicereale*, flapjack*, weetabix*, malt, malte, maltes, maltee, maltees, malted, malta, malz, malzbier*, panache, carbonade*, carbonnade*, haggis"],
    // pâtisserie
    ["gluten", "galette des rois, galettes des rois, chausson*, friand, friands, vol au vent*, vols au vent, bouchee a la reine, bouchees a la reine, tourtiere*, en croute, boeuf wellington, beef wellington, cornish pasty, pasty, pasties, sausage roll*, bugne*, churro*, bunuelo*, pestino*, polvoron*, mantecado*, alfajor*, rosquilla*, zeppol*, frittell*, hojaldr*, milhojas, napolitana de chocolate, napolitanas de chocolate, palmera de chocolate, palmeras de chocolate, medialuna*, bollo*, bolleria*, cruasan*, ensaimada*, roscon*, rosca de reyes, sfogliatell*, frollin*, ciambell*, plumcake*, hornchen*, plunder*, murbeteig*, dampfnudel*, spekulatius*, donut*, doughnut*, cinnamon roll*, cinnamon bun*, cupcake*, cobbler*, streusel*, speculoos, speculos, quatre quarts, financier, financiers, tostadas francesas, porra, porras, suppli, sable au*, sable breton, sables bretons, sables ecossais, boudoir, boudoirs, cigarette russe, cigarettes russes, tuile aux amandes, tuiles aux amandes, palet breton, palets bretons, chocolatine*, cornet de glace, cornets de glace, cornet classique pour glace, cone, cones, suet pudding*, plum pudding*, christmas pudding*, spotted dick, brandy snap*, bourek*, borek*, burek*, bricks au*, bricks a la*, bricks a l oeuf, brik a*, briks a*, backerbsen"],
    ["gluten oeufs", "spatzle*, spaetzle*, leberspatzle*, kasespatzle*, quenelle*, brownie*, moelleux au*, chouquette*, bizcocho*, magdalena*, savoiardi, savoiardo, biskuit*, scotch egg*, strammer max, nockerl*, schinkennockerl*"],
    ["gluten lait", "cheesecake*, cheese cake*, shortbread*, kouign amann*, cordon bleu*, cordons bleus, croque monsieur*, ficelle picarde, ficelles picardes, bechamel*, mornay, trifle*, welsh rarebit*, grilled cheese*, kiev, kyiv, mozzarella stick*, mozzarellastick*, chicken parmesan, chicken parmigiana, croqueta*, cachopo*, san jacobo*"],
    ["gluten lait oeufs", "tiramisu*, pancake*, french toast*, mille feuille*, millefeuille*, eclair, eclairs, profiterole*, religieuse*, paris brest*, saint honore, clafouti*, canele, caneles, cannele, canneles, baba au*, babas au*, baba al*, savarin*, foret noire, fraisier*, framboisier*, charlotte aux*, charlotte au chocolat, buche patissiere*, buche de noel patissiere*, entremets type opera, panettone*, pandoro*, kouglof*, kougelhopf*, kugelhopf*, gugelhupf*, yorkshire pudding*, toad in the hole, torrija*, crespell*, canederl*, croque madame*, salade cesar, salade caesar, caesar salad*, ensalada cesar, insalata caesar, pastel de nata, pasteis de nata"],
    ["lait oeufs", "crepe, crepes, gaufre, gaufres, gofre*, pain perdu, creme patissiere, creme brulee, creme caramel, creme catalane, crema catalana, creme renversee, creme aux oeufs, creme pasticcera, ile flottante*, iles flottantes, lemon curd*, bearnaise*, sauce hollandaise*, hollandaise sauce*, sauce mousseline, sauce maltaise, salsa holandesa, salsa bearnesa, salsa olandese, sauce cesar, sauce caesar*, caesar dressing*, salsa cesar, salsa caesar, carbonara*, boudin blanc*"],
    ["oeufs", "quatre quarts, madeleine*, macaron, macarons, macaroon*, makrone*, pavlova*, dacquoise*, financier, financiers, souffle, souffles au*, souffles a la*, kasesouffle*, sufle*, sabayon*, zabaglione*, advocaat, eggnog*, egg nog*, glacage royal, pate a choux, pates a choux, cheesecake*, kasekuchen*, frittata*, tortilla espagnole*, shakshuka*, shakshouka*, pan di spagna, tarta de santiago, tocino de cielo, yema, yemas, merengue*, nougat de montelimar, frikadelle*, sauce rouille*, sauce tartare*, tartar sauce*, tartare sauce*, salsa tartar*, salsa bernese, sauce andalouse*, sauce samourai*, sauce cocktail*, cocktailsauce*, cocktailsosse*, salsa rosa, sauce mayo*, mahonesa*, thousand island*, coleslaw*, waldorf*, salade piemontaise*, salade de pomme de terre a la piemontaise, salade de pommes de terre a la piemontaise, salade russe*, ensaladilla*, insalata russa, salade nicoise*, pan bagna*, tortilla di patat*"],
    ["oeufs moutarde", "remoulade*, gribiche*"],
    // laitages et fromages
    ["lait", "pizza*, lasagne*, lasagna*, lasana*, quesadilla*, cheeseburger*, hamburguesa con queso, gratin dauphinois*, kartoffelgratin*, tartiflette*, croziflette*, aligot*, truffade*, fondue savoyarde*, alfredo, ranch dressing*, sauce ranch, half and half, quatre quarts, financier, financiers, madeleine*, panna cotta*, fior di latte, fiordilatte, caffelatte*, cafe viennois, chocolat viennois, capuccino*, cappucino*, irish coffee*, lassi, lassis, raita*, ayran*, labneh*, labne, caseinate*, proteina de suero, proteinas de suero, batido de chocolate, batido de fresa, batido de vainilla, cafe cortado, cuajada*, arequipe*, faisselle*, cancoillotte*, vacherin*, mont d or, epoisses, saint felicien, saint marcellin, fourme d ambert, ossau iraty, neufchatel, brillat savarin, appenzell*, tilsit*, limburger*, havarti*, scamorza*, taleggio*, caciocavallo*, cacio, caprese, parmigiana*, obatzda*, speiseeis, milcheis, sahneeis, softeis, eiscreme*, vanilleeis, schokoladeneis, schokoeis, erdbeereis, nusseis, haselnusseis, walnusseis, stracciatellaeis, eisbecher*, eiskaffee*, idiazabal*, cabrales*, tetilla, bienenstich*"],
    // sauces au soja (le blé en fait partie, sauf le tamari)
    ["gluten soja", "sauce soja*, sauce de soja*, sauce au soja*, soy sauce*, soya sauce*, salsa de soja*, salsa de soya*, salsa di soia*, sojasauce*, sojasosse*, shoyu, teriyaki*, hoisin*"],
    ["soja", "soja*, tamari, natto, okara, edamame*, yakitori*"],
    // fruits à coque, arachides, sésame
    ["coque", "pecan*, cajou*, frangipan*, massepain*, marzipan*, calisson*, nougat*, gianduj*, giandui*, macaron, macarons, financier, financiers, dacquoise*, amandine*, bakewell*, pralin, pralins, pralinat*, krokant*, mendiant, mendiants, nutella*, orgeat, touron*, romesco*, ajoblanco*, ajo blanco, garrapinadas, tarta de santiago, waldorf*, paris brest*, bienenstich*, zimtstern*, linzer, linzertorte*, cantucc*, ricciarell*, panforte*, baci di dama"],
    ["coque gluten", "baklava*, baclava*, baklawa*"],
    ["gluten", "linzer, linzertorte*, cantucc*, panforte*, ajoblanco*, ajo blanco"],
    ["arachides", "cacahu*, cacahou*, groundnut*, satay*, sate, satesauce*, satespiess*, mafe, maafe, pad thai*, bo bun*, bobun*, gado gado, manises, spagnolette, pb j, pbj"],
    ["sesame", "hoummous*, hoummos, hommous*, hommos, houmos, halva*, helva*, gomasio*, gomashio*, zaatar*, za atar*, furikake*, baba gan*, baba ghan*, moutabal*, mutabal*"],
    ["coque sesame", "dukkah*, dukka, duqqa"],
    // moutarde, céleri, lupin, sulfites
    ["moutarde", "dijonnaise*, piccalilli*, mostarda*, palette a la diable*, sauce robert"],
    ["celeri", "mirepoix*, waldorf*, soffritto*, suppengrun*"],
    ["lupin", "altramuc*, tremoco*"],
    ["sulfites", "raisin sec, abricot seche, abricots seches, dried apricot*, albaricoque seco, albaricoques secos, orejones, albicocca secca, albicocche secche, getrocknete aprikose*, trockenaprikose*, uva passa, uva sultanina, sultanine*, prosecco*, cremant*, lambrusco*, kir, tinto de verano, boeuf bourguignon*, beef bourguignon*"],
    // poissons, crustacés, mollusques
    ["poisson", "caviar, anchoiade*, anchoyade*, brandade*, gravlax*, gravadlax*, poutargue*, boutargue*, bottarga*, coregone*, tanche, tanches, silure*, lamproie*, baudroie*, alose*, barracuda*, thazard*, bourride*, matelote*, sashimi*, kipper*, nuoc man, nuocmam, salade nicoise*, pan bagna*, halibut*, sea bass*, sea bream*, swordfish*, catfish*, monkfish*, whitefish*, rockfish*, bluefish*, dogfish*, lumpfish*, snapper*, pollock*, plaice*, flounder*, grouper*, whiting*, whitebait*, perch, pike, eel, eels, skate, lox, walleye*, bacaladilla*, rodaballo*, bonito, bonitos, melva*, mojama*, ventresca*, pescadit*, pescait*, palometa*, perca, percas, mero, meros, pargo*, jurel*, congrio*, anguila*, raya, corvina*, besugo*, gulas, marmitako*, emperador, filete de rosada, filetes de rosada, rosada a la plancha, seeteufel*, wels, hecht*, brathering*, schillerlocke*, anguilla*, dentice, ricciola*, tonnat*, bagna cauda*"],
    ["poisson gluten", "pissaladiere*, backfisch*, fish finger*, fish stick*, palitos de merluza, palitos de pescado, varitas de merluza, varitas de pescado"],
    ["crustaces", "nantua, cigale de mer, cigales de mer, sauce armoricaine*, percebe*, pouce pied, pouces pieds, etrille*, crayfish*, crawfish*, carabinero*, necora*, centollo*, buey de mar, quisquilla*, jaiba*, granseola*, grancevola*"],
    ["mollusques", "vongole*, pieuvre*, supion*, lambi, lambis, octopus*, cuttlefish*, snail*, whelk*, cockle*, abalone*, conch, winkles, periwinkle*, navaja*, berberecho*, caracol, caracoles, zamburina*, chocos fritos, chocos con papas, chocos a la plancha, chocos en su tinta, choco frito, puntillita*, rabas, bigaro*, pota, potas, coquina*, cannolicch*"],
    ["mollusques gluten", "tielle*"],
    ["crustaces mollusques", "frutti di mare, allo scoglio, alla pescatora"],
    // pluriels sans « s » (les autres : pnAuSing), et singuliers oubliés
    ["gluten", "accra, acra, focacce, tigell*, crocchett*, pappardell*, cannellon*, tartina, barquillo*, nudel*, dominostein*, varita de merluza, varita de pescado, palito de merluza, palito de pescado"],
    ["lait", "pannacotta*, mozzarelle, burrate, ricotte, boursin*, babybel*"],
    ["gluten lait", "pizzen"],
    ["gluten lait oeufs", "panettoni, pandori, fars bretons"],
    ["gluten lait oeufs coque", "opera"],
    ["oeufs", "flanes, frittate"],
    ["poisson", "atunes, fishcake*, peces espada"],
    ["mollusques", "coques"],
    ["sulfites", "orejon"],
    // noms tapés seuls, sans le nom exact de la base : fromages, poissons, pains, produits très connus (jamais un mot qui a un autre sens courant)
    ["lait", "mimolette*, emmenthal*, leerdammer*, maasdam*, jarlsberg*, rocamadour*, selles sur cher, valencay, crottin, crottins, sainte maure, cabecou*, picodon*, pelardon*, banon, laguiole, etorki, brocciu, brousse, brousses, bleu de gex, bleu des causses, bresse bleu, fourme, fourmes, saint agur, saint moret, st moret, kiri, vache qui rit, philadelphia*, carre frais, carres frais, stracciatella*, boulette d avesnes, boulettes d avesnes, pouligny saint pierre, danette*, flanby*, frappuccino*, milka*, snickers"],
    ["poisson", "capelan*, tacaud*, lavaret*, pagre*, saint pierre, saints pierres, marlin, marlins, gardon, gardons, legine*, civelle*, pibale*, orphie*, lompe, lompes, mostelle*, pageot*, loup grille, loup au fenouil, loup en croute de sel, loup de l atlantique, filet de loup, filets de loup, pave de lieu, dos de lieu, pave de bar, dos de bar, sabre noir, filet de grenadier, dos de grenadier, filet d empereur, bacalhau*, garum, colatura di alici, katsuobushi*"],
    ["crustaces", "king crab*, snow crab*, crab cake*"],
    ["mollusques", "clovisse*, couteau a la plancha, couteaux a la plancha, couteaux persilles, couteaux au beurre"],
    ["gluten", "boule de campagne, miche, miches, cramique*, couque, couques, craquelin*, piadin*, croque, croques, twix, oreo*, chocapic*"],
    ["gluten lait", "kit kat*, kitkat*"], ["gluten sesame", "simit, simits"], ["coque lait", "toblerone*, pralinoise*"], ["coque gluten lait", "ferrero rocher*, kinder bueno*"],
    // restes de la vérification du 29/12 (30/12) : noms sûrs qui n'alertaient pas encore
    ["lait", "chocolat blanc, chocolats blancs, white chocolate*, chocolat chaud, chocolats chauds, hot chocolate*, cheese burger*, st nectaire, mozza, mozzas, bufala, brebis basque, clam chowder*"],
    ["gluten", "mac cheese, mac n cheese, macaroni cheese, boulghour*, boulgour*, bulgur*, knodel*, pastilla, pastillas, pastilla au*, pastillas au*, pastilla aux*, pastilla de poulet*, pastilla de pigeon*, pastilla marocaine*, pastilla de pollo*, pastilla de pichon*, pastilla di pollo*, pastela de pollo*, chicken pastilla*, hahnchen pastilla*, ale, ales, pale ale*"],
    ["gluten lait", "tuna melt*"], ["oeufs", "mousse au chocolat, mousses au chocolat"], ["gluten lait oeufs", "buche de noel, buches de noel, schwarzwalder kirschtorte*"],
    ["coque gluten", "corne de gazelle, cornes de gazelle"], ["gluten poisson crustaces mollusques", "fritto misto di mare"],
    ["gluten oeufs", "biscuit cuillere, biscuit a la cuillere, biscuits cuillere, biscuits a la cuillere, boudoir, boudoirs"],
    ["oeufs", "creme anglaise*, cremes anglaises, tamagoyaki*, sauce samourai*, sauce rouille"],
    ["coque", "turron*"], ["soja", "yuba, tonyu"], ["arachides", "snickers, reese s, reeses"], ["moutarde", "mustard*, savora"], ["lupin", "tramousse*"], ["sulfites", "cava, cavas, martini, martinis, muscat de rivesaltes, muscat de beaumes*, muscat de frontignan"]
  ];
  RECETTES.forEach(([ids, l]) => ids.split(" ").forEach(id => { const L = l.split(", "); d.allergens.find(a => a.id === id).w.push(...L); if (/^(crustaces|mollusques)$/.test(id)) mer.w.push(...L); }));
  // ce que ces mots désignent d'autre, sans l'allergène ; « | » = avec ou sans ponctuation à cet endroit
  const FORET = ["jambon", "jambon cru", "jambon fume", "saucisse", "saucisse paysanne", "speck"].map(c => c + " de foret noire, " + c + " de la foret noire, " + c + " | foret noire").join(", ");
  const SAUF = {
    gluten: "pastilla refrescante*, pastillas refrescantes, pastilla de menta*, pastillas de menta*, pastilla de caramelo*, pastillas de caramelo*, pastilla para*, pastillas para*, piruleta | pastilla, without fat | pan, courge d hiver | spaghettis, calabaza espagueti*, espagueti de mar, espaguetis de mar, cangrejo | migas, migas o patas, atun | migas, bonito | migas, osobuco a la milanesa, ossobuco a la milanesa, osobuco de ternera a la milanesa, ossobuco de ternera a la milanesa, ossobuco de boeuf a la milanesa, potato dumpling*, pomme de terre dumpling*, pork and beef stuffing, porc and boeuf stuffing, frittella di patate, frittelle di patate, frittella di pomme de terre, frittelle di pomme de terre, dragee streusel, schokostreusel, schoko streusel, zuckerstreusel, bunte streusel, farine | manioc, farine | pomme de terre, hamburger pannfisch, snow cone*, cone de frites, cones de houblon, sauce soja | tamari, sirop | pancake*, sirop de pancake*, sirop a pancake*, sirop pour pancake*, pancake syrup, crepe syrup, crepe sirop, crepe sirup, pancake sirup, per crepe, per pancake, sirope para crepe*, sirope para tortitas, vermicelle de riz, vermicelles de riz, vermicelle de soja, vermicelles de soja, vermicelles d amidon de haricot, vermicelles de haricot*, vermicelle au chocolat, vermicelles au chocolat, vermicelles de sucre, vermicelles multicolores, rice vermicelli, riz vermicelli, reis vermicelli, vermicelli di riz, vermicelle haricot mungo, vermicelli di edamame, vermicelli di soja, vermicelli di riso, vermicelli di soia, fideos de arroz, macarrao de arroz, fideos de soja, tallarines de arroz, taboule de quinoa, taboule au quinoa, taboule quinoa, taboule de chou fleur, taboule de sarrasin, taboule de millet, brillat savarin, mille feuille d*, mille feuilles d*, millefeuille d*, millefeuilles d*, milhojas de*, terre | charlotte, " + FORET + ", en croute de sel, en croute d herbe*, en croute d epice*, en croute de sesame, en croute de noix*, en croute de noisette*, en croute de parmesan, en croute de moutarde, bo bun*, bun bo*, bun cha*, panache d*, haricots panaches, haricots verts panaches, flageolets panaches, legumes panaches, craquelin de riz, craquelins de riz, craquelin au riz, craquelins au riz, croque au sel, croques au sel, de malte, migas de*, helado mantecado, helado de mantecado, semola de maiz, semola de arroz, semola di mais, semola di riso, quenelle de fromage blanc",
    lait: "sucre | glace, potato pancake*, pomme de terre crepe*, courgette pancake*, courgette crepe*, zucchini pancake*, dumpling half and half, dumplings half and half, croqueta de patata*, croquetas de patata*, croqueta de pomme de terre, croquetas de pomme de terre, nuggets o croquetas, croquetas empanadas, corn flakes | sucres | glaces au sucre, sirop | pancake*, sirop de pancake*, sirop a pancake*, sirop pour pancake*, pancake syrup, crepe syrup, crepe sirop, crepe sirup, pancake sirup, per crepe, per pancake, sirope para crepe*, sirope para tortitas, base de pizza*, base pour pizza*, pate a pizza*, pates a pizza*, pate pizza, pour pizza*, per pizza, para pizza, for pizza, fur pizza, sauce pizza, pizza sauce*, pizzasauce*, pizza marinara, masa de pizza, pizza dough, pizza crust, pizza base*, pizzateig, pizzaboden, lasagnes crues, lasagnes seches, feuille de lasagne*, feuilles de lasagne*, plaque de lasagne*, plaques de lasagne*, pates a lasagne*, lasagna sheet*, lasagne sheet*, placas de lasana, laminas de lasana, sfoglie per lasagne, lasagneplatte*, lasagneblatt*, mille feuille d*, mille feuilles d*, millefeuille d*, millefeuilles d*, terre | charlotte, " + FORET + ", crepe dentelle*, crepes dentelle*, pancake dentelle*, pancakes dentelle*, crepe wafer*, pancake wafer*, crepe chinoise, crepes chinoises | pour canard laque | crepes seules, crepes chinoises, crepe indienne, crepes indiennes, petites crepes epaisses, pate a quatre quarts, facon quatre quarts, bearnaise vegane, garbure bearnaise, poule au pot bearnaise",
    oeufs: "mousse au chocolat vegetale*, mousses au chocolat vegetales, mille feuille d*, mille feuilles d*, millefeuille d*, millefeuilles d*, brillat savarin, terre | charlotte, " + FORET + ", crepe dentelle*, crepes dentelle*, pancake dentelle*, pancakes dentelle*, crepe wafer*, pancake wafer*, crepe chinoise, crepes chinoises | pour canard laque | crepes seules, crepes chinoises, crepe indienne, crepes indiennes, petites crepes epaisses, riz | blanc | souffle, ble | dur | souffle, frit et souffle, a la creme caramel, para bizcochos, yema de esparrago*, yemas de esparrago*, cheesecake | sans cuisson, cheesecake | without baking, no bake cheesecake*, sirop | pancake*, sirop de pancake*, sirop a pancake*, sirop pour pancake*, pancake syrup, crepe syrup, crepe sirop, crepe sirup, pancake sirup, per crepe, per pancake, sirope para crepe*, sirope para tortitas, " + ["riz", "mais", "ble", "quinoa", "millet", "sorgho", "sarrasin", "epeautre", "amarante", "avoine", "orge", "pain", "snack", "snacks", "cracker", "crackers", "biscuit", "biscuits", "aperitif", "aperitifs", "anneaux", "petales", "grains", "chips", "complet"].map(c => c + " | souffle, " + c + " | souffles").join(", ") + ", garbure bearnaise, poule au pot bearnaise",
    poisson: "caviar d aubergine*, caviar de tomate*, caviar de legume*, caviar d olive*, caviar de courgette*, caviar de poivron*, caviar de lentille*, caviar d algue*, caviar d artichaut*, caviar de champignon*, caviar de betterave*, caviar de carotte*, caviar vegetal, citron caviar, galletas emperador, galleta emperador, pouligny saint pierre",
    coque: "macaron a la noix de coco, macarons a la noix de coco, macaron coco, macarons coco, nougat mou, erdnuss krokant, sesam krokant, cacahuete krokant, cacahuetes krokant, sesame krokant, graines de sesame krokant, nougatine aux cacahuetes, terre | amandine",
    sesame: "halva | aux carottes, halva de carotte*, halva | a la semoule, halva de semoule, halva | carrot, halva | semolina, halva carotte*, halva zz carotte*, halva semoule*, halva zz semoule*, carrot halva*, semolina halva*",
    sulfites: "prune raisin sec, prunes raisin sec, pruneau raisin sec, pruneaux raisin sec",
    mollusques: "courge d ete | saint jacques, a coques, en coques, sans coques, avec coques, oeufs coques, coques d*, coques vides"
  };
  // un mot étranger qui a deux sens (« Waffelkekse » : gaufrettes ; « tortitas de arroz » : galettes de riz ; « Limburger » n'est pas un burger) : [le nom d'origine, le mot français lu à sa place]
  const GAUFRES = [/ (?:[a-z]*mais|reis|getreide|eis|dinkel|knusper|knabber)waffel| waffel(?:keks|roll|horn|tut|geback|schnitt)| gefullte [a-z |]*waffel| (?:praline|riegel) [a-z |]*waffel| waffel mit [a-z]*fullung| waffle (?:biscuit|cone|base)| (?:rice|maize|corn) waffle| chocolate bar [a-z |]*waffle| tortitas? de (?:arroz|maiz|cereales) | (?:crispy|peking) duck | canard laque /, / (?:gaufre|crepe|pancake|waffle)s?(?= )/g];
  const PAIRES = {
    gluten: [[/ (?:lim|regens|strass|salz|wurz|augs|magde|frei|branden|mecklen|olden|vege|veggie)burger[a-z]* | hamburger (?:hackbeef|hackst|rauchfl|speck|pannf|labsk|aal)/, / hamburgers?(?= )/g], [/ (?:manzo|vitello|maiale|tacchino|ternera|vacuno|buey|cerdo|pavo) /, / hamburgers?(?= )/g], [/^ tamari(?:llo|nd)?[a-z]* /, / sauce soja(?= )/g]],
    lait: [GAUFRES, [/ laits? (?:de |d )?(?:soja|avoine|amandes?|riz|coco) | (?:soy|soya|oat|almond|coconut|rice) milk | leche de (?:soja|soya|avena|almendras?|coco|arroz) | latte di (?:soia|mandorl[ae]|avena|riso|cocco) | (?:soja|hafer|mandel|kokos|reis)(?:milch|drink) /, GAUFRES[1]], [/ pizza(?:teig|boden|sauce)[a-z]* /, / pizzas?(?= )/g]], oeufs: [GAUFRES]
  };
  d.allergens.forEach(a => { if (SAUF[a.id]) (a.x = a.x || []).unshift(...(PAIRES[a.id] || []), ...new Set([].concat(...SAUF[a.id].split(", ").map(e => [e, e.replace(/ \|/g, "")])))); });
  // plat annoncé végane, ou sans lait, sans œuf : les mots de recettes ne comptent pas (« Pancakes véganes ») ; ceux d'avant, si
  const VEGAN = / (?:vegan[a-z]*|vegetalien[a-z]*) /;
  LAIT.sauf = [VEGAN, / (?:sans (?:lait|produits? laitiers?)|sin leche|ohne milch|milchfrei[a-z]*|senza latte|dairy free|milk free) /]; OEUF.sauf = [VEGAN, / (?:sans oeufs?|sin huevos?|ohne eier?|eifrei[a-z]*|senza uov[ao]|egg free|eggless) /];
  return (PN.d = d);
}
// pays : réglage du profil s'il existe (lot L1, pays des aliments), sinon la région du téléphone (« fr-FR » → FR)
function pnRegion() {
  const c = (Store.get("profile", {}) || {}).country; if (c && /^[A-Z]{2}$/.test(c)) return c;
  const m = String((typeof navigator !== "undefined" && navigator.language) || "fr-FR").match(/[-_]([A-Za-z]{2})\b/);
  return m ? m[1].toUpperCase() : "FR";
}
function pnCurrency() { return PN().cur[pnRegion()] || "EUR"; }
function pnCurSymbol(cur) { try { return (0).toLocaleString("fr-FR", { style: "currency", currency: cur, minimumFractionDigits: 0 }).replace(/[\d\s\u00a0\u202f,.]/g, "") || cur; } catch (e) { return cur; } }

// ---------- repérer les aliments ----------
function pnNorm(s) { return String(s || "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
// la même, en gardant la place de la ponctuation (« | ») : « Courge, spaghetti » n'est pas une courge spaghetti (29/12)
function pnNormP(s) { return String(s || "").split(/[,;:&+\/()[\]{}|·•…"«»\n]+|\s[-–—]\s|\.\s/).map(pnNorm).filter(Boolean).join(" | "); }
const pnSansP = s => s.replace(/ \|(?= )/g, "");
// le même texte au singulier (« Camemberts », « Crèmes brûlées ») ; les exceptions y sont lues au singulier aussi (« Haricots beurres »)
const pnAuSing = s => s.replace(/([a-z]+)s(?= )/g, (m, a) => a.length < 3 || /(?:s|oi|ai|ou|^san)$/.test(a) ? m : a); // « viennois », « maïs », « houmous », « sans » restent
const pnXAuSing = x => x && (x.si || (x.si = [...new Set(x.flatMap(e => typeof e === "string" ? [e, pnAuSing(" " + e + " ").trim()] : [e]))]));
// une liste de mots → une seule expression, gardée sur la liste : « mot » entier ou « mot* » début de mot
function pnRx(w) {
  if (!w.rx || w.rxn !== w.length) { const deb = w.filter(e => e.endsWith("*")).map(e => e.slice(0, -1)), mot = w.filter(e => !e.endsWith("*")); w.rxn = w.length; w.rx = new RegExp(" (?:(?:" + (mot.join("|") || "\\|") + ") |(?:" + (deb.join("|") || "\\|") + "))"); }
  return w.rx;
}
// retire les expressions qui ne contiennent pas l'allergène (« lait de coco ») ; nom : le nom entier, tel qu'écrit
function pnMoins(s, x, nom = s) {
  (x || []).forEach(e => { if (typeof e !== "string") { if (e[0].test(nom)) s = s.replace(e[1], " "); return; } const b = e.endsWith("*") ? e.slice(0, -1) : e; if (e[0] === "!" || !s.includes(" " + b)) return; if (/^sans fruits? /.test(e)) s = s.replace(new RegExp("( ou)? " + b + "[a-z0-9]*(?= )", "g"), (m, ou) => ou ? m : " "); else if (b !== e) s = s.replace(new RegExp(" " + b.replace(/\|/g, "\\|") + "[a-z0-9]*(?= )", "g"), " "); else s = s.split(" " + e + " ").join("  "); });
  return s;
}
// norm : pnNormP. Une expression exclue (x) ne traverse pas une ponctuation, sauf « | » écrit. La lecture d'avant (listes .av, sans ponctuation) compte toujours : aucune alerte ne peut se perdre.
function pnHit(norm, w, x) {
  const s = " " + norm + " ", p = pnSansP(s), rx = pnRx(w), q = pnAuSing(s), un = q !== s && rx.test(pnSansP(q)); if (!un && !rx.test(p)) return false;
  if ((x || []).some(e => e[0] === "!" && p.includes(" " + e.slice(1) + " "))) return false; // « !sans gluten » : annonce l'absence
  const annonce = w.sauf && !/ (?:pas|non|not|no|nicht|kein|keine) (?:[a-z]+ ){0,2}(?:vegan|vegetalien)/.test(p) && w.sauf.some(r => r.test(p));
  return (!annonce && (rx.test(pnSansP(pnMoins(s, x))) || (un && rx.test(pnSansP(pnMoins(q, pnXAuSing(x), s)))))) || (!!w.av && pnRx(w.av).test(pnMoins(p, x && x.av)));
}
// réglages actifs : groupes « je ne mange pas » (choisis, du régime, ou écrits), mots libres, groupes d'allergènes écrits (« gluten »), allergies
function pnPrefs() {
  const sp = Store.get("profile", {}) || {}, P = PN();
  const av = new Set([...(sp.avoid || []), ...((P.dietAvoid[sp.diet] || []))]);
  // mots libres : au singulier, sans les petits mots ; un nom de groupe (« poissons », « laitages », « gluten ») vaut tout le groupe
  const words = [], gr = new Set(), inc = [], G = pnGroupes(), GT = pnGroupesTr();
  String(sp.avoidTxt || "").split(/[,;\n]+/).map(pnNorm).filter(w => w.length >= (pnTr() ? 2 : 3)).forEach(t => { // « Ei » en allemand (28/12)
    const l = t.split(" ").filter(x => x && !PN_PETITS.has(x)); if (!l.length) return; const cle = l.map(pnSing).join(" "), g = G[cle] || GT[cle];
    const court = pnTr() && !I18N.lang.startsWith("de") /* mots collés : « Aalfilet » */ && l.length === 1 && l[0].length <= 3 && typeof AL === "object" && AL.mots && alMot(l[0], alLgs()), mot = (L, tr) => ({ t: l.join(" "), tr: !!tr, l: L.map(x => ({ s: pnSing(x), deb: x.length >= (tr ? 4 : 3) && !(court && !tr) && pnSing(x) === x ? x : null })) }), met = y => { if (y[0] === "a") av.add(y[1]); else gr.add(y[1]); };
    if (g) return met(g); const W = [mot(l)]; let vu = false;
    pnTraduits(t).forEach(fr => { const m = fr.split(" ").filter(x => x && !PN_PETITS.has(x)), h = G[m.map(pnSing).join(" ")]; if (h) { met(h); vu = true; } else if (m.length) W.push(mot(m, true)); }); // mot tapé dans la langue de l'app : ses mots français aussi (28/12)
    words.push(...W); if (!vu) inc.push({ t, W }); });
  return { av, words, gr, inc, al: new Set(sp.allergies || []), sig: JSON.stringify([sp.diet, sp.avoid, sp.avoidTxt, sp.allergies, typeof AL !== "undefined" && AL.byName ? AL.pays : "", pnTr() ? I18N.lang + (AL.mots ? 1 : 0) + Object.keys(I18N.loaded).length : ""]) };
}
// « poulets » = « poulet », « noix » reste comparable à « noix » : même règle des deux côtés
function pnSing(w) { return w.length > 3 ? w.replace(/[sx]$/, "") : w; }
var PN_PETITS = new Set(["de", "du", "des", "d", "la", "le", "les", "l", "au", "aux", "a", "et", "en", "pas", "sans", "un", "une", "tout", "toute", "tous", "toutes"]);
function pnGroupes() {
  if (PN.g) return PN.g; const g = {}, k = x => pnNorm(x).split(" ").filter(y => !PN_PETITS.has(y)).map(pnSing).join(" ");
  PN().allergens.forEach(a => g[k(a.l)] = ["g", a.id]); PN().avoid.forEach(a => g[k(a.l)] = ["a", a.id]);
  [["laitage", "a", "laitiers"], ["lactose", "a", "laitiers"], ["fruit mer", "a", "mer"], ["cacahuete", "g", "arachides"], ["bovin", "a", "boeuf"]].forEach(([m, t, id]) => g[m] = [t, id]);
  return (PN.g = g);
}
// ---------- autres langues (28/12) ----------
const pnTr = () => typeof I18N === "object" && I18N.chain.length > 0 && typeof t === "function";
// groupes écrits dans la langue de l'app : les noms traduits des allergènes et des aliments, et quelques mots courants
const PN_SYN = { shellfish: "a:mer", seafood: "a:mer", nut: "g:coque", nuss: "g:coque", nusse: "g:coque", "nut allergy": "g:coque", "frutta secca": "g:coque", "fruto seco": "g:coque", lactosa: "a:laitiers", laktose: "a:laitiers", lattosio: "a:laitiers", soy: "g:soja", soya: "g:soja", soybean: "g:soja", mollusc: "g:mollusques", mani: "g:arachides", meat: "a:viande", carne: "a:viande", fleisch: "a:viande" };
function pnGroupesTr() {
  if (!pnTr()) return {}; const c = I18N.lang + Object.keys(I18N.loaded).length; if (PN.gt && PN.gt.c === c) return PN.gt.g;
  const g = {}, k = x => pnNorm(x).split(" ").filter(y => !PN_PETITS.has(y)).map(pnSing).join(" ");
  Object.keys(PN_SYN).forEach(m => g[k(m)] = PN_SYN[m].split(":"));
  PN().allergens.forEach(a => g[k(t(a.l))] = ["g", a.id]); PN().avoid.forEach(a => g[k(t(a.l))] = ["a", a.id]);
  PN.gt = { c, g }; return g;
}
// mot tapé → ses mots français possibles (« Thunfisch » → « thon appertisé », « thon »)
var _pnTrad = new Map();
function pnTraduits(m) {
  if (!pnTr() || typeof AL !== "object" || !AL.mots) return []; const k = I18N.lang + AL.pays + "|" + m; if (_pnTrad.has(k)) return _pnTrad.get(k);
  let L = alMot(m, alLgs()); if (!L) { const x = alFrMots(m, true); L = x !== m ? [x] : []; }
  L = [...new Set([].concat(...L.map(x => x.split(" ou "))).map(pnNorm).filter(Boolean))]; _pnTrad.set(k, L); return L;
}
// mots écrits qui ne correspondent à aucun aliment : on le dit, au lieu de faire croire qu'ils comptent
function pnInconnus() {
  if (!pnTr() || typeof AL !== "object" || AL.state !== "ok" || !AL.mots) return [];
  const I = pnPrefs().inc; if (!I.length) return [];
  const T = AL.foods.map(f => [pnNorm(f.name).split(" "), pnNorm(alNom(f.name)).split(" ")]);
  return I.filter(x => !alMot(x.t, alLgs()) && !T.some(y => x.W.some(w => pnMot(y[w.tr ? 0 : 1], w)))).map(x => x.t);
}
const pnIncTxt = () => { const l = pnInconnus(); return l.length ? t("Mot pas reconnu : {0}. Essaie un autre mot. Pour une allergie, coche-la dans « Allergies ».", l.join(", ")) : ""; };
// étiquette (« Lait », « Porc ») dans la langue de l'app ; l'allemand garde ses majuscules. Un mot écrit par la personne reste tel quel.
const pnBas = s => pnTr() && I18N.lang.startsWith("de") ? s : s.toLowerCase();
const pnLab = l => { const s = String(l); return pnTr() && (PN().allergens.some(a => a.l === s) || PN().avoid.some(a => a.l === s) || PN().diets.some(a => a[1] === s)) ? pnBas(t(s)) : s.toLowerCase(); };
const pnDit = (s, v) => { if (!pnTr()) return s.replace("{0}", v); const r = t(s, v); ["⚠︎ " + r, "⚠️ " + r, r.charAt(0).toUpperCase() + r.slice(1)].forEach(x => I18N.done.add(x)); return r; };
const pnPlat = n => { let x = n; if (pnTr() && typeof alNom === "function") { x = alNom(n); if (x === n) x = alNom(mtShort(n)); } return pnBas(mtShort(x)); };

// tous les mots de l'expression sont dans le nom, au singulier ou au pluriel ; un début de mot tapé (« champi ») marche aussi
function pnMot(toks, w) { return w.l.every(m => toks.some(t => pnSing(t) === m.s || (m.deb && t.startsWith(m.deb)))); }
var _pnMemo = { sig: null, m: null }; // var : utilisable même pendant le 1er dessin
// { al: ["Lait", "Gluten"], av: "Porc" } ou null : seulement ce que la personne a coché
// Famille officielle de l'aliment (base du pays, aliments.js) → allergène, quand son nom ne le dit pas (« Brosme », « Edam », « Ciabatta ») :
// une alerte ne doit pas dépendre d'une liste de mots. Laits et fromages végétaux, pains sans gluten : à part.
var PN_FAM = { poisson: ["poisson", ["poisson", "crustaces", "mollusques"]], fromage: ["lait"], laitier: ["lait"], oeuf: ["oeufs"], pain: ["gluten"] };
function pnFam(f, n) {
  const x = typeof alFiche === "function" && alFiche(f), r = x && PN_FAM[x.fam]; if (!r) return "";
  if (r[0] === "lait" && /\b(soja|coco|amandes?|avoine|riz|vegeta\w*|vegan|sans lait)\b/.test(n) || r[0] === "gluten" && /\bsans gluten\b|\btortillas?\b.*\bmais\b/.test(n)) return "";
  if (/\bgrenouilles?\b/.test(n)) return "";
  if (r[1] && PN().allergens.some(a => r[1].includes(a.id) && pnHit(n, a.w.av || a.w, a.x))) return ""; // crevette, moule… : déjà dit par le nom. Listes d'avant le 29/12 seulement (« octopus » dans une marque n'efface pas « Poisson »)
  return r[0];
}
// Hors français (28/12) : expressions étrangères qui ne contiennent pas l'allergène qu'elles nomment (« trigo sarraceno » : sarrasin).
// L'exception ne vaut que si l'expression est le NOM ENTIER, ou le nom exact d'une fiche de nos bases. Dans un plat (« Blinis de trigo sarraceno »),
// l'alerte reste : on y met souvent du blé, du beurre… [expression, remplacée par (seule), mots français à garder en plus (plat)].
const PN_SEULS = [[/\btrigo\s+sarraceno\b/i, "sarraceno", ""], [/\bcolinabos?\b/i, "chou rave", ""], [/\bmanteca\s+de\s+cerdo\b/i, "", "beurre"], [/\b(?:turkey\s+hams?|(?:puten|h(?:ä|ae?)hnchen)schinken)\b/i, "", "jambon"],
  [/\b(?:zimt|nuss|rosinen)[\s-]?schnecken?\b/i, "", "escargot"], [/\bweinbergschnecken?\b/i, "", "vin"]];
const pnSeul = (s, r) => { const x = String(s).trim(), m = x.match(r); return !!m && (m[0].length === x.length || (typeof alInverse === "function" && !!alInverse(x))); };
// seule exception gardée dans un plat : le lait de soja, comme « lait de soja » en français
const pnColle = s => pnTr() ? PN_SEULS.reduce((x, [r, v]) => v && pnSeul(s, r) ? x.replace(r, v) : x, String(s).replace(/\bleche\s+de\s+soya\b/gi, "soja")) : s;
const pnGarde = s => pnTr() ? PN_SEULS.filter(([r, , v]) => v && r.test(s) && !pnSeul(s, r)).map(x => " zz " + x[2] + " zz ").join("") : "";
// Un aliment de nos bases a déjà son nom français exact : pas de lecture par morceaux.
const pnMorceaux = s => { const p = pnTr() && typeof alFrMots === "function" && AL.byName && !AL.byName.has(s) && !alInverse(s) ? String(s).replace(/\(pan\)/gi, " ").split(/[,;:&+/()\[\]|·•]+|\s[-–—]\s|\.\s/).filter(x => x.trim()) : []; return p.length > 1 ? p.map(x => alFrMots(x.trim(), true)).join(" zz ") : null; };
// « Crème de sésame » toute seule : des graines broyées (tahini), pas de lait. Dans un plat (« Tarte à la crème de sésame »), l'alerte lait reste (décision de Vuthy, 28/12).
// Pas d'exception si l'étiquette annonce du lait (celle de l'aliment, ou celle du produit du même nom dans « Mes aliments » : un aliment récent n'a plus la sienne),
// ni si le nom ou la marque contient une autre écriture ou un emoji (« Crème de sésame 🥛 »). Même règle dans toutes les langues.
const PN_SESAME = /^(creme de sesame|creme de gergelim|creme de sesamo|sesame cream|crema d[ei] sesamo)$/, PN_LAIT = /milk|lait|lact|leche|leite|latte|milch|dairy/i;
function pnSesame(f) {
  if (!PN_SESAME.test(pnNorm(f.name)) || !/^[\p{Script=Latin}\p{M}\s'’.-]+$/u.test(f.name) || /(?!\p{Script=Latin})\p{L}|\p{Emoji_Presentation}/u.test(f.brand || "")) return false;
  const x = pnMiens().get(pnNorm(f.name));
  // aliment récent dont on ne retrouve ni la fiche ni le produit (effacé, renommé dans « Mes aliments ») : étiquette inconnue, l'alerte par le nom reste
  if (f.src === "récent" && !foodFid(f) && !pnEt(f).length && !(x && (!f.brand || x.br.has(f.brand)))) return false;
  return ![...pnEt(f), ...(x ? x.al : [])].some(t => PN_LAIT.test(t));
}
// « boisson végétale », « lait végétal », « bebida vegetal » sans dire de quoi : avoine, soja ou amande le plus souvent, l'alerte le dit (29/12)
function pnVegetal(n) {
  return /\b(?:boissons? vegetales?|laits? vegeta(?:l|ux)|lait(?: entier)? vegetale?|leches? vegetal(?:es)?|bebidas? vegetal(?:es)?|latte vegetale|bevand[ae] vegetal[ei]|pflanzen(?:milch|drink)|plant(?: based)? (?:milk|drink))\b/.test(pnSansP(n)) && !/\b(?:avoine|soja|soya|soia|amandes?|riz|coco|noisettes?|noix|cajou|epeautre|chataignes?|chanvre|pois|quinoa|millet|sarrasin|lin|sesame|orge|avena|arroz|riso|almendras?|mandorl[ae]|avellanas?|nocciol[ae]|reis|mandel|hafer|kokos|oat|rice|almond|soy|coconut|cashew|hazelnut|hemp|pea|cartamo|alpiste|chufa)\b/.test(n) ? n + " | avoine | soja | amande" : n;
}
const pnEt = f => Array.isArray(f.allergens) ? f.allergens : []; // étiquette ; une forme inattendue (texte, objet) ne bloque pas la recherche
function pnFlags(f) {
  if (!f || !f.name) return null;
  const pr = pnPrefs(); if (!pr.av.size && !pr.words.length && !pr.gr.size && !pr.al.size) return null;
  if (!_pnMemo || _pnMemo.sig !== pr.sig || !_pnMemo.m) _pnMemo = { sig: pr.sig, m: new Map() };
  const ses = pnSesame(f), key = (ses ? "s|" : "") + foodFid(f) + "|" + f.name + "|" + (f.brand || "") + "|" + pnEt(f).join(",") + (typeof AL === "object" && AL.mots && I18N.chain.length ? "|" + I18N.lang : "");
  if (_pnMemo.m.has(key)) return _pnMemo.m.get(key);
  const P = PN(), fr = typeof alFr === "function" ? alFr(f.name) : f.name, // nom tapé en anglais, en espagnol… : ses mots français s'ajoutent, ils ne remplacent jamais
    nom = pnColle(f.name) + pnGarde(f.name), morc = pnMorceaux(f.name), lit = x => pnVegetal([nom, x !== f.name ? x : "", f.brand].map(pnNormP).filter(Boolean).join(" | ")), n = lit(fr), tags = new Set(pnEt(f)), fam = pnFam(f, n) || (fr !== f.name ? pnFam({ name: fr }, n) : ""), famAv = fam === "lait" ? "laitiers" : fam,
    N = [...new Set([n, lit(typeof alFrMots === "function" ? alFrMots(f.name, true) : f.name), ...(morc ? [lit(morc)] : [])])], H = ses ? [pnNorm("sésame " + (f.brand || ""))] : N, hit = g => H.some(x => pnHit(x, g.w, g.x)); // deux lectures, nom français exact ET mot à mot : une alerte de l'une ou de l'autre compte (28/12)
  const al = P.allergens.filter(a => pr.al.has(a.id) && (tags.has(a.o) || a.id === fam || hit(a))).map(a => a.l);
  let av = P.avoid.find(g => pr.av.has(g.id) && (g.id === famAv || (g.o || []).some(o => tags.has(o)) || hit(g)));
  if (!av && pr.gr.size) av = P.allergens.find(a => pr.gr.has(a.id) && (tags.has(a.o) || a.id === fam || hit(a)));
  av = av ? av.l : ((pr.words.find(w => (!pnTr() || typeof alNom !== "function" || w.tr ? N : [pnNorm(alNom(f.name) + " " + (f.brand || ""))]).some(x => pnMot(x.split(" "), w))) || {}).t || null);
  const r = al.length || av ? { al, av } : null;
  if (_pnMemo.m.size > 3000) _pnMemo.m.clear();
  _pnMemo.m.set(key, r); return r;
}
// texte pour l'app iPhone : { txt, al } ; al = allergie (couleur d'alerte)
function pnWarn(f) {
  const r = pnFlags(f); if (!r) return null;
  return r.al.length ? { txt: pnDit("contient : {0}", r.al.map(pnLab).join(", ")), al: true } : { txt: pnDit("tu ne manges pas : {0}", pnLab(r.av)), al: false };
}
function pnFoodTag(f) { const w = pnWarn(f); return w ? ` · <span class="pnwarn${w.al ? " al" : ""}">${w.al ? "⚠︎ " : ""}${esc(w.txt)}</span>` : ""; }
// même alerte, sur sa propre ligne : fiche avant « Ajouter » (scan, recherche, récent) et liste à vérifier après une photo (28/12)
function pnFoodLine(f) { const w = f && pnWarn(Object.assign({}, f, foodAl(f))); return w ? `<div class="xs pnwarn${w.al ? " al" : ""}">${w.al ? "⚠︎ " : ""}${esc(w.txt)}</div>` : ""; }
// recherche : les aliments repérés passent en bas (jamais retirés) ; allergies tout en bas
function pnSort(res) {
  if (!Array.isArray(res) || res.length < 2) return res;
  const pr = pnPrefs(); if (!pr.av.size && !pr.words.length && !pr.gr.size && !pr.al.size) return res;
  const ok = [], av = [], al = [];
  res.forEach(f => { const r = pnFlags(f); (r ? (r.al.length ? al : av) : ok).push(f); });
  return ok.concat(av, al);
}

// ---------- LA fonction qui juge un aliment, une recette ou une liste (Ma semaine, budget, idées, Explorer, fiche, courses, frigo, accueil) ----------
// pnJuge(x) : x = aliment { name, brand, allergens, src }, recette { name, ings | ingredients } ou liste d'aliments. Rend
//   { etat : "interdit" | "verifier" | "sur", al : allergies trouvées, av : aliments que la personne ne mange pas, doute : noms à vérifier }.
// L'étiquette d'un produit scanné est retrouvée par son nom dans « Mes aliments ». « verifier » : produit composé dont on ne connaît pas la
// composition, seulement si la personne a une allergie. Un repère, jamais une garantie : dans le doute, on dit « à vérifier ».
var _pnIx = { r: null, m: null }, _pnJm = { k: null, m: null, al: null }, _pnBrut = null;
function pnMiens() { // nom → étiquettes des produits de ce nom ; sur : la composition est connue pour tous
  const r = myFoods(); if (_pnIx.r === r) return _pnIx.m; const m = new Map();
  Object.values(r).forEach(f => { const k = pnNorm(f && f.name); if (!k) return; const o = m.get(k) || { al: new Set(), br: new Set(), off: false, sur: true }, t = Array.isArray(f.allergens) ? f.allergens : []; t.forEach(a => o.al.add(a)); o.br.add(f.brand || ""); if (f.src === "off" || f.barcode) { o.off = true; if (!t.length) o.sur = false; } m.set(k, o); });
  _pnIx = { r, m }; return m;
}
// aliments bruts (un seul ingrédient), au singulier : seul mot « aliment » du nom, avec des mots de coupe, de cuisson ou de couleur.
// port : se met devant un autre (« huile d'olive », « lait de coco ») ; seul : un aliment entier à lui seul
function pnBruts() {
  const A = typeof AL !== "undefined" && AL.foods || null; if (_pnBrut && _pnBrut.a === A) return _pnBrut; const S_ = t => new Set(t.split(" ").map(pnSing));
  const b = { a: A,
    mot: S_("poulet dinde boeuf porc veau agneau canard lapin volaille viande oeuf saumon thon sardine cabillaud colin merlu maquereau truite dorade daurade poisson hareng lotte sole raie eglefin fletan espadon tilapia crevette moule yaourt skyr emmental mozzarella parmesan comte feta gruyere cheddar chevre brebis riz avoine quinoa boulgour ble sarrasin millet orge epeautre mais spaghetti penne macaroni polenta lentille haricot feve pois edamame soja tofu tempeh pomme patate brocoli courgette carotte epinard tomate champignon poivron salade laitue chou concombre oignon echalote ail poireau aubergine betterave radis navet celeri fenouil asperge artichaut avocat endive courge potiron butternut panais roquette mache gingembre olive legume banane poire orange clementine mandarine citron fraise framboise myrtille mure kiwi ananas mangue raisin peche nectarine abricot prune pruneau cerise melon pasteque figue datte grenade pamplemousse coco amande noisette cajou pistache pecan macadamia cacahuete arachide sesame tournesol lin chia colza pignon sel poivre curcuma cumin paprika cannelle persil basilic coriandre thym romarin origan menthe ciboulette laurier muscade safran eau cafe the miel"),
    port: S_("huile lait boisson beurre farine creme fromage noix jus flocon galette graine semoule steak"), seul: S_("huile lait beurre farine creme fromage noix semoule steak sucre"),
    neutre: S_("blanc blanche filet mignon escalope cuisse pave dos tranche morceau cube emince hache hachee cru crue cuit cuite frais fraiche surgele surgelee congele congelee entier entiere demi ecreme nature naturel boite conserve egoutte egouttee bio sec seche complet complete basmati thai long grain rond arborio rape rapee moulu moulue poudre peau os sans mg matiere grasse petit petite gros grand rouge vert verte noir noire jaune rose terre douce fleur bruxelles chiche paris corail blonde ferme extra vierge cerneau vapeur grille grillee de du des d la le les l a au aux en g kg ml") };
  if (A) A.forEach(f => { if (!/^(legume|fruit|legumineuse)$/.test(f.fam)) return; const t = pnNorm(f.name.split(",")[0]); if (t && !t.includes(" ") && !/^(ratatouille|macedoine|guacamole|caponata|tapenade|houmous|falafel|puree|compote|poelee|julienne|jardiniere|printaniere|wok|soupe|confiture|smoothie|fruits?)$/.test(t)) b.mot.add(pnSing(t)); });
  return (_pnBrut = b);
}
function pnBrut(name) {
  const f = typeof AL !== "undefined" && AL.byName && AL.byName.get(name), n0 = pnNorm(name);
  if (f && /^(viande|volaille|poisson|oeuf|legume|legumineuse|fruit|oleagineux|feculent|pdt|epice)$/.test(f.fam)) return !/\b(pre?emballee?s?|appertise\w*|marine\w*|farci\w*|pane\w*|sauce\w*|aromatis\w*|enrichi\w*|assaisonne\w*|cuisine\w*|garni\w*|melange\w*|aperitif|puree|chips|frites|surimi|tarama|ratatouille|fraiches|industriel\w*|curry|epice\w*|prefrit\w*|reconstitue\w*)\b/.test(n0);
  if (/\b(pates? fraiches?|salades? (de|d|au|aux|a)|cremes? (de|d) (?!coco|soja|riz|avoine|amande)|the glace)\b/.test(n0)) return false;
  const B = pnBruts(), l = n0.replace(/\ba l (huile( d olive| de tournesol| de colza)?|eau|etouffee)\b/g, " ").replace(/\btomates? cerises?\b/g, "tomate").replace(/\b(boulgour|semoule|farine) de ble\b/g, "$1").split(" ").filter(Boolean), at = []; let port = -1, np = 0;
  for (let i = 0; i < l.length; i++) { const w = l[i], s = pnSing(w); if (w === "pates") at.push(i); else if (B.port.has(s) || B.seul.has(s)) { port = i; np++; } else if (B.neutre.has(s) || /^\d+$/.test(w)) continue; else if (B.mot.has(s)) at.push(i); else return false; }
  return at.length === 1 ? np === 0 || (np === 1 && port < at[0] && B.port.has(pnSing(l[port]))) : !at.length && np === 1 && B.seul.has(pnSing(l[port]));
}
function pnUn(f) { // un seul aliment
  const M = pnMiens(), pr = pnPrefs(), A = typeof AL !== "undefined" ? AL.foods : null; if (_pnJm.k !== pr.sig || _pnJm.m0 !== M || _pnJm.a !== A) _pnJm = { k: pr.sig, m0: M, a: A, m: new Map() };
  const t0 = Array.isArray(f.allergens) ? f.allergens : [], k = f.name + "|" + (f.brand || "") + "|" + t0.join(",") + "|" + (f.src === "off" ? 1 : f.src === "récent" ? 2 : 0), v = _pnJm.m.get(k); if (v) return v;
  const x = M.get(pnNorm(f.name)), w = pnFlags({ name: f.name, fid: foodFid(f), src: f.src, brand: f.brand, allergens: [...new Set([...t0, ...(x ? x.al : [])])] }) || { al: [], av: null };
  const r = { al: w.al, av: w.av, doute: !w.al.length && pr.al.size > 0 && !t0.length && (x && x.off ? !x.sur : f.src === "off" || !pnBrut(f.name)) };
  if (_pnJm.m.size > 3000) _pnJm.m.clear(); _pnJm.m.set(k, r); return r;
}
function pnJuge(x) {
  const pr = pnPrefs(), rien = { etat: "sur", al: [], av: [], doute: [] }; if (!x || (!pr.av.size && !pr.words.length && !pr.gr.size && !pr.al.size)) return rien;
  const ings = Array.isArray(x) ? x : x.ings || x.ingredients || null, al = new Set(), av = new Set(), doute = new Set();
  if (ings && !Array.isArray(x)) { const w = pnFlags({ name: x.name }); if (w) { w.al.forEach(a => al.add(a)); if (w.av) av.add(w.av); } if (!ings.length && pr.al.size) doute.add(x.name); } // le nom d'une recette alerte, il ne rassure jamais
  (ings || [x]).forEach(i => { if (!i || !i.name) return; const r = pnUn(i); r.al.forEach(a => al.add(a)); if (r.av) av.add(i.name); if (r.doute) doute.add(i.name); });
  return { etat: al.size || av.size ? "interdit" : doute.size ? "verifier" : "sur", al: [...al], av: [...av], doute: [...doute] };
}
// phrases : « contient du lait et des œufs », « contient ce que tu ne manges pas : porc », « Allergènes à vérifier : pain complet »
function pnContient(al) { if (pnTr()) return pnDit("contient : {0}", al.map(pnLab).join(", ")); const l = al.map(a => (PN().allergens.find(x => x.l === a) || {}).c || a.toLowerCase()); return "contient " + (l.length > 1 ? l.slice(0, -1).join(", ") + " et " + l[l.length - 1] : l[0]); }
function pnRaison(J) { return J.al.length ? pnContient(J.al) : J.av.length ? pnDit("contient ce que tu ne manges pas : {0}", [...new Set(J.av.map(pnPlat))].join(", ")) : ""; }
function pnDoute(J, n = 4) { const l = [...new Set(J.doute.map(pnPlat))]; return l.length ? pnDit("Allergènes à vérifier : {0}", l.slice(0, n).join(", ") + (l.length > n ? "…" : "")) : ""; }

// ---------- état et enregistrement (web et app iPhone) ----------
function pnState() {
  const sp = Store.get("profile", {}) || {}, p = profile(), P = PN(), reg = pnRegion(), cur = (sp.budget && sp.budget.cur) || pnCurrency();
  return { sex: p.sex || "", diet: sp.diet || "tout", avoid: sp.avoid || [], avoidTxt: sp.avoidTxt || "", allergies: sp.allergies || [],
    budget: sp.budget || null, stores: sp.stores || [], kitchen: sp.kitchen || [], missing: pnMissing(), cur, curSym: pnCurSymbol(cur),
    oilOn: !(sp.oil && sp.oil.off), // Cuisson : proposer l'huile sous les aliments cuits (huile.js, 19/12)
    lists: { sexes: P.sexes, diets: P.diets, avoid: P.avoid.filter(g => !g.hide).map(g => [g.id, g.l]), allergens: P.allergens.map(a => [a.id, a.l]),
      kitchen: P.kitchen, stores: P.stores[reg] || P.stores._ } };
}
// seulement les champs du profil nutrition, vérifiés ; le reste du profil est gardé tel quel
const sp0 = () => Store.get("profile", {}) || {};
function pnSave(o) {
  if (!o || typeof o !== "object") return false;
  const P = PN(), ids = l => new Set(l.map(x => Array.isArray(x) ? x[0] : x.id)), arr = (v, ok) => Array.isArray(v) ? [...new Set(v.filter(x => ok ? ok.has(x) : typeof x === "string" && x.trim()).map(x => String(x).trim().slice(0, 40)))].slice(0, 30) : [];
  const out = {};
  if ("sex" in o) out.sex = o.sex === "m" || o.sex === "f" ? o.sex : "";
  if ("diet" in o) out.diet = ids(P.diets).has(o.diet) ? o.diet : "tout";
  if ("avoid" in o) out.avoid = arr(o.avoid, ids(P.avoid));
  if ("avoidTxt" in o) out.avoidTxt = String(o.avoidTxt || "").slice(0, 200);
  if ("allergies" in o) out.allergies = arr(o.allergies, ids(P.allergens));
  if ("kitchen" in o) out.kitchen = arr(o.kitchen, ids(P.kitchen));
  if ("stores" in o) out.stores = arr(o.stores);
  if ("budget" in o) { const b = o.budget, a = b && +String(b.amount).replace(",", "."); out.budget = a > 0 ? { amount: Math.round(a * 100) / 100, per: b.per === "mois" ? "mois" : "semaine", cur: /^[A-Z]{3}$/.test(b.cur || "") ? b.cur : pnCurrency() } : null; }
  if ("oilOn" in o) out.oil = Object.assign({ hab: {} }, sp0().oil || {}, { off: !o.oilOn, rien: 0 });
  if (!Object.keys(out).length) return false;
  Store.set("profile", Object.assign(clone(Store.get("profile", {}) || {}), out));
  return true;
}
// une ligne de résumé (entrée du Profil)
function pnSummary() {
  const s = pnState(), P = PN(), lab = (l, id) => (l.find(x => x[0] === id) || [, id])[1];
  const bits = [];
  if (s.diet !== "tout") bits.push(pnTr() ? t(lab(P.diets, s.diet)) : lab(P.diets, s.diet));
  if (s.avoid.length || s.avoidTxt) bits.push(pnDit("ne mange pas : {0}", [...s.avoid.map(id => pnLab(lab(s.lists.avoid, id))), ...String(s.avoidTxt).split(/[,;]+/).map(x => x.trim()).filter(Boolean).map(pnBas)].join(", ")));
  if (s.allergies.length) bits.push(pnDit("allergies : {0}", s.allergies.map(id => pnLab(lab(s.lists.allergens, id))).join(", ")));
  if (pnTr()) I18N.done.add(bits.join(" · "));
  return bits.join(" · ");
}

// ---------- écran web ----------
function viewProfilNut() {
  const s = pnState(), o = S.pnOpen || (S.pnOpen = {}), on = (list, id) => list.includes(id);
  const chips = (k, list, sel) => `<div class="chips">${list.map(([id, l]) => `<button class="chip ${on(sel, id) ? "on" : ""}" data-act="pnTog" data-k="${k}" data-v="${esc(id)}" aria-pressed="${on(sel, id)}">${esc(l)}</button>`).join("")}</div>`;
  const fold = (k, title, sub, body) => `<div class="card pnfold"><button class="pnhead" data-act="pnFold" data-v="${k}" aria-expanded="${!!o[k]}"><span class="grow"><b>${title}</b><span class="xs mut">${sub}</span></span><span class="mut">${o[k] ? "⌃" : "⌄"}</span></button>${o[k] ? `<div class="pnbody">${body}</div>` : ""}</div>`;
  const alSub = s.allergies.length ? s.allergies.map(id => (s.lists.allergens.find(a => a[0] === id) || [, esc(id)])[1]).join(", ") : "aucune";
  const extra = [s.budget ? `${esc(String(s.budget.amount).replace(".", ","))} ${s.curSym} par ${esc(s.budget.per)}` : "", s.stores.length ? s.stores.length + " magasin" + (s.stores.length > 1 ? "s" : "") : "", s.kitchen.length ? s.kitchen.length + " appareil" + (s.kitchen.length > 1 ? "s" : "") : ""].filter(Boolean).join(" · ") || "budget, magasins, matériel";
  const sugg = s.lists.stores, others = s.stores.filter(x => !sugg.includes(x));
  return `${statusBanner()}<div class="row" style="gap:6px;align-items:center"><button class="ghost amback" data-act="tab" data-v="profile" aria-label="Retour au profil">‹</button><h1 style="margin:0">Profil nutrition</h1></div>
    <p class="sm mut" style="margin:4px 4px 12px">Pour des objectifs justes et une recherche d'aliments qui te ressemble.</p>
    ${s.missing.length ? `<div class="card pninvite"><b>Tes objectifs utilisent des valeurs moyennes.</b><p class="xs" style="margin:4px 0 8px">Indique ton ${s.missing.join(", ")} pour qu'ils soient calculés pour toi.</p>${s.missing.some(m => m !== "sexe") ? `<button class="sec small" data-act="tab" data-v="profile">Mes infos ›</button>` : ""}</div>` : ""}
    <div class="card"><h2>Sexe</h2><div class="segtabs" role="radiogroup" aria-label="Sexe">${s.lists.sexes.map(([id, l]) => `<button class="${s.sex === id ? "on" : ""}" role="radio" aria-checked="${s.sex === id}" data-act="pnSex" data-v="${id}">${l}</button>`).join("")}</div>
      <p class="xs mut" style="margin:0">Sert à calculer ta dépense au repos et tes repères (minimum conseillé).</p></div>
    <div class="card"><h2>Régime</h2><div class="chips">${s.lists.diets.map(([id, l]) => `<button class="chip ${s.diet === id ? "on" : ""}" data-act="pnDiet" data-v="${id}" aria-pressed="${s.diet === id}">${l}</button>`).join("")}</div></div>
    <div class="card"><h2>Je ne mange pas</h2>${chips("avoid", s.lists.avoid, s.avoid)}
      <label class="xs mut" for="pnAvoidTxt" style="display:block;margin-top:8px">Autre (sépare par des virgules)</label><input id="pnAvoidTxt" data-input="pnAvoidTxt" value="${esc(s.avoidTxt)}" placeholder="ex : olives, avocat" autocomplete="off">${pnIncTxt() ? `<p class="xs smwarn" id="pnInc" role="status" style="margin:6px 0 0">${esc(pnIncTxt())}</p>` : ""}
      <p class="xs mut" style="margin:8px 0 0">Ces aliments passent en bas de la recherche. Rien n'est caché.</p></div>
    ${fold("al", "Allergies", alSub, `${chips("allergies", s.lists.allergens, s.allergies)}
      <p class="xs mut" style="margin:8px 0 0">Les aliments concernés restent visibles, en bas, avec « contient : … ». C'est un repère d'après le nom et l'étiquette, jamais une garantie : vérifie toujours l'emballage. Ce n'est pas un avis médical.</p>`)}
    ${typeof alProfileCard === "function" ? alProfileCard() : ""}
    ${typeof oilProfileCard === "function" ? oilProfileCard() : ""}
    ${typeof suProfileCard === "function" ? suProfileCard() : ""}
    ${fold("plus", "Courses et cuisine", extra, `<p class="xs mut" style="margin:0 0 8px">Gardé pour les recettes et la liste de courses (bientôt).</p>
      <label class="sm b" for="pnBudget">Budget courses</label><div class="row" style="gap:8px;align-items:center"><input id="pnBudget" data-input="pnBudget" type="number" inputmode="decimal" min="0" step="1" value="${s.budget ? s.budget.amount : ""}" placeholder="ex : 50" style="width:110px"><span class="b">${esc(s.curSym)}</span>
        <div class="segtabs" style="margin:0;flex:1">${["semaine", "mois"].map(v => `<button class="${(s.budget ? s.budget.per : S.pnPer || "semaine") === v ? "on" : ""}" data-act="pnPer" data-v="${v}">par ${v}</button>`).join("")}</div></div>
      <p class="sm b" style="margin:14px 0 6px">Mes magasins</p>${chips("stores", [...sugg, ...others].map(x => [x, x]), s.stores)}
      <input id="pnStoreTxt" data-input="pnStoreTxt" placeholder="Ajouter un magasin" autocomplete="off" style="margin-top:8px">
      <p class="sm b" style="margin:14px 0 6px">Mon matériel de cuisine</p>${chips("kitchen", s.lists.kitchen, s.kitchen)}`)}
    <p class="xs mut" style="margin:6px 4px">Ces infos restent dans ton compte et servent seulement dans l'app. Tu peux les changer ou les retirer quand tu veux.</p>`;
}
Object.assign(ACT, {
  pnSex: el => { pnSave({ sex: el.dataset.v }); toast(`Objectif : ${targets().kcal} kcal`); render(); },
  pnDiet: el => { pnSave({ diet: el.dataset.v }); render(); },
  pnTog: el => { const k = el.dataset.k, v = el.dataset.v, cur = pnState()[k] || []; pnSave({ [k]: cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v] }); render(); },
  pnFold: el => { const o = S.pnOpen || (S.pnOpen = {}); o[el.dataset.v] = !o[el.dataset.v]; render(); },
  pnPer: el => { const b = pnState().budget; if (b) pnSave({ budget: Object.assign({}, b, { per: el.dataset.v }) }); else { S.pnPer = el.dataset.v; } render(); }
});
document.addEventListener("change", ev => {
  const el = ev.target, k = el && el.dataset && el.dataset.input; if (!k || !/^pn/.test(k)) return;
  if (k === "pnAvoidTxt") pnSave({ avoidTxt: el.value.trim() });
  else if (k === "pnBudget") { const b = pnState().budget; pnSave({ budget: { amount: el.value, per: b ? b.per : (S.pnPer || "semaine"), cur: b ? b.cur : pnCurrency() } }); }
  else if (k === "pnStoreTxt") { const v = el.value.trim(); if (v) pnSave({ stores: [...pnState().stores, v] }); }
  render();
});

// ---------- accroches ----------
// Profil : l'entrée « Mon profil nutrition › » (avec son résumé, ou « à compléter »), au-dessus de « Objectif »
(function () {
  const vp0 = viewProfile;
  viewProfile = function () {
    const h = vp0.apply(this, arguments), miss = pnMissing().length, sum = pnSummary();
    return h.replace('<div class="card"><h2>Objectif</h2>', `<div class="card"><h2>Nutrition</h2><button class="sec pnutentry" style="width:100%;text-align:left" data-act="tab" data-v="profilnut">🥗 Mon profil nutrition ›<span class="xs ${miss ? "pnmiss" : "mut"}" style="display:block;font-weight:400">${miss ? "À compléter : tes objectifs utilisent des valeurs moyennes" : esc(sum || "sexe, régime, je ne mange pas, allergies")}</span></button></div><div class="card"><h2>Objectif</h2>`);
  };
})();
// recherche d'aliments (web et app iPhone) : aliments repérés en bas, jamais retirés
(function () { const sf0 = searchFoods; searchFoods = function () { return pnSort(sf0.apply(this, arguments)); }; })();
if (typeof NAV_OF === "object" && NAV_OF) NAV_OF.profilnut = "home";
if (typeof DS_UNIV === "object" && DS_UNIV) DS_UNIV.profilnut = "commun";
// nouveau compte : sa 1re écriture du profil reçoit « pv: 2 » (sinon un profil enregistré sans marque passerait pour un compte d'avant)
(function () {
  const set0 = Store.set;
  Store.set = function (id, obj) {
    if (id === "profile" && obj && typeof obj === "object" && !obj.pv && profileBase() === PROFILE_NEUTRAL) obj = Object.assign({}, obj, { pv: 2 });
    return set0.apply(this, [id, obj, ...[].slice.call(arguments, 2)]);
  };
})();
// recopie des valeurs d'avant : maintenant si possible, puis à chaque changement des données (fin de la 1re synchro)
if (Store.on) Store.on(() => { pnMigrate(); });
setTimeout(pnMigrate, 0);
